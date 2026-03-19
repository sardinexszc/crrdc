import { NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isSuperUser } from "@/utils/auth/rbac";

export const runtime = "nodejs";

// GET /api/backups  — list backup records
export async function GET() {
  const guard = await requireModuleAccess("/settings");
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

  const { data, error } = await supabaseAdmin
    .from("system_backups")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, backups: data });
}
