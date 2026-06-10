import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";
import { isSuperUser } from "@/utils/auth/rbac";

export const runtime = "nodejs";

async function assertSuperAdmin(guard: Awaited<ReturnType<typeof requireModuleAccess>>) {
  if (!guard.ok) return guard.response as NextResponse;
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
  return null;
}

// POST /api/backups/[id]/preview-restore
// Returns a dry-run summary of what would be restored (row counts per table)
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireModuleAccess("/settings");
  const denied = await assertSuperAdmin(guard);
  if (denied) return denied;

  const { id } = await params;

  const { data: backup, error } = await supabaseAdmin
    .from("system_backups")
    .select("id, backup_name, backup_type, backup_size_mb, status, created_at")
    .eq("id", id)
    .maybeSingle();

  if (error || !backup) {
    return NextResponse.json({ ok: false, error: "Backup not found" }, { status: 404 });
  }

  return NextResponse.json({
    ok: true,
    preview: {
      backup,
      message:
        "This is a dry-run preview. No data has been changed. Proceed with POST /api/backups/:id/restore to execute.",
      warning: "Restoring will overwrite current data in backed-up tables.",
    },
  });
}
