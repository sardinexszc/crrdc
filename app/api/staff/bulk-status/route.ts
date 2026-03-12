import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";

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

  const table = employeeType === "academic" ? "academic_employees" : "non_academic_employees";

  const { error: legacyError } = await supabaseAdmin
    .from(table)
    .update({ is_active, updated_at: new Date().toISOString() })
    .in("id", ids);

  if (legacyError) {
    return NextResponse.json({ ok: false, error: legacyError.message }, { status: 500 });
  }

  const [bySourceResult, byUserResult] = await Promise.all([
    supabaseAdmin
      .from("user_profiles")
      .select("user_id, source_employee_id")
      .eq("employee_type", employeeType)
      .in("source_employee_id", ids),
    supabaseAdmin
      .from("user_profiles")
      .select("user_id")
      .eq("employee_type", employeeType)
      .in("user_id", ids),
  ]);

  if (bySourceResult.error) {
    return NextResponse.json({ ok: false, error: bySourceResult.error.message }, { status: 500 });
  }
  if (byUserResult.error) {
    return NextResponse.json({ ok: false, error: byUserResult.error.message }, { status: 500 });
  }

  const unifiedUserIds = Array.from(new Set([
    ...(bySourceResult.data || []).map((row) => row.user_id),
    ...(byUserResult.data || []).map((row) => row.user_id),
  ]));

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
    table_name: table,
    module: "faculties-staff",
    details: { ids, is_active, unified_user_ids: unifiedUserIds },
  });

  return NextResponse.json({ ok: true, updated: ids.length, unifiedUpdated: unifiedUserIds.length });
}
