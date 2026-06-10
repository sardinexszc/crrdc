import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";

export const runtime = "nodejs";

// GET /api/alerts?unread=true&type=
export async function GET(req: NextRequest) {
  const guard = await requireModuleAccess("/dashboard");
  if (!guard.ok) return guard.response;
  const actor = guard.user;

  if (!actor?.email) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const sp = req.nextUrl.searchParams;
  const unreadOnly = sp.get("unread") === "true";
  const type = sp.get("type");
  const parsedLimit = parseInt(sp.get("limit") || "30", 10);
  const limit = Number.isFinite(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 100) : 30;

  let q = supabaseAdmin
    .from("notifications")
    .select("*", { count: "exact" })
    .eq("actor_email", actor.email)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (unreadOnly) q = q.is("read_at", null);
  if (type) q = q.eq("type", type);

  const { data, error, count } = await q;

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, alerts: data, total: count });
}

// PATCH /api/alerts  — mark as read (single or bulk)
export async function PATCH(req: NextRequest) {
  const guard = await requireModuleAccess("/dashboard");
  if (!guard.ok) return guard.response;
  const actor = guard.user;

  if (!actor?.email) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON payload" }, { status: 400 });
  }

  const { ids, markAll } = body as { ids?: string[]; markAll?: boolean };

  if (markAll) {
    const { error } = await supabaseAdmin
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .is("read_at", null)
      .eq("actor_email", actor.email);
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, markedAll: true });
  }

  if (!Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json({ ok: false, error: "ids or markAll is required" }, { status: 400 });
  }

  const { error } = await supabaseAdmin
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("actor_email", actor.email)
    .in("id", ids);

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, marked: ids.length });
}
