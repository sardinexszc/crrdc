"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, CalendarRange, FileText, FolderOpen, Users, type LucideIcon } from "lucide-react";
import { supabase } from "@/utils/supabase/client";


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

export default function DashboardPage() {
  const router = useRouter();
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

  const fetchDashboardData = useCallback(async () => {
    try {
      // Fetch documents
      const { data: documents } = await supabase
        .from("documents")
        .select("document_category, status, document_label");

      if (documents) {
        const documentsList = documents as Array<{
          document_category?: string | null;
          status?: string | null;
          document_label?: string | null;
        }>;
        const isoCount = documentsList.filter(d => d.document_category === "ISO Documents").length;
        const procurementDocuments = documentsList.filter(d => d.document_category === "Procurement");
        const procurementInCount = 0;
        const procurementOutCount = procurementDocuments.length;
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
    fetchDashboardData();
  }, [fetchDashboardData]);

  if (loading) {
    return (
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8" aria-busy="true">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-line" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl bg-line/70" />
          ))}
        </div>
        <div className="mt-6 h-80 animate-pulse rounded-xl bg-line/60" />
        <span className="sr-only">Loading dashboard…</span>
      </main>
    );
  }

  const pendingActions =
    documentStats.pendingDocuments +
    projectStats.inWritingProjects +
    projectStats.ipOnReview;

  const tabs = [
    { id: "documents", label: "Documents" },
    { id: "staff", label: "Faculty & Staff" },
    { id: "projects", label: "Projects" },
  ] as const;

  return (
    <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-semibold text-brand-900">Dashboard</h1>
          <p className="mt-1 text-ink-muted">Quick insights and focused module views</p>
        </div>

        <div className="mb-8 grid grid-cols-1 gap-6 xl:grid-cols-[2fr_1fr]">
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <KpiCard title="Total Documents" value={documentStats.totalDocuments} icon={FileText} />
            <KpiCard title="Active Employees" value={facultyStats.activeEmployees} icon={Users} />
            <KpiCard title="Total Projects" value={projectStats.totalProjects} icon={FolderOpen} />
            <KpiCard title="Pending Actions" value={pendingActions} icon={AlertTriangle} tone="warning" />
          </div>

          <section aria-labelledby="needs-attention" className="rounded-xl border border-line bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="needs-attention" className="font-semibold text-ink">Needs Attention</h2>
              <span className="text-xs text-ink-muted">Top priorities</span>
            </div>
            <ul className="space-y-2">
              {[
                { label: "Pending documents", hint: "Awaiting review", value: documentStats.pendingDocuments, href: "/document-management" },
                { label: "Projects in writing", hint: "Drafts awaiting submission", value: projectStats.inWritingProjects, href: "/project-management" },
                { label: "IP reviews", hint: "On review status", value: projectStats.ipOnReview, href: "/project-management" },
              ].map((item) => (
                <li key={item.label}>
                  <button
                    type="button"
                    onClick={() => router.push(item.href)}
                    className="group flex w-full items-center justify-between gap-3 rounded-lg border border-line p-3 text-left transition-colors hover:border-brand-700 hover:bg-brand-50"
                  >
                    <span>
                      <span className="block text-sm font-semibold text-ink">{item.label}</span>
                      <span className="block text-xs text-ink-muted">{item.hint}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className={`min-w-8 rounded-full px-2.5 py-0.5 text-center text-sm font-bold ${item.value > 0 ? "bg-amber-100 text-amber-900" : "bg-brand-50 text-brand-800"}`}>
                        {item.value}
                      </span>
                      <ArrowRight aria-hidden="true" className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div role="tablist" aria-label="Module overview" className="mb-6 inline-flex flex-wrap gap-1 rounded-xl border border-line bg-white p-1">
          {tabs.map((tab) => {
            const selected = activeModule === tab.id;
            return (
              <button
                key={tab.id}
                id={`tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`panel-${tab.id}`}
                onClick={() => setActiveModule(tab.id)}
                className={`h-9 rounded-lg px-4 text-sm font-semibold transition-colors ${
                  selected ? "bg-brand-700 text-white" : "text-ink-muted hover:bg-brand-50 hover:text-brand-800"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div id={`panel-${activeModule}`} role="tabpanel" aria-labelledby={`tab-${activeModule}`} className="mb-10">
          {activeModule === "documents" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr]">
              <Panel title="Document Overview" onDetails={() => router.push("/document-management")}>
                <div className="space-y-3">
                  <MiniBar label="Pending" value={documentStats.pendingDocuments} max={documentStats.totalDocuments} tone="bg-amber-500" />
                  <MiniBar label="Approved" value={documentStats.approvedDocuments} max={documentStats.totalDocuments} tone="bg-brand-600" />
                  <MiniBar label="Archived" value={documentStats.archivedDocuments} max={documentStats.totalDocuments} tone="bg-ink-muted/50" />
                </div>
                <div className="mt-6 grid grid-cols-2 gap-4">
                  <Stat label="ISO Documents" value={documentStats.isoDocuments} />
                  <Stat label="Procurement" value={documentStats.procurementIn + documentStats.procurementOut} />
                </div>
              </Panel>
              <Donut
                title="Document Status"
                segments={[
                  { label: "Pending", value: documentStats.pendingDocuments, color: "#d97706" },
                  { label: "Approved", value: documentStats.approvedDocuments, color: "#2a8f0c" },
                  { label: "Archived", value: documentStats.archivedDocuments, color: "#a8a89c" },
                ]}
              />
            </div>
          )}

          {activeModule === "staff" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr]">
              <Panel title="Faculty & Staff Snapshot" onDetails={() => router.push("/faculties-staff")}>
                <div className="grid grid-cols-2 gap-4">
                  <Stat label="Total Employees" value={facultyStats.totalEmployees} />
                  <Stat label="Active" value={facultyStats.activeEmployees} />
                  <Stat label="On Study Leave" value={facultyStats.onStudyLeave} />
                  <Stat
                    label="Active Ratio"
                    value={`${facultyStats.totalEmployees > 0 ? Math.round((facultyStats.activeEmployees / facultyStats.totalEmployees) * 100) : 0}%`}
                  />
                </div>
              </Panel>
              <Donut
                title="Staff Status"
                segments={[
                  { label: "Active", value: facultyStats.activeEmployees, color: "#2a8f0c" },
                  { label: "Study Leave", value: facultyStats.onStudyLeave, color: "#d97706" },
                ]}
              />
            </div>
          )}

          {activeModule === "projects" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr]">
              <Panel title="Project Health" onDetails={() => router.push("/project-management")}>
                <div className="space-y-3">
                  <MiniBar label="Completed" value={projectStats.completedProjects} max={projectStats.totalProjects} tone="bg-brand-600" />
                  <MiniBar label="Submitted" value={projectStats.submittedProjects} max={projectStats.totalProjects} tone="bg-sky-600" />
                  <MiniBar label="In Writing" value={projectStats.inWritingProjects} max={projectStats.totalProjects} tone="bg-amber-500" />
                  <MiniBar label="Deferred" value={projectStats.deferredProjects} max={projectStats.totalProjects} tone="bg-orange-600" />
                </div>
                <div className="mt-6 grid grid-cols-2 gap-4">
                  <Stat label="Internally Funded" value={projectStats.internallyFunded} />
                  <Stat label="Externally Funded" value={projectStats.externallyFunded} />
                </div>
              </Panel>
              <Donut
                title="IP Status"
                segments={[
                  { label: "Submitted", value: projectStats.ipSubmitted, color: "#64748b" },
                  { label: "On Review", value: projectStats.ipOnReview, color: "#d97706" },
                  { label: "Granted", value: projectStats.ipGranted, color: "#2a8f0c" },
                ]}
              />
            </div>
          )}
        </div>

        {/* Date-range KPI filter */}
        <section aria-labelledby="kpi-range" className="rounded-xl border border-line bg-white p-5">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-100 text-brand-800">
              <CalendarRange aria-hidden="true" className="h-5 w-5" />
            </span>
            <h2 id="kpi-range" className="font-semibold text-ink">Date-Range KPI Overview</h2>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="kpi-from" className="mb-1 block text-xs font-medium text-ink-muted">From</label>
              <input id="kpi-from" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="h-10 rounded-lg border border-line px-3 text-sm text-ink focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30" />
            </div>
            <div>
              <label htmlFor="kpi-to" className="mb-1 block text-xs font-medium text-ink-muted">To</label>
              <input id="kpi-to" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="h-10 rounded-lg border border-line px-3 text-sm text-ink focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30" />
            </div>
            <button
              type="button"
              onClick={fetchKPIs}
              disabled={!dateFrom || !dateTo || kpiLoading}
              className="h-10 rounded-lg bg-brand-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {kpiLoading ? "Loading..." : "Load KPIs"}
            </button>
            {kpiData && (
              <button type="button" onClick={() => setKpiData(null)} className="h-10 px-2 text-sm font-medium text-ink-muted underline hover:text-ink">
                Clear
              </button>
            )}
          </div>

          {kpiData && (
            <dl className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
              {[
                { label: "Documents", value: kpiData.documents?.total ?? 0, sub: `${kpiData.documents?.pending ?? 0} pending` },
                { label: "Projects", value: kpiData.projects?.total ?? 0, sub: `${kpiData.projects?.completed ?? 0} completed` },
                { label: "Ext. Activities", value: kpiData.extensionActivities?.total ?? 0, sub: `${kpiData.extensionActivities?.published ?? 0} published` },
                { label: "Services", value: kpiData.services?.total ?? 0, sub: `${kpiData.services?.active ?? 0} active` },
                { label: "Staff", value: kpiData.staff?.total ?? 0, sub: `${kpiData.staff?.active ?? 0} active` },
                { label: "Backups", value: kpiData.backups?.total ?? 0, sub: `${kpiData.backups?.thisMonth ?? 0} this month` },
              ].map((card) => (
                <div key={card.label} className="flex flex-col rounded-lg border border-line bg-paper p-3">
                  <dt className="text-xs font-medium text-ink-muted">{card.label}</dt>
                  <dd className="order-first font-serif text-2xl font-semibold text-ink">{card.value}</dd>
                  <dd className="text-xs text-ink-muted">{card.sub}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      </div>
    </main>
  );
}

function KpiCard({ title, value, icon: Icon, tone = "default" }: { title: string; value: number; icon: LucideIcon; tone?: "default" | "warning" }) {
  return (
    <div className="flex flex-col-reverse justify-between gap-3 rounded-xl border border-line bg-white p-4 sm:flex-row sm:items-start sm:p-5">
      <div>
        <p className="text-sm font-medium text-ink-muted">{title}</p>
        <p className="mt-1 font-serif text-3xl font-semibold text-ink sm:mt-2 sm:text-4xl">{value}</p>
      </div>
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg sm:h-10 sm:w-10 ${tone === "warning" ? "bg-amber-100 text-amber-800" : "bg-brand-100 text-brand-800"}`}>
        <Icon aria-hidden="true" className="h-5 w-5" />
      </span>
    </div>
  );
}

function Panel({ title, onDetails, children }: { title: string; onDetails: () => void; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-white p-5">
      <div className="mb-5 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-ink">{title}</h3>
        <button type="button" onClick={onDetails} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-900">
          View details <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
      {children}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-lg border border-line p-4">
      <p className="text-xs font-medium text-ink-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-ink">{value}</p>
    </div>
  );
}

function MiniBar({ label, value, max, tone }: { label: string; value: number; max: number; tone: string }) {
  const width = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="w-24 text-sm text-ink-muted">{label}</span>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
        className="h-2.5 flex-1 overflow-hidden rounded-full bg-brand-50"
      >
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${width}%` }} />
      </div>
      <span className="w-10 text-right text-sm font-medium text-ink">{value}</span>
    </div>
  );
}

function Donut({ title, segments }: { title: string; segments: Array<{ label: string; value: number; color: string }> }) {
  const sum = segments.reduce((acc, item) => acc + item.value, 0);
  const total = sum || 1;
  let cursor = 0;
  const gradient = sum
    ? segments
        .map((segment) => {
          const start = cursor;
          cursor += (segment.value / total) * 100;
          return `${segment.color} ${start}% ${cursor}%`;
        })
        .join(", ")
    : "#eef2ea 0% 100%";

  return (
    <section className="rounded-xl border border-line bg-white p-5">
      <h3 className="mb-5 text-lg font-semibold text-ink">{title}</h3>
      <div className="flex items-center gap-6">
        <div
          role="img"
          aria-label={`${title}: ${segments.map((s) => `${s.label} ${s.value}`).join(", ")}`}
          className="relative h-28 w-28 shrink-0 rounded-full"
          style={{ background: `conic-gradient(${gradient})` }}
        >
          <div className="absolute inset-4 flex flex-col items-center justify-center rounded-full bg-white">
            <span className="font-serif text-2xl font-semibold text-ink">{sum}</span>
            <span className="text-[0.6875rem] text-ink-muted">total</span>
          </div>
        </div>
        <ul className="space-y-2">
          {segments.map((segment) => (
            <li key={segment.label} className="flex items-center gap-2 text-sm text-ink-muted">
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: segment.color }} />
              <span className="w-24">{segment.label}</span>
              <span className="font-semibold text-ink">{segment.value}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
