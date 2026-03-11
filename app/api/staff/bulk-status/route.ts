import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";

export const runtime = "nodejs";

// PATCH /api/staff/bulk-status
// Body: { ids: string[], employeeType: "academic"|"non_academic", is_active: boolean }
export async function PATCH(req: NextRequest) {
  const guard = await requireModuleAccess("/faculties-staff");
  if (!guard.ok) return guard.response;
  const actor = guard.user!;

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

  const { error } = await supabaseAdmin
    .from(table)
    .update({ is_active, updated_at: new Date().toISOString() })
    .in("id", ids);

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  await supabaseAdmin.from("activity_logs").insert({
    user_id: actor.id,
    actor_email: actor.email,
    action: "bulk_status_update",
    table_name: table,
    module: "faculties-staff",
    details: { ids, is_active },
  });

  return NextResponse.json({ ok: true, updated: ids.length });
}
