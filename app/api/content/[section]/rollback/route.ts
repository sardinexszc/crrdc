import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";

export const runtime = "nodejs";

const SECTION_TABLES: Record<string, string> = {
  hero: "hero_section",
  about: "about_section",
  mission: "mission_vision",
  impact: "impact_section",
  activities: "activities",
  cta: "cta_section",
  contact: "contact_section",
};

// POST /api/content/[section]/rollback
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ section: string }> }
) {
  const guard = await requireModuleAccess("/content-management");
  if (!guard.ok) return guard.response;
  const actor = guard.user!;

  const { section } = await params;
  const table = SECTION_TABLES[section];

  if (!table) {
    return NextResponse.json({ ok: false, error: "Unknown section" }, { status: 400 });
  }

  const body = await req.json();
  const { versionId } = body as { versionId: string };

  if (!versionId) {
    return NextResponse.json({ ok: false, error: "versionId is required" }, { status: 400 });
  }

  const { data: version, error: fetchErr } = await supabaseAdmin
    .from("content_versions")
    .select("snapshot")
    .eq("id", versionId)
    .eq("section", section)
    .maybeSingle();

  if (fetchErr || !version) {
    return NextResponse.json({ ok: false, error: "Version not found" }, { status: 404 });
  }

  const payload = { ...(version.snapshot as Record<string, unknown>) };
  delete payload.id;
  delete payload.created_at;
  delete payload.updated_at;

  // Get the first active row id for this section table
  const { data: existing } = await supabaseAdmin
    .from(table)
    .select("id")
    .limit(1)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ ok: false, error: "No existing row to restore into" }, { status: 404 });
  }

  const { error: updateErr } = await supabaseAdmin
    .from(table)
    .update({ ...payload, updated_at: new Date().toISOString() })
    .eq("id", existing.id);

  if (updateErr) {
    return NextResponse.json({ ok: false, error: updateErr.message }, { status: 500 });
  }

  // Log to activity_logs
  await supabaseAdmin.from("activity_logs").insert({
    user_id: actor.id,
    actor_email: actor.email,
    action: "rollback",
    table_name: table,
    record_id: existing.id,
    module: "content-management",
    details: { versionId, section },
  });

  return NextResponse.json({ ok: true });
}
