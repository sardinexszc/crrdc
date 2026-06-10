import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";

export const runtime = "nodejs";

// GET /api/projects/[id]/milestones
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireModuleAccess("/project-management");
  if (!guard.ok) return guard.response;

  const { id } = await params;

  const { data, error } = await supabaseAdmin
    .from("project_milestones")
    .select("*")
    .eq("project_id", id)
    .order("due_date", { ascending: true });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, milestones: data });
}

// POST /api/projects/[id]/milestones
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireModuleAccess("/project-management");
  if (!guard.ok) return guard.response;
  const actor = guard.user!;

  const { id } = await params;
  const body = await req.json();
  const { title, description, due_date, status } = body as {
    title: string;
    description?: string;
    due_date?: string;
    status?: string;
  };

  if (!title?.trim()) {
    return NextResponse.json({ ok: false, error: "title is required" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("project_milestones")
    .insert({
      project_id: id,
      title: title.trim(),
      description: description || null,
      due_date: due_date || null,
      status: status || "pending",
      created_by: actor.id,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, milestone: data }, { status: 201 });
}

// PATCH /api/projects/[id]/milestones — update a single milestone
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireModuleAccess("/project-management");
  if (!guard.ok) return guard.response;

  const { id } = await params;

  const body = await req.json();
  const { milestoneId, ...updates } = body as { milestoneId: string; [key: string]: unknown };

  if (!milestoneId) {
    return NextResponse.json({ ok: false, error: "milestoneId is required" }, { status: 400 });
  }

  const safeUpdates: Record<string, unknown> = {};
  if (updates.title !== undefined) safeUpdates.title = updates.title;
  if (updates.description !== undefined) safeUpdates.description = updates.description;
  if (updates.due_date !== undefined) safeUpdates.due_date = updates.due_date;
  if (updates.status !== undefined) safeUpdates.status = updates.status;
  if (updates.status === "completed") safeUpdates.completed_at = new Date().toISOString();
  safeUpdates.updated_at = new Date().toISOString();

  const { data, error } = await supabaseAdmin
    .from("project_milestones")
    .update(safeUpdates)
    .eq("id", milestoneId)
    .eq("project_id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, milestone: data });
}
