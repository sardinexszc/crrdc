import { NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isSuperUser } from "@/utils/auth/rbac";
import { sendApprovalEmail } from "@/utils/email/approval-email";

export const runtime = "nodejs";

type ApprovePayload = {
  userId?: string;
  role?: "administrative" | "information_communication" | "super_admin";
};

export async function POST(request: Request) {
  const guard = await requireModuleAccess("/faculties-staff");
  if (!guard.ok || !guard.user) {
    return guard.response;
  }

  try {
    const { data: actorProfile } = await supabaseAdmin
      .from("users")
      .select("role")
      .eq("id", guard.user.id)
      .maybeSingle();

    if (!isSuperUser(guard.user.email, actorProfile?.role)) {
      return NextResponse.json({ ok: false, error: "Only the super admin can approve users." }, { status: 403 });
    }

    const payload = (await request.json()) as ApprovePayload;
    const userId = String(payload?.userId || "").trim();
    const role = payload?.role || "information_communication";

    if (!userId) {
      return NextResponse.json({ ok: false, error: "userId is required." }, { status: 400 });
    }

    const { data: targetUser, error: targetError } = await supabaseAdmin
      .from("users")
      .select("id, email, role, full_name")
      .eq("id", userId)
      .maybeSingle();

    if (targetError) {
      throw targetError;
    }

    if (!targetUser) {
      return NextResponse.json({ ok: false, error: "User not found." }, { status: 404 });
    }

    const { error: updateError } = await supabaseAdmin
      .from("users")
      .update({
        role,
        is_active: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId);

    if (updateError) {
      throw updateError;
    }

    const loginUrl = `${process.env.NEXTAUTH_URL || "http://localhost:3000"}/login`;
    const emailResult = await sendApprovalEmail({
      toEmail: targetUser.email,
      fullName: targetUser.full_name || targetUser.email,
      loginUrl,
      assignedRole: role,
    });

    return NextResponse.json({
      ok: true,
      emailSent: emailResult.sent,
      emailWarning: emailResult.sent ? null : emailResult.reason,
    });
  } catch (error: any) {
    return NextResponse.json(
      { ok: false, error: error?.message || "Failed to approve user." },
      { status: 500 }
    );
  }
}
