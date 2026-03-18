import { NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isSuperUser } from "@/utils/auth/rbac";

export const runtime = "nodejs";

type DeletePayload = {
  userId?: string;
};

export async function POST(request: Request) {
  const guard = await requireModuleAccess("/faculties-staff");
  if (!guard.ok || !guard.user) {
    return guard.response;
  }

  try {
    const { data: actorProfile, error: actorProfileError } = await supabaseAdmin
      .from("users")
      .select("role")
      .eq("id", guard.user.id)
      .maybeSingle();

    if (actorProfileError) {
      throw actorProfileError;
    }

    if (!isSuperUser(guard.user.email, actorProfile?.role)) {
      return NextResponse.json({ ok: false, error: "Only the super admin can delete users." }, { status: 403 });
    }

    const payload = (await request.json()) as DeletePayload;
    const userId = String(payload?.userId || "").trim();

    if (!userId) {
      return NextResponse.json({ ok: false, error: "userId is required." }, { status: 400 });
    }

    const { data: targetUser, error: targetError } = await supabaseAdmin
      .from("users")
      .select("id,email,role")
      .eq("id", userId)
      .maybeSingle();

    if (targetError) {
      throw targetError;
    }

    const { data: authLookup, error: authLookupError } = await supabaseAdmin.auth.admin.getUserById(userId);
    const targetAuthUser = authLookup?.user || null;
    const authLookupNotFound = authLookupError && /not found|user not found/i.test(String(authLookupError.message || ""));
    if (authLookupError && !authLookupNotFound) {
      throw authLookupError;
    }

    if (!targetUser && !targetAuthUser) {
      return NextResponse.json({ ok: false, error: "User not found in auth or profile table." }, { status: 404 });
    }

    const targetEmail = String(targetUser?.email || targetAuthUser?.email || "").trim().toLowerCase();
    const targetRole = targetUser?.role || null;

    if (isSuperUser(targetEmail, targetRole)) {
      return NextResponse.json({ ok: false, error: "Super account cannot be deleted." }, { status: 403 });
    }

    if (userId === guard.user.id) {
      return NextResponse.json({ ok: false, error: "You cannot delete your own account." }, { status: 403 });
    }

    let deletedAuthUser = false;
    let deletedProfileRow = false;

    if (targetAuthUser) {
      const { error: deleteAuthError } = await supabaseAdmin.auth.admin.deleteUser(userId);
      const deleteAuthNotFound = deleteAuthError && /not found|user not found/i.test(String(deleteAuthError.message || ""));
      if (deleteAuthError && !deleteAuthNotFound) {
        throw deleteAuthError;
      }
      if (!deleteAuthError) {
        deletedAuthUser = true;
      }
    }

    const { error: deleteProfileError } = await supabaseAdmin
      .from("users")
      .delete()
      .eq("id", userId);

    if (deleteProfileError) {
      throw deleteProfileError;
    }

    deletedProfileRow = Boolean(targetUser);

    return NextResponse.json({
      ok: true,
      deletedAuthUser,
      deletedProfileRow,
    });
  } catch (error: any) {
    return NextResponse.json(
      { ok: false, error: error?.message || "Failed to delete user." },
      { status: 500 }
    );
  }
}
