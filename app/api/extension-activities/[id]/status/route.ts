import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";

export const runtime = "nodejs";

const VALID_STATUSES = ["draft", "in_review", "approved", "published", "archived"] as const;

// PATCH /api/extension-activities/[id]/status
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireModuleAccess("/extension-activities-management");
  if (!guard.ok) return guard.response;
  const actor = guard.user!;

  const { id } = await params;
  const body = await req.json();
  const { editorial_status } = body as { editorial_status: string };

  if (!VALID_STATUSES.includes(editorial_status as (typeof VALID_STATUSES)[number])) {
    return NextResponse.json(
      { ok: false, error: `editorial_status must be one of: ${VALID_STATUSES.join(", ")}` },
      { status: 400 }
    );
  }

  const { error } = await supabaseAdmin
    .from("extension_activities")
    .update({ editorial_status, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  await supabaseAdmin.from("activity_logs").insert({
    user_id: actor.id,
    actor_email: actor.email,
    action: "status_change",
    table_name: "extension_activities",
    record_id: id,
    module: "extension-activities",
    details: { editorial_status },
  });

  return NextResponse.json({ ok: true });
}
