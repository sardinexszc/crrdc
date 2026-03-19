import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";

export const runtime = "nodejs";

// GET /api/services/[id]/availability
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireModuleAccess("/services-management");
  if (!guard.ok) return guard.response;

  const { id } = await params;

  const { data, error } = await supabaseAdmin
    .from("service_availability")
    .select("*")
    .eq("service_id", id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, availability: data });
}

// PUT /api/services/[id]/availability
// Body: { is_available, unavailable_reason?, start_time?, end_time?, day_of_week?, effective_from?, effective_until? }
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireModuleAccess("/services-management");
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const body = await req.json();
  const {
    is_available,
    unavailable_reason,
    start_time,
    end_time,
    day_of_week,
    effective_from,
    effective_until,
  } = body as {
    is_available: boolean;
    unavailable_reason?: string;
    start_time?: string;
    end_time?: string;
    day_of_week?: number[];
    effective_from?: string;
    effective_until?: string;
  };

  if (typeof is_available !== "boolean") {
    return NextResponse.json({ ok: false, error: "is_available (boolean) is required" }, { status: 400 });
  }

  // Also reflect on the services table for quick look-up
  await supabaseAdmin
    .from("services")
    .update({ is_active: is_available, updated_at: new Date().toISOString() })
    .eq("id", id);

  const { data, error } = await supabaseAdmin
    .from("service_availability")
    .insert({
      service_id: id,
      is_available,
      unavailable_reason: unavailable_reason || null,
      start_time: start_time || null,
      end_time: end_time || null,
      day_of_week: day_of_week || null,
      effective_from: effective_from || null,
      effective_until: effective_until || null,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, record: data });
}
