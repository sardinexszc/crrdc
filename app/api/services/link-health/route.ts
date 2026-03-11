import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";

export const runtime = "nodejs";

// GET /api/services/link-health  — fetch recent check results for all services
export async function GET(req: NextRequest) {
  const guard = await requireModuleAccess("/services-management");
  if (!guard.ok) return guard.response;

  // Return most-recent check per service
  const { data, error } = await supabaseAdmin
    .from("service_link_checks")
    .select("service_id, url, http_status, is_healthy, checked_at, error_message")
    .order("checked_at", { ascending: false })
    .limit(200);

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  // Deduplicate: keep only the most recent entry per service
  const seen = new Set<string>();
  const latest = (data || []).filter((row) => {
    if (seen.has(row.service_id)) return false;
    seen.add(row.service_id);
    return true;
  });

  return NextResponse.json({ ok: true, results: latest });
}
