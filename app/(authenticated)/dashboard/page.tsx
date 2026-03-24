"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, FolderOpen, Users, AlertTriangle, Sprout, UtensilsCrossed } from "lucide-react";
import { supabase } from "@/utils/supabase/client";
import { inventorySupabase } from "@/utils/supabase/inventory-client";
import { canAccessRoute, getRoleDisplayName, isSuperUser } from "@/utils/auth/rbac";
import { useUserRole } from "@/utils/hooks/use-user-role";


interface DocumentStats {
  totalDocuments: number;
  isoDocuments: number;
  procurementIn: number;
  procurementOut: number;
  pendingDocuments: number;
  approvedDocuments: number;
  archivedDocuments: number;
}

interface ProjectStats {
  totalProjects: number;
  completedProjects: number;
  inWritingProjects: number;
  submittedProjects: number;
  deferredProjects: number;
  cancelledProjects: number;
  internallyFunded: number;
  externallyFunded: number;
  ipSubmitted: number;
  ipOnReview: number;
  ipGranted: number;
  patentsCount: number;
  umCount: number;
  trademarkCount: number;
  copyrightCount: number;
  industrialDesignCount: number;
}

interface FacultyStats {
  totalEmployees: number;
  activeEmployees: number;
  onStudyLeave: number;
}

interface InventoryStockSummary {
  total: number;
  outOfStock: number;
  forSale: number;
}

export default function DashboardPage() {
  const router = useRouter();
  const { role, email, isLoading: accessLoading } = useUserRole();
  const [activeModule, setActiveModule] = useState<"documents" | "staff" | "projects">("documents");
  const [documentStats, setDocumentStats] = useState<DocumentStats>({
    totalDocuments: 0,
    isoDocuments: 0,
    procurementIn: 0,
    procurementOut: 0,
    pendingDocuments: 0,
    approvedDocuments: 0,
    archivedDocuments: 0,
  });

  const [projectStats, setProjectStats] = useState<ProjectStats>({
    totalProjects: 0,
    completedProjects: 0,
    inWritingProjects: 0,
    submittedProjects: 0,
    deferredProjects: 0,
    cancelledProjects: 0,
    internallyFunded: 0,
    externallyFunded: 0,
    ipSubmitted: 0,
    ipOnReview: 0,
    ipGranted: 0,
    patentsCount: 0,
    umCount: 0,
    trademarkCount: 0,
    copyrightCount: 0,
    industrialDesignCount: 0,
  });

  const [facultyStats, setFacultyStats] = useState<FacultyStats>({
    totalEmployees: 0,
    activeEmployees: 0,
    onStudyLeave: 0,
  });

  const [loading, setLoading] = useState(true);

  const [seedStock, setSeedStock] = useState<InventoryStockSummary>({ total: 0, outOfStock: 0, forSale: 0 });
  const [foodStock, setFoodStock] = useState<InventoryStockSummary>({ total: 0, outOfStock: 0, forSale: 0 });

  // Date-range KPI state
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [kpiLoading, setKpiLoading] = useState(false);
  const [kpiData, setKpiData] = useState<any | null>(null);

  const fetchKPIs = async () => {
    if (!dateFrom || !dateTo) return;
    setKpiLoading(true);
    try {
      const res = await fetch(`/api/dashboard/kpis?from=${dateFrom}&to=${dateTo}`);
      const json = await res.json();
      if (json.ok) setKpiData(json.kpis);
    } catch {
      // silently ignore
    } finally {
      setKpiLoading(false);
    }
  };

  const checkAuth = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login");
    }
  }, [router]);

  const fetchInventoryStock = useCallback(async () => {
    try {
      const [seedsRes, foodRes] = await Promise.all([
        inventorySupabase.from("seeds").select("stock,is_for_sale,is_active").eq("is_active", true),
        inventorySupabase.from("food_products").select("stock,is_for_sale,is_active").eq("is_active", true),
      ]);
      if (seedsRes.data) {
        setSeedStock({
          total: seedsRes.data.length,
          outOfStock: seedsRes.data.filter((s: { stock: number; is_for_sale: boolean }) => s.stock === 0).length,
          forSale: seedsRes.data.filter((s: { stock: number; is_for_sale: boolean }) => s.is_for_sale).length,
        });
      }
      if (foodRes.data) {
        setFoodStock({
          total: foodRes.data.length,
          outOfStock: foodRes.data.filter((p: { stock: number; is_for_sale: boolean }) => p.stock === 0).length,
          forSale: foodRes.data.filter((p: { stock: number; is_for_sale: boolean }) => p.is_for_sale).length,
        });
      }
    } catch {
      // silently ignore inventory fetch errors
    }
  }, []);

  const fetchDashboardData = useCallback(async () => {
    try {
      // Fetch documents
      const { data: documents } = await supabase
        .from("documents")
        .select("category, status, document_type");

      if (documents) {
        const documentsList = documents as Array<{
          category?: string | null;
          status?: string | null;
          document_type?: string | null;
        }>;
        const isoCount = documentsList.filter(d => d.category === "ISO Documents").length;
        const procurementDocuments = documentsList.filter(d => d.category === "Procurement");
        const procurementInCount = procurementDocuments.filter(d => d.document_type?.includes("in")).length || 0;
        const procurementOutCount = procurementDocuments.filter(d => d.document_type?.includes("out")).length || procurementDocuments.length;
        const pendingCount = documentsList.filter(d => d.status === "pending").length;
        const approvedCount = documentsList.filter(d => d.status === "approved").length;
        const archivedCount = documentsList.filter(d => d.status === "archived").length;

        setDocumentStats({
          totalDocuments: documentsList.length,
          isoDocuments: isoCount,
          procurementIn: procurementInCount,
          procurementOut: procurementOutCount,
          pendingDocuments: pendingCount,
          approvedDocuments: approvedCount,
          archivedDocuments: archivedCount,
        });
      }

      // Fetch projects
      const { data: projects } = await supabase
        .from("projects")
        .select("project_status, agency_status, ip_status, ip_category");

      if (projects) {
        const projectsList = projects as Array<{
          project_status?: string | null;
          agency_status?: string | null;
          ip_status?: string | null;
          ip_category?: string | null;
        }>;
        const completedCount = projectsList.filter(p => p.project_status === "completed").length;
        const inWritingCount = projectsList.filter(p => p.project_status === "proposal in writing").length;
        const submittedCount = projectsList.filter(p => p.project_status === "submitted").length;
        const deferredCount = projectsList.filter(p => p.project_status === "deferred").length;
        const cancelledCount = projectsList.filter(p => p.project_status === "canceled").length;
        const internalCount = projectsList.filter(p => p.agency_status === "internally").length;
        const externalCount = projectsList.filter(p => p.agency_status === "externally").length;
        const ipSubmittedCount = projectsList.filter(p => p.ip_status === "submitted application").length;
        const ipOnReviewCount = projectsList.filter(p => p.ip_status === "on review").length;
        const ipGrantedCount = projectsList.filter(p => p.ip_status === "granted").length;
        const patentsCount = projectsList.filter(p => p.ip_category === "patent").length;
        const umCount = projectsList.filter(p => p.ip_category === "UM").length;
        const trademarkCount = projectsList.filter(p => p.ip_category === "trademark").length;
        const copyrightCount = projectsList.filter(p => p.ip_category === "copyright").length;
        const industrialCount = projectsList.filter(p => p.ip_category === "Industrial Design").length;

        setProjectStats({
          totalProjects: projectsList.length,
          completedProjects: completedCount,
          inWritingProjects: inWritingCount,
          submittedProjects: submittedCount,
          deferredProjects: deferredCount,
          cancelledProjects: cancelledCount,
          internallyFunded: internalCount,
          externallyFunded: externalCount,
          ipSubmitted: ipSubmittedCount,
          ipOnReview: ipOnReviewCount,
          ipGranted: ipGrantedCount,
          patentsCount,
          umCount,
          trademarkCount,
          copyrightCount,
          industrialDesignCount: industrialCount,
        });
      }

      // Fetch faculty/staff
      const { data: academicEmployees } = await supabase
        .from("academic_employees")
        .select("is_active");

      const { data: nonAcademicEmployees } = await supabase
        .from("non_academic_employees")
        .select("is_active");

      const academicList = academicEmployees || [];
      const nonAcademicList = nonAcademicEmployees || [];
      const combined = [...academicList, ...nonAcademicList];

      const totalEmployees = combined.length;
      const activeEmployees = combined.filter(m => m.is_active === true).length;
      const onStudyLeave = combined.filter(m => m.is_active === false).length;

      setFacultyStats({
        totalEmployees,
        activeEmployees,
        onStudyLeave,
      });
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
    fetchDashboardData();
  }, [checkAuth, fetchDashboardData]);

  useEffect(() => {
    if (!accessLoading && isSuperUser(email, role)) {
      fetchInventoryStock();
    }
  }, [accessLoading, email, role, fetchInventoryStock]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const pendingActions =
    documentStats.pendingDocuments +
    projectStats.inWritingProjects +
    projectStats.ipOnReview;

  const moduleAccessMap = [
    { label: "Web Content", route: "/content-management" },
    { label: "Documents", route: "/document-management" },
    { label: "Projects", route: "/project-management" },
    { label: "People Management", route: "/faculties-staff" },
    { label: "Services", route: "/services-management" },
    { label: "Extension Activities", route: "/extension-activities-management" },
  ];

  const visibleModules = moduleAccessMap.filter((item) => canAccessRoute(role, item.route, email));
  const hiddenModules = moduleAccessMap.filter((item) => !canAccessRoute(role, item.route, email));

  const KpiCard = ({
    title,
    value,
    icon: Icon,
    trend,
  }: {
    title: string;
    value: number;
    icon: any;
    trend?: string;
  }) => (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-all">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">{title}</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">{value}</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-green-700 bg-green-50 border border-green-100 px-2 py-1 rounded-full">
          <Icon className="w-4 h-4" />
          <span>{trend || "Stable"}</span>
        </div>
      </div>
    </div>
  );

  const MiniBar = ({ label, value, max, tone }: { label: string; value: number; max: number; tone: string }) => {
    const width = max > 0 ? Math.round((value / max) * 100) : 0;
    return (
      <div className="flex items-center gap-3">
        <span className="w-24 text-xs text-gray-500">{label}</span>
        <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
          <div className={`h-full ${tone}`} style={{ width: `${width}%` }} />
        </div>
        <span className="w-10 text-xs text-gray-600 text-right">{value}</span>
      </div>
    );
  };

  const Donut = ({
    title,
    segments,
  }: {
    title: string;
    segments: Array<{ label: string; value: number; color: string }>;
  }) => {
    const total = segments.reduce((sum, item) => sum + item.value, 0) || 1;
    const stops = segments.reduce<number[]>((acc, item, index) => {
      const prev = acc[index - 1] || 0;
      acc.push(prev + (item.value / total) * 100);
      return acc;
    }, []);

    const gradient = segments
      .map((segment, index) => {
        const start = index === 0 ? 0 : stops[index - 1];
        const end = stops[index];
        return `${segment.color} ${start}% ${end}%`;
      })
      .join(", ");

    return (
      <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
        <p className="text-sm font-semibold text-gray-800 mb-3">{title}</p>
        <div className="flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-full"
            style={{ background: `conic-gradient(${gradient})` }}
          />
          <div className="space-y-1">
            {segments.map((segment) => (
              <div key={segment.label} className="flex items-center gap-2 text-xs text-gray-600">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: segment.color }} />
                <span className="w-20">{segment.label}</span>
                <span className="font-semibold text-gray-800">{segment.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <main className="flex-1 overflow-y-auto p-6">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
            <p className="text-gray-600">Quick insights and focused module views</p>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm mb-8">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-sm font-semibold text-gray-900">Current Effective Access</h2>
              {!accessLoading && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500">Role</span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      role === "administrative"
                        ? "bg-blue-100 text-blue-800"
                        : role === "information_communication"
                        ? "bg-purple-100 text-purple-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {getRoleDisplayName(role)}
                  </span>
                </div>
              )}
            </div>

            {accessLoading ? (
              <p className="text-sm text-gray-500">Resolving your access profile...</p>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs uppercase tracking-wide text-green-700 font-semibold mb-2">Visible Modules</p>
                  <div className="flex flex-wrap gap-2">
                    {visibleModules.map((module) => (
                      <span
                        key={module.route}
                        className="px-2.5 py-1 rounded-md text-xs font-medium bg-green-50 text-green-700 border border-green-200"
                      >
                        {module.label}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold mb-2">Hidden Modules</p>
                  <div className="flex flex-wrap gap-2">
                    {hiddenModules.map((module) => (
                      <span
                        key={module.route}
                        className="px-2.5 py-1 rounded-md text-xs font-medium bg-gray-50 text-gray-600 border border-gray-200"
                      >
                        {module.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

            {/* Date-range KPI filter */}
            <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm mb-6">
              <h2 className="text-sm font-semibold text-gray-900 mb-3">Date-Range KPI Overview</h2>
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">From</label>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={e => setDateFrom(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1e6508]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">To</label>
                  <input
                    type="date"
                    value={dateTo}
                    onChange={e => setDateTo(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1e6508]"
                  />
                </div>
                <button
                  onClick={fetchKPIs}
                  disabled={!dateFrom || !dateTo || kpiLoading}
                  className="px-5 py-2 bg-[#1e6508] text-white text-sm font-semibold rounded-lg hover:bg-[#154a06] transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {kpiLoading ? "Loading..." : "Load KPIs"}
                </button>
                {kpiData && (
                  <button onClick={() => setKpiData(null)} className="text-xs text-gray-500 hover:text-gray-700 underline">
                    Clear
                  </button>
                )}
              </div>

              {kpiData && (
                <div className="mt-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                  {[
                    { label: "Documents", value: kpiData.documents?.total ?? 0, sub: `${kpiData.documents?.pending ?? 0} pending` },
                    { label: "Projects", value: kpiData.projects?.total ?? 0, sub: `${kpiData.projects?.completed ?? 0} completed` },
                    { label: "Ext. Activities", value: kpiData.extensionActivities?.total ?? 0, sub: `${kpiData.extensionActivities?.published ?? 0} published` },
                    { label: "Services", value: kpiData.services?.total ?? 0, sub: `${kpiData.services?.active ?? 0} active` },
                    { label: "Staff", value: kpiData.staff?.total ?? 0, sub: `${kpiData.staff?.active ?? 0} active` },
                    { label: "Backups", value: kpiData.backups?.total ?? 0, sub: `${kpiData.backups?.thisMonth ?? 0} this month` },
                  ].map(card => (
                    <div key={card.label} className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                      <p className="text-xs text-gray-500 font-medium">{card.label}</p>
                      <p className="text-2xl font-bold text-gray-900">{card.value}</p>
                      <p className="text-xs text-gray-400">{card.sub}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

          {isSuperUser(email, role) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              {/* Seed Inventory Stock */}
              <button
                onClick={() => router.push("/stock-overview?tab=seeds")}
                className="w-full text-left bg-white rounded-xl border border-lime-200 p-5 shadow-sm hover:shadow-md hover:border-lime-400 transition-all group"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-lime-50 rounded-lg">
                      <Sprout className="w-5 h-5 text-lime-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">Seed Inventory</p>
                      <p className="text-xs text-gray-500">Stock at a glance</p>
                    </div>
                  </div>
                  <span className="text-xs text-lime-700 font-semibold group-hover:underline">View all →</span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 bg-lime-50 rounded-lg">
                    <p className="text-xs text-gray-500">Total Items</p>
                    <p className="text-xl font-bold text-lime-700">{seedStock.total}</p>
                  </div>
                  <div className="p-3 bg-red-50 rounded-lg">
                    <p className="text-xs text-gray-500">Out of Stock</p>
                    <p className="text-xl font-bold text-red-600">{seedStock.outOfStock}</p>
                  </div>
                  <div className="p-3 bg-green-50 rounded-lg">
                    <p className="text-xs text-gray-500">For Sale</p>
                    <p className="text-xl font-bold text-green-700">{seedStock.forSale}</p>
                  </div>
                </div>
              </button>

              {/* Food Products Stock */}
              <button
                onClick={() => router.push("/stock-overview?tab=food")}
                className="w-full text-left bg-white rounded-xl border border-amber-200 p-5 shadow-sm hover:shadow-md hover:border-amber-400 transition-all group"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-amber-50 rounded-lg">
                      <UtensilsCrossed className="w-5 h-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-900">Food Products</p>
                      <p className="text-xs text-gray-500">Stock at a glance</p>
                    </div>
                  </div>
                  <span className="text-xs text-amber-700 font-semibold group-hover:underline">View all →</span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 bg-amber-50 rounded-lg">
                    <p className="text-xs text-gray-500">Total Items</p>
                    <p className="text-xl font-bold text-amber-700">{foodStock.total}</p>
                  </div>
                  <div className="p-3 bg-red-50 rounded-lg">
                    <p className="text-xs text-gray-500">Out of Stock</p>
                    <p className="text-xl font-bold text-red-600">{foodStock.outOfStock}</p>
                  </div>
                  <div className="p-3 bg-green-50 rounded-lg">
                    <p className="text-xs text-gray-500">For Sale</p>
                    <p className="text-xl font-bold text-green-700">{foodStock.forSale}</p>
                  </div>
                </div>
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-[2fr,1fr] gap-6 mb-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <KpiCard title="Total Documents" value={documentStats.totalDocuments} icon={FileText} trend="Updated" />
              <KpiCard title="Active Employees" value={facultyStats.activeEmployees} icon={Users} trend="Stable" />
              <KpiCard title="Active Projects" value={projectStats.totalProjects} icon={FolderOpen} trend="Running" />
              <KpiCard title="Pending Actions" value={pendingActions} icon={AlertTriangle} trend="Needs review" />
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-gray-900">Needs Attention</h2>
                <span className="text-xs text-gray-500">Top priorities</span>
              </div>
              <div className="space-y-4">
                <button
                  onClick={() => router.push("/document-management")}
                  className="w-full text-left p-3 rounded-lg border border-gray-100 hover:border-green-200 hover:bg-green-50 transition"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">Pending documents</p>
                      <p className="text-xs text-gray-500">Awaiting review</p>
                    </div>
                    <span className="text-sm font-bold text-green-700">{documentStats.pendingDocuments}</span>
                  </div>
                </button>
                <button
                  onClick={() => router.push("/project-management")}
                  className="w-full text-left p-3 rounded-lg border border-gray-100 hover:border-green-200 hover:bg-green-50 transition"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">Projects in writing</p>
                      <p className="text-xs text-gray-500">Drafts awaiting submission</p>
                    </div>
                    <span className="text-sm font-bold text-green-700">{projectStats.inWritingProjects}</span>
                  </div>
                </button>
                <button
                  onClick={() => router.push("/project-management")}
                  className="w-full text-left p-3 rounded-lg border border-gray-100 hover:border-green-200 hover:bg-green-50 transition"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">IP reviews</p>
                      <p className="text-xs text-gray-500">On review status</p>
                    </div>
                    <span className="text-sm font-bold text-green-700">{projectStats.ipOnReview}</span>
                  </div>
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-2 shadow-sm mb-6">
            <div className="flex flex-wrap gap-2">
              {[
                { id: "documents", label: "Documents" },
                { id: "staff", label: "Faculty & Staff" },
                { id: "projects", label: "Projects" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveModule(tab.id as typeof activeModule)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                    activeModule === tab.id
                      ? "bg-[#1e6508] text-white"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {activeModule === "documents" && (
            <div className="grid grid-cols-1 lg:grid-cols-[1.2fr,1fr] gap-6 mb-10">
              <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Document Overview</h3>
                  <button
                    onClick={() => router.push("/document-management")}
                    className="text-sm text-[#1e6508] hover:text-[#154a06] font-semibold"
                  >
                    View details
                  </button>
                </div>
                <div className="space-y-3">
                  <MiniBar label="Pending" value={documentStats.pendingDocuments} max={documentStats.totalDocuments} tone="bg-amber-400" />
                  <MiniBar label="Approved" value={documentStats.approvedDocuments} max={documentStats.totalDocuments} tone="bg-green-500" />
                  <MiniBar label="Archived" value={documentStats.archivedDocuments} max={documentStats.totalDocuments} tone="bg-gray-400" />
                </div>
                <div className="mt-6 grid grid-cols-2 gap-4">
                  <div className="p-3 rounded-lg border border-gray-100">
                    <p className="text-xs text-gray-500">ISO Documents</p>
                    <p className="text-xl font-semibold text-gray-900">{documentStats.isoDocuments}</p>
                  </div>
                  <div className="p-3 rounded-lg border border-gray-100">
                    <p className="text-xs text-gray-500">Procurement</p>
                    <p className="text-xl font-semibold text-gray-900">{documentStats.procurementIn + documentStats.procurementOut}</p>
                  </div>
                </div>
              </div>
              <Donut
                title="Document Status"
                segments={[
                  { label: "Pending", value: documentStats.pendingDocuments, color: "#F59E0B" },
                  { label: "Approved", value: documentStats.approvedDocuments, color: "#22C55E" },
                  { label: "Archived", value: documentStats.archivedDocuments, color: "#9CA3AF" },
                ]}
              />
            </div>
          )}

          {activeModule === "staff" && (
            <div className="grid grid-cols-1 lg:grid-cols-[1.2fr,1fr] gap-6 mb-10">
              <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Faculty & Staff Snapshot</h3>
                  <button
                    onClick={() => router.push("/faculties-staff")}
                    className="text-sm text-[#1e6508] hover:text-[#154a06] font-semibold"
                  >
                    View details
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg border border-gray-100">
                    <p className="text-xs text-gray-500">Total Employees</p>
                    <p className="text-2xl font-semibold text-gray-900">{facultyStats.totalEmployees}</p>
                  </div>
                  <div className="p-4 rounded-lg border border-gray-100">
                    <p className="text-xs text-gray-500">Active</p>
                    <p className="text-2xl font-semibold text-gray-900">{facultyStats.activeEmployees}</p>
                  </div>
                  <div className="p-4 rounded-lg border border-gray-100">
                    <p className="text-xs text-gray-500">On Study Leave</p>
                    <p className="text-2xl font-semibold text-gray-900">{facultyStats.onStudyLeave}</p>
                  </div>
                  <div className="p-4 rounded-lg border border-gray-100">
                    <p className="text-xs text-gray-500">Active Ratio</p>
                    <p className="text-2xl font-semibold text-gray-900">
                      {facultyStats.totalEmployees > 0
                        ? Math.round((facultyStats.activeEmployees / facultyStats.totalEmployees) * 100)
                        : 0}%
                    </p>
                  </div>
                </div>
              </div>
              <Donut
                title="Staff Status"
                segments={[
                  { label: "Active", value: facultyStats.activeEmployees, color: "#22C55E" },
                  { label: "Study Leave", value: facultyStats.onStudyLeave, color: "#F59E0B" },
                ]}
              />
            </div>
          )}

          {activeModule === "projects" && (
            <div className="grid grid-cols-1 lg:grid-cols-[1.2fr,1fr] gap-6 mb-10">
              <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Project Health</h3>
                  <button
                    onClick={() => router.push("/project-management")}
                    className="text-sm text-[#1e6508] hover:text-[#154a06] font-semibold"
                  >
                    View details
                  </button>
                </div>
                <div className="space-y-3">
                  <MiniBar label="Completed" value={projectStats.completedProjects} max={projectStats.totalProjects} tone="bg-green-500" />
                  <MiniBar label="Submitted" value={projectStats.submittedProjects} max={projectStats.totalProjects} tone="bg-blue-500" />
                  <MiniBar label="In Writing" value={projectStats.inWritingProjects} max={projectStats.totalProjects} tone="bg-amber-400" />
                  <MiniBar label="Deferred" value={projectStats.deferredProjects} max={projectStats.totalProjects} tone="bg-orange-400" />
                </div>
                <div className="mt-6 grid grid-cols-2 gap-4">
                  <div className="p-3 rounded-lg border border-gray-100">
                    <p className="text-xs text-gray-500">Internally Funded</p>
                    <p className="text-xl font-semibold text-gray-900">{projectStats.internallyFunded}</p>
                  </div>
                  <div className="p-3 rounded-lg border border-gray-100">
                    <p className="text-xs text-gray-500">Externally Funded</p>
                    <p className="text-xl font-semibold text-gray-900">{projectStats.externallyFunded}</p>
                  </div>
                </div>
              </div>
              <Donut
                title="IP Status"
                segments={[
                  { label: "Submitted", value: projectStats.ipSubmitted, color: "#94A3B8" },
                  { label: "On Review", value: projectStats.ipOnReview, color: "#F59E0B" },
                  { label: "Granted", value: projectStats.ipGranted, color: "#22C55E" },
                ]}
              />
            </div>
          )}
    </main>
  );
}