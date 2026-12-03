import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { clientIp, hitRateLimit } from "@/utils/auth/rate-limit";

// Public endpoint: records anonymous visitor events from the Extension
// Activities page (page views, filter changes, CTA clicks). It is deliberately
// unauthenticated, so it only accepts a small, validated payload, is rate
// limited per IP, and writes through the server instead of opening the table
// to visitors in row-level security.

const EVENT_TYPES = new Set(["page_view", "filter_change", "cta_click", "featured_cta_click"]);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SESSION = /^[A-Za-z0-9-]{1,80}$/;
const MAX_BODY_BYTES = 4096;
const MAX_METADATA_CHARS = 1000;

const ok = () => new NextResponse(null, { status: 204 });
const bad = () => NextResponse.json({ ok: false, error: "Invalid event." }, { status: 400 });

function optionalText(value: unknown, max: number): string | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || value.length > max) return undefined;
  return value;
}

export async function POST(request: Request) {
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared > MAX_BODY_BYTES) return bad();

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return bad();
  }
  if (raw.length > MAX_BODY_BYTES) return bad();

  let body: Record<string, unknown>;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return bad();
    body = parsed as Record<string, unknown>;
  } catch {
    return bad();
  }

  const eventType = body.eventType;
  if (typeof eventType !== "string" || !EVENT_TYPES.has(eventType)) return bad();

  const activityId = optionalText(body.activityId, 36);
  if (activityId === undefined || (activityId && !UUID.test(activityId))) return bad();

  const category = optionalText(body.category, 64);
  const filterYear = optionalText(body.filterYear, 8);
  const filterMonth = optionalText(body.filterMonth, 16);
  const sessionId = optionalText(body.sessionId, 80);
  if (category === undefined || filterYear === undefined || filterMonth === undefined || sessionId === undefined) return bad();
  if (sessionId && !SESSION.test(sessionId)) return bad();

  const metadata = body.metadata ?? {};
  if (typeof metadata !== "object" || metadata === null || Array.isArray(metadata)) return bad();
  if (JSON.stringify(metadata).length > MAX_METADATA_CHARS) return bad();

  // 120 events per IP per 10 minutes is far above normal browsing.
  const { limited } = await hitRateLimit([
    { bucket: `ext-events:ip:${clientIp(request.headers)}`, limit: 120, windowSeconds: 10 * 60 },
  ]);
  if (limited) return NextResponse.json({ ok: false, error: "Too many events." }, { status: 429 });

  try {
    // Only link events to activities that are actually public.
    if (activityId) {
      const { data: activity, error } = await supabaseAdmin
        .from("extension_activities")
        .select("id")
        .eq("id", activityId)
        .eq("is_active", true)
        .eq("editorial_status", "published")
        .maybeSingle();
      if (error) throw error;
      if (!activity) return bad();
    }

    const { error } = await supabaseAdmin.from("extension_activity_events").insert({
      event_type: eventType,
      activity_id: activityId,
      category,
      filter_year: filterYear,
      filter_month: filterMonth,
      session_id: sessionId,
      metadata,
    });
    if (error) throw error;
    return ok();
  } catch (error) {
    console.error("Extension event insert failed", error);
    return NextResponse.json({ ok: false, error: "Could not record event." }, { status: 500 });
  }
}
