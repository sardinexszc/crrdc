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
  if (!guard.ok) {
    return guard.response;
  }

  try {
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

    if (!targetUser) {
      return NextResponse.json({ ok: false, error: "User not found." }, { status: 404 });
    }

    if (isSuperUser(targetUser.email, targetUser.role)) {
      return NextResponse.json({ ok: false, error: "Super account cannot be deleted." }, { status: 403 });
    }

    if (guard.user && targetUser.id === guard.user.id) {
      return NextResponse.json({ ok: false, error: "You cannot delete your own account." }, { status: 403 });
    }

    const { error: deleteAuthError } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (deleteAuthError) {
      throw deleteAuthError;
    }

    const { error: deleteProfileError } = await supabaseAdmin
      .from("users")
      .delete()
      .eq("id", userId);

    if (deleteProfileError) {
      throw deleteProfileError;
    }

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    return NextResponse.json(
      { ok: false, error: error?.message || "Failed to delete user." },
      { status: 500 }
    );
  }
}
