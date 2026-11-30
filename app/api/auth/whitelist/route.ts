import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/utils/supabase/admin";

import { requireSuperAdmin } from "@/utils/auth/api-guard";

// The whitelist decides who may log in, so only the super admin can see or change it.
const WHITELIST_ROUTE = "/user-approvals";
const MAX_ENTRIES = 500;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function GET() {
  const guard = await requireSuperAdmin(WHITELIST_ROUTE);
  if (!guard.ok) return guard.response;

  const { data, error } = await supabaseAdmin
    .from("email_whitelist")
    .select("id, email, full_name, role, employee_type, division, phone, is_active, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("whitelist list failed", error);
    return NextResponse.json({ ok: false, error: "Unable to load the whitelist." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, data });
}

type WhitelistEntry = {
  email: string;
  full_name?: string;
  role?: string;
  employee_type?: string;
  division?: string;
  phone?: string;
};

function normalizeRole(val?: string): string {
  const v = (val || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (["admin", "administrative", "administrator"].includes(v)) return "administrative";
  return "information_communication";
}

function normalizeEmployeeType(val?: string): string {
  const v = (val || "").trim().toLowerCase();
  if (["academic", "faculty"].includes(v)) return "academic";
  return "non_academic";
}

export async function POST(request: NextRequest) {
  const guard = await requireSuperAdmin(WHITELIST_ROUTE);
  if (!guard.ok || !guard.user) return guard.response;
  const user = guard.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }
  const entries = (Array.isArray(body) ? body : [body]) as WhitelistEntry[];

  if (entries.length === 0) {
    return NextResponse.json({ ok: false, error: "No entries provided." }, { status: 400 });
  }
  if (entries.length > MAX_ENTRIES) {
    return NextResponse.json({ ok: false, error: `At most ${MAX_ENTRIES} entries per request.` }, { status: 400 });
  }

  const rows = entries
    .filter((e) => e && typeof e.email === "string" && EMAIL_PATTERN.test(e.email.trim()))
    .map((e) => ({
      email: e.email.trim().toLowerCase(),
      full_name: String(e.full_name ?? "").trim().slice(0, 200) || null,
      role: normalizeRole(typeof e.role === "string" ? e.role : undefined),
      employee_type: normalizeEmployeeType(typeof e.employee_type === "string" ? e.employee_type : undefined),
      division: String(e.division ?? "").trim().slice(0, 200) || null,
      phone: String(e.phone ?? "").trim().slice(0, 50) || null,
      is_active: true,
      created_by: user.id,
    }));

  if (rows.length === 0) {
    return NextResponse.json({ ok: false, error: "No valid email entries found." }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("email_whitelist")
    .upsert(rows, { onConflict: "email" })
    .select("id, email");

  if (error) {
    console.error("whitelist import failed", error);
    return NextResponse.json({ ok: false, error: "Unable to save whitelist entries." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, imported: data?.length ?? rows.length });
}
