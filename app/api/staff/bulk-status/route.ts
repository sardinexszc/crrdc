import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isSuperUser } from "@/utils/auth/rbac";

export const runtime = "nodejs";

// PATCH /api/staff/bulk-status
// Body: { ids: string[], employeeType: "academic"|"non_academic", is_active: boolean }
export async function PATCH(req: NextRequest) {
  const guard = await requireModuleAccess("/faculties-staff");
  if (!guard.ok) return guard.response;
  if (!guard.user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const actor = guard.user;

  const { data: actorProfile } = await supabaseAdmin
    .from("users")
    .select("role")
    .eq("id", actor.id)
    .maybeSingle();

  if (!isSuperUser(actor.email, actorProfile?.role)) {
    return NextResponse.json({ ok: false, error: "Super Admin only" }, { status: 403 });
  }

  const body = await req.json();
  const { ids, employeeType, is_active } = body as {
    ids: string[];
    employeeType: "academic" | "non_academic";
    is_active: boolean;
  };

  if (!Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ ok: false, error: "ids array is required" }, { status: 400 });
  }

  if (employeeType !== "academic" && employeeType !== "non_academic") {
    return NextResponse.json(
      { ok: false, error: "employeeType must be academic or non_academic" },
      { status: 400 }
    );
  }

  const { data: profileRows, error: profilesError } = await supabaseAdmin
    .from("user_profiles")
    .select("user_id")
    .eq("employee_type", employeeType)
    .in("user_id", ids);

  if (profilesError) {
    return NextResponse.json({ ok: false, error: profilesError.message }, { status: 500 });
  }

  const unifiedUserIds = Array.from(new Set((profileRows || []).map((row) => row.user_id)));

  if (unifiedUserIds.length > 0) {
    const { error: usersUpdateError } = await supabaseAdmin
      .from("users")
      .update({ is_active, updated_at: new Date().toISOString() })
      .in("id", unifiedUserIds);

    if (usersUpdateError) {
      return NextResponse.json({ ok: false, error: usersUpdateError.message }, { status: 500 });
    }
  }

  await supabaseAdmin.from("activity_logs").insert({
    user_id: actor.id,
    actor_email: actor.email,
    action: "bulk_status_update",
    table_name: "user_profiles",
    module: "faculties-staff",
    details: { ids, is_active, unified_user_ids: unifiedUserIds },
  });

  return NextResponse.json({ ok: true, updated: ids.length, unifiedUpdated: unifiedUserIds.length });
}
