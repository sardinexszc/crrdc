import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isSuperUser } from "@/utils/auth/rbac";

export const runtime = "nodejs";

const VALID_STAGES = ["proposal", "in_review", "approved", "rejected", "completed"] as const;

// PATCH /api/projects/[id]/stage
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireModuleAccess("/project-management");
  if (!guard.ok) return guard.response;
  if (!guard.user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const actor = guard.user;

  const { id } = await params;
  const body = await req.json();
  const { stage } = body as { stage: string };

  if (!VALID_STAGES.includes(stage as (typeof VALID_STAGES)[number])) {
    return NextResponse.json(
      { ok: false, error: `stage must be one of: ${VALID_STAGES.join(", ")}` },
      { status: 400 }
    );
  }

  const { data: actorProfile } = await supabaseAdmin
    .from("users")
    .select("role")
    .eq("id", actor.id)
    .maybeSingle();
  const hasSuperAccess = isSuperUser(null, actorProfile?.role);

  const { data: targetProject, error: targetLookupError } = await supabaseAdmin
    .from("projects")
    .select("id, created_by")
    .eq("id", id)
    .maybeSingle();

  const missingCreatedByColumn = targetLookupError && String(targetLookupError.message || "").toLowerCase().includes("created_by");
  if (targetLookupError && !missingCreatedByColumn) {
    return NextResponse.json({ ok: false, error: targetLookupError.message }, { status: 500 });
  }

  if (!missingCreatedByColumn && !hasSuperAccess) {
    if (!targetProject) {
      return NextResponse.json({ ok: false, error: "Project not found." }, { status: 404 });
    }

    if (!targetProject.created_by || targetProject.created_by !== actor.id) {
      return NextResponse.json({ ok: false, error: "You can only edit your own records." }, { status: 403 });
    }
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
