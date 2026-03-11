import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";

export const runtime = "nodejs";

// POST /api/content/[section]/schedule
// Body: { scheduledAt: ISO string }  — sets/clears a scheduled publish date
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ section: string }> }
) {
  const guard = await requireModuleAccess("/content-management");
  if (!guard.ok) return guard.response;

    const actor = guard.user!;
  const { section } = await params;
  const body = await req.json();
  const { scheduledAt } = body as { scheduledAt: string | null };

  if (scheduledAt !== null && isNaN(Date.parse(scheduledAt))) {
    return NextResponse.json({ ok: false, error: "Invalid scheduledAt date" }, { status: 400 });
  }

  const { error } = await supabaseAdmin
    .from("content_editorial_status")
    .update({
      scheduled_publish_at: scheduledAt ?? null,
        scheduled_by: scheduledAt ? actor.id : null,
        scheduled_by_email: scheduledAt ? actor.email : null,
    })
    .eq("section", section);

  if (error) {
    // Row may not exist — insert it
    const { error: insertErr } = await supabaseAdmin
      .from("content_editorial_status")
      .upsert({
        section,
        scheduled_publish_at: scheduledAt ?? null,
          scheduled_by: scheduledAt ? actor.id : null,
          scheduled_by_email: scheduledAt ? actor.email : null,
      });

    if (insertErr) {
      return NextResponse.json({ ok: false, error: insertErr.message }, { status: 500 });
    }
  }

  return NextResponse.json({ ok: true });
}
