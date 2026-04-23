import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isSuperUser } from "@/utils/auth/rbac";
import { sendApprovalEmail } from "@/utils/email/approval-email";

export const runtime = "nodejs";

type ApprovePayload = {
  userId?: string;
  role?: "administrative" | "information_communication" | "super_admin";
  employeeType?: "faculty" | "staff";
  division?: string;
};

const ALLOWED_DIVISIONS = new Set([
  "Information and Communication Division",
  "Farm Resources and Post-Harvest Division",
  "Crop Management Division",
  "Plant Breeding and Genetic Resources Division",
]);

const toProfileEmployeeType = (employeeType: "faculty" | "staff") =>
  employeeType === "faculty" ? "academic" : "non_academic";

export async function POST(request: Request) {
  const guard = await requireModuleAccess("/faculties-staff");
  if (!guard.ok || !guard.user) {
    return guard.response;
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll() {
          return;
        },
      },
    }
  );

  try {
    const { data: actorProfile } = await supabase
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
    const employeeType = payload?.employeeType;
    const division = String(payload?.division || "").trim();

    if (!userId) {
      return NextResponse.json({ ok: false, error: "userId is required." }, { status: 400 });
    }

    if (!employeeType || (employeeType !== "faculty" && employeeType !== "staff")) {
      return NextResponse.json({ ok: false, error: "employeeType must be faculty or staff." }, { status: 400 });
    }

    if (!ALLOWED_DIVISIONS.has(division)) {
      return NextResponse.json({ ok: false, error: "A valid division is required." }, { status: 400 });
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

    const { error: updateError } = await supabase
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

    const { error: profileUpdateError } = await supabaseAdmin
      .from("user_profiles")
      .upsert(
        {
          user_id: userId,
          employee_type: toProfileEmployeeType(employeeType),
          division,
          clsu_email: targetUser.email,
        },
        { onConflict: "user_id" }
      );

    if (profileUpdateError) {
      throw profileUpdateError;
    }

    const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
    const appUrl =
      configuredAppUrl && /^https?:\/\//.test(configuredAppUrl)
        ? configuredAppUrl.replace(/\/$/, "")
        : new URL(request.url).origin;
    const loginUrl = `${appUrl}/loginaccesscrrdc2026`;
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
