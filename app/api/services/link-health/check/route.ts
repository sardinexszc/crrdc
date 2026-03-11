import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";

export const runtime = "nodejs";

// POST /api/services/link-health/check
// Checks all form_link URLs in the services table and records results
export async function POST(_req: NextRequest) {
  const guard = await requireModuleAccess("/services-management");
  if (!guard.ok) return guard.response;

  const { data: services, error: fetchErr } = await supabaseAdmin
    .from("services")
    .select("id, form_link")
    .not("form_link", "is", null)
    .neq("form_link", "");

  if (fetchErr) {
    return NextResponse.json({ ok: false, error: fetchErr.message }, { status: 500 });
  }

  const results: Array<{
    service_id: string;
    url: string;
    http_status: number | null;
    is_healthy: boolean;
    error_message: string | null;
  }> = [];

  for (const svc of services || []) {
    let http_status: number | null = null;
    let is_healthy = false;
    let error_message: string | null = null;

    try {
      // Basic URL validation before fetch
      const url = new URL(svc.form_link);
      if (!["http:", "https:"].includes(url.protocol)) {
        throw new Error("Only http/https URLs are supported");
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(svc.form_link, {
        method: "HEAD",
        signal: controller.signal,
        redirect: "follow",
      });
      clearTimeout(timeout);
      http_status = res.status;
      is_healthy = res.ok;
    } catch (err: any) {
      error_message = err?.message || "Request failed";
    }

    results.push({
      service_id: svc.id,
      url: svc.form_link,
      http_status,
      is_healthy,
      error_message,
    });
  }

  // Bulk insert results
  if (results.length > 0) {
    await supabaseAdmin.from("service_link_checks").insert(results);
  }

  return NextResponse.json({ ok: true, checked: results.length, results });
}
