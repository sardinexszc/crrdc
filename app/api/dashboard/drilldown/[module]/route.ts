import { NextRequest, NextResponse } from "next/server";
import { requireModuleAccess } from "@/utils/auth/api-guard";
import { supabaseAdmin } from "@/utils/supabase/admin";

export const runtime = "nodejs";

type Module = "documents" | "projects" | "extension-activities" | "services" | "staff";

// GET /api/dashboard/drilldown/[module]?from=&to=&status=
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ module: string }> }
) {
  const guard = await requireModuleAccess("/dashboard");
  if (!guard.ok) return guard.response;

  const { module: moduleKey } = await params;
  const from = req.nextUrl.searchParams.get("from");
  const to = req.nextUrl.searchParams.get("to");
  const status = req.nextUrl.searchParams.get("status");

  const fromDate = from && !isNaN(Date.parse(from)) ? from : undefined;
  const toDate = to && !isNaN(Date.parse(to)) ? to : undefined;

  const moduleMap: Record<Module, () => Promise<NextResponse>> = {
    documents: async () => {
      let q = supabaseAdmin
        .from("documents")
        .select("id, document_name, document_label, document_category, status, submitted_by, created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      if (fromDate) q = q.gte("created_at", fromDate);
      if (toDate) q = q.lte("created_at", toDate + "T23:59:59Z");
      if (status) q = q.eq("status", status);
      const { data, error } = await q;
      if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, module: moduleKey, data });
    },
    projects: async () => {
      let q = supabaseAdmin
        .from("projects")
        .select("id, project_title, project_status, agency_status, funding_amount, project_leader, created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      if (fromDate) q = q.gte("created_at", fromDate);
      if (toDate) q = q.lte("created_at", toDate + "T23:59:59Z");
      if (status) q = q.eq("project_status", status);
      const { data, error } = await q;
      if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, module: moduleKey, data });
    },
    "extension-activities": async () => {
      let q = supabaseAdmin
        .from("extension_activities")
        .select("id, title, category, editorial_status, is_active, activity_date, location, created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      if (fromDate) q = q.gte("created_at", fromDate);
      if (toDate) q = q.lte("created_at", toDate + "T23:59:59Z");
      if (status) q = q.eq("editorial_status", status);
      const { data, error } = await q;
      if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, module: moduleKey, data });
    },
    services: async () => {
      const { data, error } = await supabaseAdmin
        .from("services")
        .select("id, title, category, is_active, display_order")
        .order("display_order", { ascending: true });
      if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, module: moduleKey, data });
    },
    staff: async () => {
      const [acad, nonAcad] = await Promise.all([
        supabaseAdmin
          .from("academic_employees")
          .select("id, full_name, division, is_active, created_at")
          .order("full_name"),
        supabaseAdmin
          .from("non_academic_employees")
          .select("id, full_name, division, is_active, created_at")
          .order("full_name"),
      ]);
      return NextResponse.json({
        ok: true,
        module: moduleKey,
        data: {
          academic: acad.data || [],
          nonAcademic: nonAcad.data || [],
        },
      });
    },
  };

  const handler = moduleMap[moduleKey as Module];
  if (!handler) {
    return NextResponse.json(
      { ok: false, error: `Unknown module. Valid: ${Object.keys(moduleMap).join(", ")}` },
      { status: 400 }
    );
  }

  return handler();
}
