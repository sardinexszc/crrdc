import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";

export const runtime = "nodejs";

const VALID_STAGES = ["proposal", "in_review", "approved", "rejected", "completed"] as const;

// PATCH /api/projects/[id]/stage
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireModuleAccess("/project-management");
  if (!guard.ok) return guard.response;
  const actor = guard.user!;

  const { id } = await params;
  const body = await req.json();
  const { stage } = body as { stage: string };

  if (!VALID_STAGES.includes(stage as (typeof VALID_STAGES)[number])) {
    return NextResponse.json(
      { ok: false, error: `stage must be one of: ${VALID_STAGES.join(", ")}` },
      { status: 400 }
    );
  }

  const { error } = await supabaseAdmin
    .from("projects")
    .update({ project_status: stage, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  await supabaseAdmin.from("activity_logs").insert({
    user_id: actor.id,
    actor_email: actor.email,
    action: "stage_change",
    table_name: "projects",
    record_id: id,
    module: "project-management",
    details: { stage },
  });

  return NextResponse.json({ ok: true });
}
