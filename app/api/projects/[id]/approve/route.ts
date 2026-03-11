import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";

export const runtime = "nodejs";

// GET /api/projects/[id]/approve — list approval history
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireModuleAccess("/project-management");
  if (!guard.ok) return guard.response;
  const actor = guard.user!;

  const { id } = await params;

  const { data, error } = await supabaseAdmin
    .from("project_approvals")
    .select("*")
    .eq("project_id", id)
    .order("approved_at", { ascending: false });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, approvals: data });
}

// POST /api/projects/[id]/approve
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireModuleAccess("/project-management");
  if (!guard.ok) return guard.response;
  const actor = guard.user!;

  const { id } = await params;
  const body = await req.json();
  const { stage, notes } = body as { stage: string; notes?: string };

  if (!stage?.trim()) {
    return NextResponse.json({ ok: false, error: "stage is required" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("project_approvals")
    .insert({
      project_id: id,
      stage,
      notes: notes || null,
      approved_by: actor.id,
      approved_by_email: actor.email,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  // Advance the project stage
  await supabaseAdmin
    .from("projects")
    .update({ project_status: stage, updated_at: new Date().toISOString() })
    .eq("id", id);

  return NextResponse.json({ ok: true, approval: data }, { status: 201 });
}
