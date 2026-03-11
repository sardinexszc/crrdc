import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isSuperUser } from "@/utils/auth/rbac";

export const runtime = "nodejs";

// GET /api/backups  — list backup records
export async function GET(_req: NextRequest) {
  const guard = await requireModuleAccess("/settings");
  if (!guard.ok) return guard.response;

  const { data: profile } = await supabaseAdmin
    .from("users")
    .select("role")
    .eq("id", guard.user.id)
    .maybeSingle();

  if (!isSuperUser(guard.user.email, profile?.role)) {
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
