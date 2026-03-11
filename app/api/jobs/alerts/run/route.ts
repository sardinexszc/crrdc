import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";

export const runtime = "nodejs";

// POST /api/jobs/alerts/run
// Scans the DB for alert conditions and writes notification rows.
// Call this from a cron/scheduler or manually from the Settings page.
export async function POST(_req: NextRequest) {
  const guard = await requireModuleAccess("/settings");
  if (!guard.ok) return guard.response;
  const actor = guard.user!;

  const created: string[] = [];

  // ── 1. Pending user approvals ─────────────────────────────
  const { data: pendingUsers } = await supabaseAdmin
    .from("users")
    .select("id, email, full_name")
    .eq("role", "pending")
    .eq("is_active", false);

  if ((pendingUsers || []).length > 0) {
    const { error } = await supabaseAdmin.from("notifications").insert({
      title: "Pending User Approvals",
      message: `${pendingUsers!.length} user(s) are waiting for approval.`,
      type: "system",
      actor_email: actor.email,
      target_type: "users",
      is_read: false,
    });
    if (!error) created.push("pending_users");
  }

  // ── 2. Expiring documents (within 30 days) ────────────────
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() + 30);

  const { data: expiringDocs } = await supabaseAdmin
    .from("employee_document_expiry")
    .select("id, employee_id, document_type, expiry_date")
    .eq("is_dismissed", false)
    .lte("expiry_date", cutoff.toISOString().split("T")[0]);

  if ((expiringDocs || []).length > 0) {
    const { error } = await supabaseAdmin.from("notifications").insert({
      title: "Expiring Employee Documents",
      message: `${expiringDocs!.length} employee document(s) will expire within 30 days.`,
      type: "staff",
      actor_email: actor.email,
      target_type: "employee_document_expiry",
      is_read: false,
    });
    if (!error) created.push("expiring_docs");
  }

  // ── 3. Projects with no activity in 60 days ───────────────
  const staleDate = new Date();
  staleDate.setDate(staleDate.getDate() - 60);

  const { data: staleProjects } = await supabaseAdmin
    .from("projects")
    .select("id, project_title")
    .not("project_status", "in", '("completed","canceled","deferred")')
    .lte("updated_at", staleDate.toISOString());

  if ((staleProjects || []).length > 0) {
    const { error } = await supabaseAdmin.from("notifications").insert({
      title: "Stale Projects Detected",
      message: `${staleProjects!.length} active project(s) have had no updates in over 60 days.`,
      type: "project",
      actor_email: actor.email,
      target_type: "projects",
      is_read: false,
    });
    if (!error) created.push("stale_projects");
  }

  return NextResponse.json({
    ok: true,
    alertsCreated: created,
    summary: {
      pendingUsers: (pendingUsers || []).length,
      expiringDocs: (expiringDocs || []).length,
      staleProjects: (staleProjects || []).length,
    },
  });
}
