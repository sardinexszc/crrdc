import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isSuperUser } from "@/utils/auth/rbac";

async function getActingUser() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: () => {},
      },
    }
  );
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { user: null, role: null };
  const { data: profile } = await supabaseAdmin
    .from("users")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  return { user, role: profile?.role ?? null };
}

export async function GET() {
  const { user, role } = await getActingUser();
  if (!user?.email || !isSuperUser(null, role)) {
    return NextResponse.json({ ok: false, error: "Forbidden." }, { status: 403 });
  }

  const { data, error } = await supabaseAdmin
    .from("email_whitelist")
    .select("id, email, full_name, role, employee_type, division, phone, is_active, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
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
  const { user, role } = await getActingUser();
  if (!user?.email || !isSuperUser(null, role)) {
    return NextResponse.json({ ok: false, error: "Forbidden." }, { status: 403 });
  }

  const body = await request.json();
  const entries: WhitelistEntry[] = Array.isArray(body) ? body : [body];

  if (entries.length === 0) {
    return NextResponse.json({ ok: false, error: "No entries provided." }, { status: 400 });
  }

  const rows = entries
    .filter((e) => e.email && e.email.includes("@"))
    .map((e) => ({
      email: e.email.trim().toLowerCase(),
      full_name: (e.full_name || "").trim() || null,
      role: normalizeRole(e.role),
      employee_type: normalizeEmployeeType(e.employee_type),
      division: (e.division || "").trim() || null,
      phone: (e.phone || "").trim() || null,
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
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, imported: data?.length ?? rows.length });
}
