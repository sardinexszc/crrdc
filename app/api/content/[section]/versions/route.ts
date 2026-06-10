import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";

export const runtime = "nodejs";

// GET /api/content/[section]/versions
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ section: string }> }
) {
  const guard = await requireModuleAccess("/content-management");
  if (!guard.ok) return guard.response;

  const { section } = await params;

  const { data, error } = await supabaseAdmin
    .from("content_versions")
    .select("id, label, saved_by_email, created_at")
    .eq("section", section)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, versions: data });
}

// POST /api/content/[section]/versions  — save current state as a named version
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ section: string }> }
) {
  const guard = await requireModuleAccess("/content-management");
  if (!guard.ok) return guard.response;
  if (!guard.user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const actor = guard.user;

  const { section } = await params;
  const body = await req.json();
  const { snapshot, label } = body as { snapshot: Record<string, unknown>; label?: string };

  if (!snapshot || typeof snapshot !== "object") {
    return NextResponse.json({ ok: false, error: "snapshot is required" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("content_versions")
    .insert({
      section,
      snapshot,
      label: label || null,
      saved_by: actor.id,
      saved_by_email: actor.email,
    })
    .select("id, created_at")
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, version: data });
}
