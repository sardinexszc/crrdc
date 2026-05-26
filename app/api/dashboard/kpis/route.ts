import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";

export const runtime = "nodejs";

// GET /api/dashboard/kpis?from=YYYY-MM-DD&to=YYYY-MM-DD
export async function GET(req: NextRequest) {
  const guard = await requireModuleAccess("/dashboard");
  if (!guard.ok) return guard.response;

  const from = req.nextUrl.searchParams.get("from");
  const to = req.nextUrl.searchParams.get("to");

  const fromDate = from && !isNaN(Date.parse(from)) ? from : undefined;
  const toDate = to && !isNaN(Date.parse(to)) ? to : undefined;

  // Helper to apply date range filter
  function applyRange(query: any, col = "created_at") {
    if (fromDate) query = (query as any).gte(col, fromDate);
    if (toDate) query = (query as any).lte(col, toDate + "T23:59:59Z");
    return query;
  }

  const [
    docsResult,
    projectsResult,
    activitiesResult,
    servicesResult,
    staffAcadResult,
    staffNonAcadResult,
    backupsResult,
  ] = await Promise.all([
    applyRange(supabaseAdmin.from("documents").select("status", { count: "exact", head: false })),
    applyRange(supabaseAdmin.from("projects").select("project_status, agency_status", { count: "exact", head: false })),
    applyRange(supabaseAdmin.from("extension_activities").select("editorial_status, is_active", { count: "exact", head: false })),
    supabaseAdmin.from("services").select("is_active", { count: "exact", head: false }),
    supabaseAdmin.from("academic_employees").select("is_active", { count: "exact", head: false }),
    supabaseAdmin.from("non_academic_employees").select("is_active", { count: "exact", head: false }),
    applyRange(supabaseAdmin.from("system_backups").select("created_at", { count: "exact", head: false })),
  ]);

  const docs = docsResult.data || [];
  const projects = projectsResult.data || [];
  const activities = activitiesResult.data || [];
  const services = servicesResult.data || [];
  const acadStaff = staffAcadResult.data || [];
  const nonAcadStaff = staffNonAcadResult.data || [];
  const backups = backupsResult.data || [];

  const kpis = {
    documents: {
      total: docs.length,
      pending: docs.filter((d: any) => d.status === "pending").length,
      approved: docs.filter((d: any) => d.status === "approved").length,
      archived: docs.filter((d: any) => d.status === "archived").length,
    },
    projects: {
      total: projects.length,
      completed: projects.filter((p: any) => p.project_status === "completed").length,
      submitted: projects.filter((p: any) => p.project_status === "submitted").length,
      inWriting: projects.filter((p: any) => p.project_status === "proposal in writing").length,
      external: projects.filter((p: any) => p.agency_status === "externally").length,
      internal: projects.filter((p: any) => p.agency_status === "internally").length,
    },
    extensionActivities: {
      total: activities.length,
      published: activities.filter((a: any) => a.editorial_status === "published").length,
      active: activities.filter((a: any) => a.is_active).length,
    },
    services: {
      total: services.length,
      active: services.filter((s: any) => s.is_active).length,
    },
    staff: {
      totalAcademic: acadStaff.length,
      activeAcademic: acadStaff.filter((s: any) => s.is_active).length,
      totalNonAcademic: nonAcadStaff.length,
      activeNonAcademic: nonAcadStaff.filter((s: any) => s.is_active).length,
    },
    backups: {
      total: backups.length,
      thisMonth: backups.filter((b: any) => {
        if (!b?.created_at) return false;
        const created = new Date(b.created_at);
        const now = new Date();
        return created.getFullYear() === now.getFullYear() && created.getMonth() === now.getMonth();
      }).length,
    },
  };

  return NextResponse.json({ ok: true, kpis, range: { from: fromDate, to: toDate } });
}
