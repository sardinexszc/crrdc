"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ChevronRight,
  FileText,
  FolderOpen,
  Users,
  type LucideIcon,
} from "lucide-react";
import { supabase } from "@/utils/supabase/client";
import { canAccessRoute } from "@/utils/auth/rbac";
import { usePortalSession } from "../contexts/PortalSessionContext";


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
  const session = usePortalSession();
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
      <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8" aria-busy="true">
        <div className="mx-auto max-w-[90rem]">
          <div className="h-12 w-64 animate-pulse rounded-full bg-white/60" />
          <div className="mt-8 grid gap-4 xl:grid-cols-12">
            <div className="grid grid-cols-2 gap-4 xl:col-span-7">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className={`h-36 animate-pulse rounded-[1.75rem] ${i === 0 ? "bg-brand-950/80" : "glass"}`} />
              ))}
            </div>
            <div className="h-[19rem] animate-pulse rounded-[1.75rem] bg-brand-950/80 xl:col-span-5" />
          </div>
          <div className="glass mt-4 h-80 animate-pulse rounded-[1.75rem]" />
        </div>
        <span className="sr-only">Loading dashboard…</span>
      </main>
    );
  }

  const pendingActions =
    documentStats.pendingDocuments +
    projectStats.inWritingProjects +
    projectStats.ipOnReview;

  const can = (href: string) => canAccessRoute(session.role, href, session.email, session.rawRole);
  const firstName = (session.fullName || "").trim().split(/\s+/)[0];
  const today = new Date();

  const attention = [
    { label: "Pending documents", hint: "Awaiting review", value: documentStats.pendingDocuments, href: "/document-management", icon: FileText },
    { label: "Projects in writing", hint: "Drafts awaiting submission", value: projectStats.inWritingProjects, href: "/project-management", icon: FolderOpen },
    { label: "IP reviews", hint: "On review status", value: projectStats.ipOnReview, href: "/project-management", icon: AlertTriangle },
  ].sort((a, b) => b.value - a.value);
  const [topItem, ...otherItems] = attention;

  const tabs = [
    { id: "documents", label: "Documents", href: "/document-management" },
    { id: "staff", label: "Faculty & Staff", href: "/faculties-staff" },
    { id: "projects", label: "Projects", href: "/project-management" },
  ] as const;
  const activeTab = tabs.find((tab) => tab.id === activeModule) ?? tabs[0];

  const completionRate = projectStats.totalProjects > 0 ? (projectStats.completedProjects / projectStats.totalProjects) * 100 : 0;
  const activeRatio = facultyStats.totalEmployees > 0 ? Math.round((facultyStats.activeEmployees / facultyStats.totalEmployees) * 100) : 0;

  return (
    <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[90rem]">
        {/* Title row */}
        <div className="portal-rise mb-6 flex flex-col gap-5 sm:mb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">Dashboard</h1>
            <p className="mt-2 text-sm text-ink-muted sm:text-base">
              {today.toLocaleDateString("en-PH", { weekday: "long", day: "numeric", month: "long" })}
              <span aria-hidden="true"> · </span>
              {pendingActions > 0 ? `${pendingActions} ${pendingActions === 1 ? "item needs" : "items need"} attention` : "Nothing waiting on you"}
              <span className="block">Quick insights and focused module views</span>
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="glass flex h-14 items-center gap-3 rounded-full py-2 pl-3 pr-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/80 text-brand-800">
                <CalendarDays aria-hidden="true" className="h-[1.1rem] w-[1.1rem]" />
              </span>
              <span className="leading-tight">
                <span className="block text-sm font-semibold text-ink">{firstName ? `Hi, ${firstName}` : "Welcome back"}</span>
                <span className="block text-xs text-ink-muted">{today.toLocaleDateString("en-PH", { day: "numeric", month: "short", year: "numeric" })}</span>
              </span>
            </div>
            {can("/document-management") && (
              <Link
                href="/document-management"
                className="inline-flex h-14 flex-1 items-center justify-center gap-2 rounded-full bg-brand-950 px-6 text-sm font-semibold text-white shadow-[0_12px_24px_-12px_rgb(11_42_18/0.8)] transition-transform hover:-translate-y-0.5 sm:flex-none"
              >
                <FileText aria-hidden="true" className="h-4 w-4 text-gold-400" />
                Open documents
              </Link>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          {/* KPI cards */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:col-span-7">
            <section className="glass-dark portal-rise relative flex min-h-36 flex-col justify-between overflow-hidden rounded-[1.75rem] p-4 sm:p-5">
              <CardLabel icon={FileText} dark>Total Documents</CardLabel>
              <p className="font-display mt-3 flex-1 text-3xl font-semibold tabular-nums tracking-tight sm:text-4xl">{documentStats.totalDocuments}</p>
              <p className="mt-2 text-xs text-white/65">
                {documentStats.approvedDocuments} approved · {documentStats.pendingDocuments} pending
              </p>
              <StackedBar
                label="Document status"
                items={[
                  { label: "Approved", value: documentStats.approvedDocuments, className: "bg-white" },
                  { label: "Pending", value: documentStats.pendingDocuments, className: "bg-gold-400" },
                  { label: "Archived", value: documentStats.archivedDocuments, className: "bg-white/30" },
                ]}
              />
            </section>

            <KpiCard
              icon={Users}
              title="Active Employees"
              value={facultyStats.activeEmployees}
              total={facultyStats.totalEmployees}
              footer={<span>{facultyStats.onStudyLeave} on study leave</span>}
              delay={60}
            />
            <KpiCard
              icon={FolderOpen}
              title="Total Projects"
              value={projectStats.totalProjects}
              footer={
                <>
                  <Chip>{projectStats.completedProjects} completed</Chip>
                  <Chip>{projectStats.inWritingProjects} in writing</Chip>
                </>
              }
              delay={120}
            />
            <KpiCard
              icon={AlertTriangle}
              title="Pending Actions"
              value={pendingActions}
              highlight={pendingActions > 0}
              footer={
                <>
                  <Chip>{documentStats.pendingDocuments} documents</Chip>
                  <Chip>{projectStats.ipOnReview} IP</Chip>
                </>
              }
              delay={180}
            />
          </div>

          {/* Needs attention */}
          <section aria-labelledby="needs-attention" className="glass-dark portal-rise flex flex-col rounded-[1.75rem] p-4 sm:p-5 xl:col-span-5" style={{ animationDelay: "120ms" }}>
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 id="needs-attention" className="text-base font-semibold tracking-tight">Needs Attention</h2>
                <p className="text-xs text-white/60">Top priorities</p>
              </div>
              <span aria-hidden="true" className="mt-1 h-2.5 w-2.5 rounded-full bg-gold-400 shadow-[0_0_0_4px_rgb(251_213_2/0.18)]" />
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-4 sm:p-5">
              {topItem.value > 0 ? (
                <>
                  <p className="text-xs font-medium text-gold-300">Most waiting</p>
                  <div className="mt-1 flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xl font-semibold tracking-tight sm:text-2xl">{topItem.label}</p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-white/60">
                        <topItem.icon aria-hidden="true" className="h-3.5 w-3.5" />
                        {topItem.hint}
                      </p>
                    </div>
                    <p className="font-display text-4xl font-semibold tabular-nums tracking-tight">{topItem.value}</p>
                  </div>
                  {can(topItem.href) && (
                    <div className="mt-4 flex justify-end">
                      <Link href={topItem.href} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-5 text-sm font-semibold text-brand-950 transition-transform hover:-translate-y-0.5">
                        Open <span className="sr-only">{topItem.label}</span>
                        <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                      </Link>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex items-center gap-3 py-2">
                  <CheckCircle2 aria-hidden="true" className="h-8 w-8 shrink-0 text-gold-400" />
                  <div>
                    <p className="text-lg font-semibold tracking-tight">All caught up</p>
                    <p className="text-xs text-white/60">Nothing is waiting for review right now.</p>
                  </div>
                </div>
              )}
            </div>

            <p className="mb-1 mt-4 px-1 text-xs font-medium text-white/50">After that</p>
            <ul className="space-y-1">
              {otherItems.map((item) => {
                const content = (
                  <>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm font-semibold tabular-nums">{item.value}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{item.label}</span>
                      <span className="block text-xs text-white/55">{item.hint}</span>
                    </span>
                  </>
                );
                return (
                  <li key={item.label}>
                    {can(item.href) ? (
                      <Link href={item.href} className="group flex items-center gap-3 rounded-2xl px-1 py-2 transition-colors hover:bg-white/[0.06]">
                        {content}
                        <ChevronRight aria-hidden="true" className="h-4 w-4 text-white/50 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    ) : (
                      <div className="flex items-center gap-3 px-1 py-2">{content}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Module overview */}
          <section aria-labelledby="module-overview" className="glass portal-rise rounded-[1.75rem] p-4 sm:p-6 xl:col-span-8" style={{ animationDelay: "180ms" }}>
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 id="module-overview" className="text-base font-semibold tracking-tight text-ink">Module Overview</h2>
                <p className="text-xs text-ink-muted">Pick a module to see its breakdown</p>
              </div>
              <div className="flex items-center gap-2">
                <div role="tablist" aria-label="Module overview" className="flex flex-1 rounded-full bg-ink/[0.05] p-1 sm:flex-none">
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
                        className={`h-9 flex-1 whitespace-nowrap rounded-full px-3 text-xs font-semibold transition-all sm:flex-none sm:px-4 sm:text-sm ${
                          selected ? "bg-white text-ink shadow-[0_4px_12px_-6px_rgb(11_42_18/0.35)]" : "text-ink-muted hover:text-ink"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
                {can(activeTab.href) && (
                  <Link
                    href={activeTab.href}
                    aria-label={`View ${activeTab.label} details`}
                    title="View details"
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/80 text-ink shadow-sm transition-transform hover:translate-x-0.5"
                  >
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </Link>
                )}
              </div>
            </div>

            <div id={`panel-${activeModule}`} role="tabpanel" aria-labelledby={`tab-${activeModule}`}>
              {activeModule === "documents" && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.3fr_1fr] lg:gap-8">
                  <div>
                    <div className="space-y-4">
                      <Bar label="Pending" value={documentStats.pendingDocuments} max={documentStats.totalDocuments} tone="bg-gold-400" />
                      <Bar label="Approved" value={documentStats.approvedDocuments} max={documentStats.totalDocuments} tone="bg-brand-950" />
                      <Bar label="Archived" value={documentStats.archivedDocuments} max={documentStats.totalDocuments} tone="bg-ink-muted/40" />
                    </div>
                    <div className="mt-6 grid grid-cols-2 gap-3">
                      <Stat label="ISO Documents" value={documentStats.isoDocuments} />
                      <Stat label="Procurement" value={documentStats.procurementIn + documentStats.procurementOut} />
                    </div>
                  </div>
                  <Donut
                    title="Document Status"
                    segments={[
                      { label: "Pending", value: documentStats.pendingDocuments, color: "#fbd502" },
                      { label: "Approved", value: documentStats.approvedDocuments, color: "#0b2a12" },
                      { label: "Archived", value: documentStats.archivedDocuments, color: "#b6b9ad" },
                    ]}
                  />
                </div>
              )}

              {activeModule === "staff" && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.3fr_1fr] lg:gap-8">
                  <div className="grid grid-cols-2 gap-3">
                    <Stat label="Total Employees" value={facultyStats.totalEmployees} />
                    <Stat label="Active" value={facultyStats.activeEmployees} />
                    <Stat label="On Study Leave" value={facultyStats.onStudyLeave} />
                    <Stat label="Active Ratio" value={`${activeRatio}%`} />
                  </div>
                  <Donut
                    title="Staff Status"
                    segments={[
                      { label: "Active", value: facultyStats.activeEmployees, color: "#0b2a12" },
                      { label: "Study Leave", value: facultyStats.onStudyLeave, color: "#fbd502" },
                    ]}
                  />
                </div>
              )}

              {activeModule === "projects" && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.3fr_1fr] lg:gap-8">
                  <div className="space-y-4">
                    <Bar label="Completed" value={projectStats.completedProjects} max={projectStats.totalProjects} tone="bg-brand-950" />
                    <Bar label="Submitted" value={projectStats.submittedProjects} max={projectStats.totalProjects} tone="bg-brand-600" />
                    <Bar label="In Writing" value={projectStats.inWritingProjects} max={projectStats.totalProjects} tone="bg-gold-400" />
                    <Bar label="Deferred" value={projectStats.deferredProjects} max={projectStats.totalProjects} tone="bg-ink-muted/40" />
                  </div>
                  <Donut
                    title="IP Status"
                    segments={[
                      { label: "Submitted", value: projectStats.ipSubmitted, color: "#b6b9ad" },
                      { label: "On Review", value: projectStats.ipOnReview, color: "#fbd502" },
                      { label: "Granted", value: projectStats.ipGranted, color: "#0b2a12" },
                    ]}
                  />
                </div>
              )}
            </div>
          </section>

          {/* Project progress */}
          <section aria-labelledby="project-progress" className="glass portal-rise flex flex-col rounded-[1.75rem] p-4 sm:p-6 xl:col-span-4" style={{ animationDelay: "240ms" }}>
            <h2 id="project-progress" className="text-base font-semibold tracking-tight text-ink">Project Progress</h2>
            <p className="text-xs text-ink-muted">Completed share of all projects</p>
            <p className="font-display mt-4 text-5xl font-semibold tabular-nums tracking-tight text-ink">
              {completionRate.toFixed(1)}
              <span className="ml-0.5 text-xl text-ink-muted">%</span>
            </p>
            <div className="mt-5 space-y-4">
              <Bar label="Internally Funded" value={projectStats.internallyFunded} max={projectStats.totalProjects} tone="bg-brand-950" />
              <Bar label="Externally Funded" value={projectStats.externallyFunded} max={projectStats.totalProjects} tone="bg-brand-600" />
            </div>
            <div className="mt-6 border-t border-ink/5 pt-4">
              <p className="mb-2 text-xs font-medium text-ink-muted">Intellectual property</p>
              <ul className="flex flex-wrap gap-1.5">
                {[
                  { label: "Patents", value: projectStats.patentsCount },
                  { label: "Utility models", value: projectStats.umCount },
                  { label: "Trademarks", value: projectStats.trademarkCount },
                  { label: "Copyrights", value: projectStats.copyrightCount },
                  { label: "Industrial designs", value: projectStats.industrialDesignCount },
                ].map((ip) => (
                  <li key={ip.label} className="inline-flex items-center gap-1.5 rounded-full bg-white/70 py-1 pl-1 pr-3 text-xs text-ink-muted">
                    <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-950 px-1.5 text-[0.6875rem] font-semibold tabular-nums text-white">{ip.value}</span>
                    {ip.label}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Date-range KPI filter */}
          <section aria-labelledby="kpi-range" className="glass portal-rise rounded-[1.75rem] p-4 sm:p-6 xl:col-span-12" style={{ animationDelay: "300ms" }}>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-950 text-gold-400">
                  <CalendarRange aria-hidden="true" className="h-5 w-5" />
                </span>
                <div>
                  <h2 id="kpi-range" className="text-base font-semibold tracking-tight text-ink">Date-Range KPI Overview</h2>
                  <p className="text-xs text-ink-muted">Pick a period to compare activity</p>
                </div>
              </div>
              <div className="flex flex-wrap items-end gap-2 sm:gap-3">
                <div className="min-w-0 flex-1 sm:flex-none">
                  <label htmlFor="kpi-from" className="mb-1 block px-3 text-xs font-medium text-ink-muted">From</label>
                  <input id="kpi-from" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className={dateInput} />
                </div>
                <div className="min-w-0 flex-1 sm:flex-none">
                  <label htmlFor="kpi-to" className="mb-1 block px-3 text-xs font-medium text-ink-muted">To</label>
                  <input id="kpi-to" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className={dateInput} />
                </div>
                <button
                  type="button"
                  onClick={fetchKPIs}
                  disabled={!dateFrom || !dateTo || kpiLoading}
                  className="h-11 w-full rounded-full bg-brand-950 px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-900 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
                >
                  {kpiLoading ? "Loading..." : "Load KPIs"}
                </button>
                {kpiData && (
                  <button type="button" onClick={() => setKpiData(null)} className="h-11 rounded-full px-4 text-sm font-medium text-ink-muted hover:bg-white/70 hover:text-ink">
                    Clear
                  </button>
                )}
              </div>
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
                  <div key={card.label} className="flex flex-col rounded-2xl bg-white/65 p-4">
                    <dt className="text-xs font-medium text-ink-muted">{card.label}</dt>
                    <dd className="font-display order-first text-2xl font-semibold tabular-nums tracking-tight text-ink">{card.value}</dd>
                    <dd className="text-xs text-ink-muted">{card.sub}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

const dateInput =
  "h-11 w-full rounded-full border border-white/80 bg-white/70 px-4 text-sm text-ink focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30";

function CardLabel({ icon: Icon, dark = false, children }: { icon: LucideIcon; dark?: boolean; children: React.ReactNode }) {
  return (
    <p className={`flex items-center gap-2 text-xs font-medium sm:text-sm ${dark ? "text-white/75" : "text-ink-muted"}`}>
      <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
      {children}
    </p>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-white/75 px-2.5 py-1 text-[0.6875rem] font-medium text-ink-muted">{children}</span>;
}

function KpiCard({
  icon,
  title,
  value,
  total,
  footer,
  highlight = false,
  delay = 0,
}: {
  icon: LucideIcon;
  title: string;
  value: number;
  total?: number;
  footer: React.ReactNode;
  highlight?: boolean;
  delay?: number;
}) {
  return (
    <section className="glass portal-rise relative flex min-h-36 flex-col justify-between rounded-[1.75rem] p-4 sm:p-5" style={{ animationDelay: `${delay}ms` }}>
      {highlight && <span aria-hidden="true" className="absolute right-4 top-4 h-2.5 w-2.5 rounded-full bg-gold-400 shadow-[0_0_0_4px_rgb(251_213_2/0.25)] sm:right-5 sm:top-5" />}
      <CardLabel icon={icon}>{title}</CardLabel>
      <p className="font-display mt-3 text-3xl font-semibold tabular-nums tracking-tight text-ink sm:text-4xl">
        {value}
        {total !== undefined && <span className="text-lg font-medium text-ink-muted sm:text-xl"> / {total}</span>}
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5 text-xs text-ink-muted">{footer}</div>
    </section>
  );
}

// Status split as one segmented bar, for the dark documents card.
function StackedBar({ label, items }: { label: string; items: Array<{ label: string; value: number; className: string }> }) {
  const sum = items.reduce((acc, item) => acc + item.value, 0);
  return (
    <div role="img" aria-label={`${label}: ${items.map((i) => `${i.label} ${i.value}`).join(", ")}`} className="mt-3 flex h-2 gap-1 overflow-hidden">
      {sum === 0 ? (
        <span className="flex-1 rounded-full bg-white/15" />
      ) : (
        items
          .filter((item) => item.value > 0)
          .map((item) => <span key={item.label} className={`rounded-full ${item.className}`} style={{ flexGrow: item.value, flexBasis: 0, minWidth: "0.5rem" }} />)
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-2xl bg-white/65 p-4">
      <p className="text-xs font-medium text-ink-muted">{label}</p>
      <p className="font-display mt-1 text-2xl font-semibold tabular-nums tracking-tight text-ink">{value}</p>
    </div>
  );
}

function Bar({ label, value, max, tone }: { label: string; value: number; max: number; tone: string }) {
  const width = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
        <span className="flex items-center gap-2 text-ink">
          <span aria-hidden="true" className={`h-2 w-2 rounded-full ${tone}`} />
          {label}
        </span>
        <span className="tabular-nums text-ink-muted">
          <span className="font-semibold text-ink">{value}</span> · {width}%
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
        className="h-2 overflow-hidden rounded-full bg-ink/[0.07]"
      >
        <div className={`h-full rounded-full transition-[width] duration-700 ${tone}`} style={{ width: `${width}%` }} />
      </div>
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
    : "rgb(28 28 23 / 0.08) 0% 100%";

  return (
    <div className="flex flex-col items-center gap-5 rounded-3xl bg-white/55 p-5 sm:flex-row lg:flex-col xl:flex-row">
      <div
        role="img"
        aria-label={`${title}: ${segments.map((s) => `${s.label} ${s.value}`).join(", ")}`}
        className="relative h-32 w-32 shrink-0 rounded-full"
        style={{ background: `conic-gradient(${gradient})` }}
      >
        <div className="absolute inset-3.5 flex flex-col items-center justify-center rounded-full bg-[#f7f8f4] shadow-[inset_0_2px_6px_rgb(11_42_18/0.08)]">
          <span className="font-display text-2xl font-semibold tabular-nums tracking-tight text-ink">{sum}</span>
          <span className="text-[0.6875rem] text-ink-muted">total</span>
        </div>
      </div>
      <div className="w-full min-w-0">
        <h3 className="mb-2 text-sm font-semibold text-ink">{title}</h3>
        <ul className="space-y-1.5">
          {segments.map((segment) => (
            <li key={segment.label} className="flex items-center gap-2 text-sm text-ink-muted">
              <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: segment.color }} />
              <span className="flex-1">{segment.label}</span>
              <span className="font-semibold tabular-nums text-ink">{segment.value}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
