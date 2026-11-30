import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess, requireSuperAdmin } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isSuperUser } from "@/utils/auth/rbac";

export const runtime = "nodejs";

// GET /api/audit/logs?module=&action=&from=&to=&limit=50&offset=0
export async function GET(req: NextRequest) {
  // Audit logs contain IPs and before/after values: super admin only.
  const guard = await requireSuperAdmin("/dashboard");
  if (!guard.ok) return guard.response;

  const sp = req.nextUrl.searchParams;
  const moduleName = sp.get("module");
  const action = sp.get("action");
  const from = sp.get("from");
  const to = sp.get("to");
  const parsedLimit = parseInt(sp.get("limit") || "50", 10);
  const parsedOffset = parseInt(sp.get("offset") || "0", 10);
  const limit = Number.isFinite(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 200) : 50;
  const offset = Number.isFinite(parsedOffset) ? Math.max(parsedOffset, 0) : 0;

  let q = supabaseAdmin
    .from("activity_logs")
    .select("id, user_id, actor_email, action, table_name, module, record_id, details, old_value, new_value, ip_address, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (moduleName) q = q.eq("module", moduleName);
  if (action) q = q.eq("action", action);
  if (from) q = q.gte("created_at", from);
  if (to) q = q.lte("created_at", to + "T23:59:59Z");

  const { data, error, count } = await q;

  if (error) {
    console.error("audit logs query failed", error);
    return NextResponse.json({ ok: false, error: "Unable to load audit logs." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, logs: data, total: count, limit, offset });
}

// POST /api/audit/logs  — internal write; requires super admin
export async function POST(req: NextRequest) {
  const guard = await requireModuleAccess("/dashboard");
  if (!guard.ok) return guard.response;
  if (!guard.user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const actor = guard.user;

  const { data: profile } = await supabaseAdmin
    .from("users")
    .select("role")
    .eq("id", actor.id)
    .maybeSingle();

  if (!isSuperUser(actor.email, profile?.role)) {
    return NextResponse.json({ ok: false, error: "Super Admin only" }, { status: 403 });
  }

  const body = await req.json();
  const { action, table_name, record_id, module: moduleName, details } = body as {
    action: string;
    table_name?: string;
    record_id?: string;
    module?: string;
    details?: Record<string, unknown>;
  };

  if (!action?.trim()) {
    return NextResponse.json({ ok: false, error: "action is required" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("activity_logs")
    .insert({
      user_id: actor.id,
      actor_email: actor.email,
      action,
      table_name: table_name || null,
      record_id: record_id || null,
      module: moduleName || null,
      details: details || null,
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
}
