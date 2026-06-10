import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";

export const runtime = "nodejs";

// GET /api/extension-activities/[id]/attendance
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireModuleAccess("/extension-activities-management");
  if (!guard.ok) return guard.response;

  const { id } = await params;

  const { data, error } = await supabaseAdmin
    .from("extension_activity_attendance")
    .select("*")
    .eq("activity_id", id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, attendance: data, count: data?.length ?? 0 });
}

// POST /api/extension-activities/[id]/attendance
// Accepts a single participant OR an array for bulk insert
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireModuleAccess("/extension-activities-management");
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const body = await req.json();

  const participants = Array.isArray(body) ? body : [body];

  if (participants.length === 0) {
    return NextResponse.json({ ok: false, error: "No participants provided" }, { status: 400 });
  }

  const inserts = participants.map((p: any) => ({
    activity_id: id,
    participant_name: String(p.participant_name || "").trim(),
    participant_email: p.participant_email || null,
    participant_organization: p.participant_organization || null,
    attended_at: p.attended_at || new Date().toISOString().split("T")[0],
    notes: p.notes || null,
  }));

  const invalid = inserts.find((i) => !i.participant_name);
  if (invalid) {
    return NextResponse.json({ ok: false, error: "participant_name is required for all entries" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("extension_activity_attendance")
    .insert(inserts)
    .select("id, participant_name");

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, inserted: data?.length, records: data }, { status: 201 });
}

// DELETE /api/extension-activities/[id]/attendance  — remove an attendance record
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireModuleAccess("/extension-activities-management");
  if (!guard.ok) return guard.response;

  const { id } = await params;

  const body = await req.json();
  const { attendanceId } = body as { attendanceId: string };

  if (!attendanceId) {
    return NextResponse.json({ ok: false, error: "attendanceId is required" }, { status: 400 });
  }

  const { error } = await supabaseAdmin
    .from("extension_activity_attendance")
    .delete()
    .eq("id", attendanceId)
    .eq("activity_id", id);

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
