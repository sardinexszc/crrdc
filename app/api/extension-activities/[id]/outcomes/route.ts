import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";

export const runtime = "nodejs";

// POST /api/extension-activities/[id]/outcomes
// Body: { outcomes, outcome_beneficiaries, outcome_notes }
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireModuleAccess("/extension-activities-management");
  if (!guard.ok) return guard.response;
  if (!guard.user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const actor = guard.user;

  const { id } = await params;
  const body = await req.json();
  const { outcomes, outcome_beneficiaries, outcome_notes } = body as {
    outcomes?: string;
    outcome_beneficiaries?: number;
    outcome_notes?: string;
  };

  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (outcomes !== undefined) updates.outcomes = outcomes;
  if (outcome_beneficiaries !== undefined) updates.outcome_beneficiaries = Number(outcome_beneficiaries);
  if (outcome_notes !== undefined) updates.outcome_notes = outcome_notes;

  const { error } = await supabaseAdmin
    .from("extension_activities")
    .update(updates)
    .eq("id", id);

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  await supabaseAdmin.from("activity_logs").insert({
    user_id: actor.id,
    actor_email: actor.email,
    action: "outcomes_updated",
    table_name: "extension_activities",
    record_id: id,
    module: "extension-activities",
    details: { outcome_beneficiaries },
  });

  return NextResponse.json({ ok: true });
}

// GET /api/extension-activities/[id]/outcomes
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireModuleAccess("/extension-activities-management");
  if (!guard.ok) return guard.response;

  const { id } = await params;

  const { data, error } = await supabaseAdmin
    .from("extension_activities")
    .select("outcomes, outcome_beneficiaries, outcome_notes")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, outcomes: data });
}
