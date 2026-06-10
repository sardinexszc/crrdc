import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isSuperUser } from "@/utils/auth/rbac";

export const runtime = "nodejs";

// POST /api/backups/[id]/restore
// Marks a backup as "restore_requested". The actual restore process
// should be triggered via a Supabase edge function or manual process.
// This avoids bulk-deleting live data from a Next.js API route.
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

  const { id } = await params;

  const { data: backup, error: fetchErr } = await supabaseAdmin
    .from("system_backups")
    .select("id, backup_name, status")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr || !backup) {
    return NextResponse.json({ ok: false, error: "Backup not found" }, { status: 404 });
  }

  // Flag the backup row as restore_requested
  const { error: updateErr } = await supabaseAdmin
    .from("system_backups")
    .update({ status: "restore_requested" })
    .eq("id", id);

  if (updateErr) {
    return NextResponse.json({ ok: false, error: updateErr.message }, { status: 500 });
  }

  await supabaseAdmin.from("activity_logs").insert({
    user_id: actor.id,
    actor_email: actor.email,
    action: "restore_requested",
    table_name: "system_backups",
    record_id: id,
    module: "settings",
    details: { backup_name: backup.backup_name },
  });

  return NextResponse.json({
    ok: true,
    message: `Restore request logged for backup "${backup.backup_name}". Status set to restore_requested.`,
  });
}
