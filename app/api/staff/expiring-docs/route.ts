import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";

export const runtime = "nodejs";

// GET /api/staff/expiring-docs?days=30
// Returns employees whose tracked documents expire within `days` days
export async function GET(req: NextRequest) {
  const guard = await requireModuleAccess("/faculties-staff");
  if (!guard.ok) return guard.response;

  const days = parseInt(req.nextUrl.searchParams.get("days") || "30", 10);
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() + days);

  const { data, error } = await supabaseAdmin
    .from("employee_document_expiry")
    .select("*")
    .eq("is_dismissed", false)
    .lte("expiry_date", cutoff.toISOString().split("T")[0])
    .order("expiry_date", { ascending: true });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, expiringDocs: data });
}

// POST /api/staff/expiring-docs  — create or update a doc expiry record
export async function POST(req: NextRequest) {
  const guard = await requireModuleAccess("/faculties-staff");
  if (!guard.ok) return guard.response;

  const body = await req.json();
  const { employee_id, employee_type, document_type, expiry_date, alert_days_before, notes } =
    body as {
      employee_id: string;
      employee_type: "academic" | "non_academic";
      document_type: string;
      expiry_date: string;
      alert_days_before?: number;
      notes?: string;
    };

  if (!employee_id || !document_type || !expiry_date) {
    return NextResponse.json(
      { ok: false, error: "employee_id, document_type, and expiry_date are required" },
      { status: 400 }
    );
  }

  const { data, error } = await supabaseAdmin
    .from("employee_document_expiry")
    .upsert(
      {
        employee_id,
        employee_type: employee_type || "academic",
        document_type,
        expiry_date,
        alert_days_before: alert_days_before ?? 30,
        notes: notes || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "employee_id,document_type" }
    )
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, record: data });
}
