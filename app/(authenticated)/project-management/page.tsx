/**
 * PROJECT MANAGEMENT PAGE
 * 
 *  IMPORTANT: This page requires Row Level Security (RLS) to be configured on the Supabase `projects` table.
 * 
 * Setup Instructions:
 * 1. Go to Supabase Dashboard → SQL Editor
 * 2. Use the template in: RLS_TEMPLATE.md (Pattern: Admin Tables)
 * 3. Replace <table_name> with 'projects' in the template SQL
 * 
 * Required Policies for projects table:
 * - SELECT: auth.role() = 'authenticated'
 * - INSERT: auth.role() = 'authenticated'
 * - UPDATE: auth.role() = 'authenticated'
 * - DELETE: auth.role() = 'authenticated'
 * 
 * If RLS is not configured, you'll see 403 Forbidden errors in the browser console.
 * See RLS_TEMPLATE.md for debugging tips.
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Edit2, Trash2, Plus, Search, Download, CheckSquare, Square, Flag, Loader2, X, FileSpreadsheet, FileText, AlertTriangle } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { ui } from "@/components/ui/styles";
import PageHeader from "../components/common/page-header";
import { EmptyTable, TableSkeleton } from "../components/common/list-parts";
import { supabase } from "@/utils/supabase/client";

import { useToast } from "@/utils/hooks/use-toast";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { exportToExcel, exportToPDF, findDuplicates } from "@/utils/exportData";
import { createNotification } from "@/utils/notifications";

interface ProjectStaff {
  name: string;
  role?: string;
}

interface Publication {
  is_published: boolean;
  doi?: string;
}

interface Project {
  id: string;
  project_title: string;
  project_summary: string;
  project_leader: string;
  project_staff: ProjectStaff[];
  project_status: "completed" | "proposal in writing" | "submitted" | "deferred" | "canceled";
  funding_agency_name: string;
  agency_status: "internally" | "externally";
  funding_amount: number;
  terminal_report_status: "submitted" | "not submitted" | "in writing";
  publication: Publication;
  ip_status: "submitted application" | "on review" | "granted";
  ip_category: "copyright" | "UM" | "trademark" | "patent" | "Industrial Design";
  created_at: string;
  updated_at: string;
}

export default function ProjectManagementPage() {
  const titleCase = (s: string) =>
    s
      .split(" ")
      .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w))
      .join(" ");
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewType, setViewType] = useState<"list" | "grid">("list");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterAgencyStatus, setFilterAgencyStatus] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [viewingProject, setViewingProject] = useState<Project | null>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  // Close the export menu on outside click or Escape.
  useEffect(() => {
    if (!showExportMenu) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!exportMenuRef.current?.contains(event.target as Node)) setShowExportMenu(false);
    };
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && setShowExportMenu(false);
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [showExportMenu]);
  const [duplicateCount, setDuplicateCount] = useState(0);
  const [staffNames, setStaffNames] = useState<string[]>([]);

  // Milestones
  interface Milestone { id: string; title: string; due_date: string | null; status: string; notes: string | null; }
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [milestonesLoading, setMilestonesLoading] = useState(false);
  const [milestoneSaving, setMilestoneSaving] = useState(false);
  const [milestoneTogglingId, setMilestoneTogglingId] = useState<string | null>(null);
  const [newMilestoneTitle, setNewMilestoneTitle] = useState("");
  const [newMilestoneDue, setNewMilestoneDue] = useState("");

  const fetchMilestones = async (projectId: string) => {
    setMilestonesLoading(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/milestones`);
      const json = await res.json();
      if (json.ok) setMilestones(json.milestones);
    } catch { /* ignore */ } finally { setMilestonesLoading(false); }
  };

  const handleAddMilestone = async () => {
    if (!viewingProject || !newMilestoneTitle.trim()) return;
    setMilestoneSaving(true);
    try {
      const res = await fetch(`/api/projects/${viewingProject.id}/milestones`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newMilestoneTitle.trim(), due_date: newMilestoneDue || null }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || "Failed to add milestone");
      setNewMilestoneTitle("");
      setNewMilestoneDue("");
      fetchMilestones(viewingProject.id);
    } catch (error: any) {
      showToast(error?.message || "Failed to add milestone", "error");
    } finally {
      setMilestoneSaving(false);
    }
  };

  const handleToggleMilestone = async (m: Milestone) => {
    if (!viewingProject) return;
    const next = m.status === "completed" ? "pending" : "completed";
    setMilestoneTogglingId(m.id);
    try {
      const res = await fetch(`/api/projects/${viewingProject.id}/milestones`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ milestoneId: m.id, status: next }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || "Failed to update milestone");
      fetchMilestones(viewingProject.id);
    } catch (error: any) {
      showToast(error?.message || "Failed to update milestone", "error");
    } finally {
      setMilestoneTogglingId(null);
    }
  };
  const [leaderMatches, setLeaderMatches] = useState<string[]>([]);
  const [staffMatches, setStaffMatches] = useState<Record<number, string[]>>({});
  const { toasts, showToast, removeToast } = useToast();

  const [formData, setFormData] = useState({
    project_title: "",
    project_summary: "",
    project_leader: "",
    project_staff: [{ name: "", role: "" }] as ProjectStaff[],
    project_status: "submitted" as Project["project_status"],
    funding_agency_name: "",
    agency_status: "internally" as Project["agency_status"],
    funding_amount: 0,
    terminal_report_status: "not submitted" as Project["terminal_report_status"],
    publication: { is_published: false, doi: "" } as Publication,
    ip_status: "submitted application" as Project["ip_status"],
    ip_category: "patent" as Project["ip_category"],
  });

  const projectStatuses = ["completed", "proposal in writing", "submitted", "deferred", "canceled"];
  const agencyStatuses = ["internally", "externally"];
  const terminalReportStatuses = ["submitted", "not submitted", "in writing"];
  const ipStatuses = ["submitted application", "on review", "granted"];
  const ipCategories = ["copyright", "UM", "trademark", "patent", "Industrial Design"];

  const getNameMatches = (value: string) => {
    const term = value.trim().toLowerCase();
    if (!term) return [] as string[];
    return staffNames
      .filter((name) => name.toLowerCase().includes(term))
      .slice(0, 8);
  };

  const fetchProjects = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setProjects(data || []);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      console.error("Error fetching projects:", errorMessage);
      showToast(`Error fetching projects: ${errorMessage}`, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  // Fetch projects
  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  useEffect(() => {
    const fetchStaffNames = async () => {
      try {
        const [academic, nonAcademic] = await Promise.all([
          supabase.from("academic_employees").select("full_name").order("full_name", { ascending: true }),
          supabase.from("non_academic_employees").select("full_name").order("full_name", { ascending: true }),
        ]);

        if (academic.error) throw academic.error;
        if (nonAcademic.error) throw nonAcademic.error;

        const combined = [...(academic.data || []), ...(nonAcademic.data || [])]
          .map((row) => row.full_name?.trim())
          .filter((name): name is string => Boolean(name));

        const uniqueNames = Array.from(new Set(combined)).sort((a, b) => a.localeCompare(b));
        setStaffNames(uniqueNames);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        console.error("Error fetching staff names:", errorMessage);
        showToast(`Error fetching staff names: ${errorMessage}`, "error");
      }
    };

    fetchStaffNames();
  }, [showToast]);

  useEffect(() => {
    if (viewingProject) {
      setMilestones([]);
      fetchMilestones(viewingProject.id);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewingProject?.id]);

  // Handle save (create/update)
  const handleSave = async () => {
    if (!formData.project_title.trim()) {
      showToast("Project title is required", "error");
      return;
    }

    if (!formData.project_leader.trim()) {
      showToast("Project leader is required", "error");
      return;
    }

    if (!formData.funding_agency_name.trim()) {
      showToast("Funding agency name is required", "error");
      return;
    }

    if (formData.project_staff.some(staff => !staff.name.trim())) {
      showToast("All project staff must have names", "error");
      return;
    }

    if (formData.publication.is_published && !formData.publication.doi?.trim()) {
      showToast("DOI is required for published projects", "error");
      return;
    }

    try {
      const projectData = {
        project_title: formData.project_title,
        project_summary: formData.project_summary,
        project_leader: formData.project_leader,
        project_staff: formData.project_staff,
        project_status: formData.project_status,
        funding_agency_name: formData.funding_agency_name,
        agency_status: formData.agency_status,
        funding_amount: formData.funding_amount,
        terminal_report_status: formData.terminal_report_status,
        publication: formData.publication,
        ip_status: formData.ip_status,
        ip_category: formData.ip_category,
        updated_at: new Date().toISOString(),
      };

      if (editingId) {
        // Update existing
        const { error } = await supabase
          .from("projects")
          .update(projectData)
          .eq("id", editingId);

        if (error) throw error;
        showToast("Project updated successfully", "success");
        await createNotification({
          title: "Project updated",
          message: `${formData.project_title} was updated.`,
          type: "project",
          targetType: "project",
          targetId: editingId,
        });
      } else {
        // Create new
        const { error } = await supabase.from("projects").insert([projectData]);

        if (error) throw error;
        showToast("Project created successfully", "success");
        await createNotification({
          title: "Project created",
          message: `${formData.project_title} was created.`,
          type: "project",
          targetType: "project",
        });
      }

      resetForm();
      setIsModalOpen(false);
      fetchProjects();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      console.error("Error saving project:", errorMessage);
      showToast(`Error saving project: ${errorMessage}`, "error");
    }
  };

  // Handle edit
  const handleEdit = (project: Project) => {
    setFormData({
      project_title: project.project_title,
      project_summary: project.project_summary,
      project_leader: project.project_leader,
      project_staff: project.project_staff,
      project_status: project.project_status,
      funding_agency_name: project.funding_agency_name,
      agency_status: project.agency_status,
      funding_amount: project.funding_amount,
      terminal_report_status: project.terminal_report_status,
      publication: project.publication,
      ip_status: project.ip_status,
      ip_category: project.ip_category,
    });
    setEditingId(project.id);
    setIsModalOpen(true);
  };

  // Handle delete
  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this project?")) return;

    try {
      const { error } = await supabase.from("projects").delete().eq("id", id);

      if (error) throw error;
      showToast("Project deleted successfully", "success");
      fetchProjects();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      console.error("Error deleting project:", errorMessage);
      showToast(`Error deleting project: ${errorMessage}`, "error");
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      project_title: "",
      project_summary: "",
      project_leader: "",
      project_staff: [{ name: "", role: "" }],
      project_status: "submitted",
      funding_agency_name: "",
      agency_status: "internally",
      funding_amount: 0,
      terminal_report_status: "not submitted",
      publication: { is_published: false, doi: "" },
      ip_status: "submitted application",
      ip_category: "patent",
    });
    setEditingId(null);
  };

  // Filter projects
  const filteredProjects = projects.filter((project) => {
    const matchesSearch =
      project.project_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      project.project_leader.toLowerCase().includes(searchTerm.toLowerCase()) ||
      project.funding_agency_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = !filterStatus || project.project_status === filterStatus;
    const matchesAgency = !filterAgencyStatus || project.agency_status === filterAgencyStatus;

    return matchesSearch && matchesStatus && matchesAgency;
  });

  // Check and count duplicates by project title only
  useEffect(() => {
    const { duplicates } = findDuplicates(
      projects,
      ["project_title"]
    );
    setDuplicateCount(duplicates.length);
  }, [projects]);

  // Prepare export data with proper formatting
  const prepareExportData = (dataToExport: Project[]) => {
    return dataToExport.map((project) => ({
      "Project Title": project.project_title,
      "Leader": project.project_leader,
      "Status": titleCase(project.project_status),
      "Funding Agency": project.funding_agency_name,
      "Agency Type": titleCase(project.agency_status),
      "Funding Amount": `₱${project.funding_amount.toLocaleString()}`,
      "IP Status": titleCase(project.ip_status),
      "IP Category": titleCase(project.ip_category),
      "Terminal Report": titleCase(project.terminal_report_status),
      "Staff Count": project.project_staff.length,
      "Published": project.publication.is_published ? "Yes" : "No",
      "DOI": project.publication.doi || "N/A",
    }));
  };

  // Handle export
  const handleExport = (format: "excel" | "pdf") => {
    const dataToExport = filteredProjects.length > 0 ? filteredProjects : projects;
    const hasFilters = searchTerm || filterStatus || filterAgencyStatus;
    const exportCount = dataToExport.length;

    if (exportCount === 0) {
      showToast("No projects to export", "error");
      return;
    }

    const exportData = prepareExportData(dataToExport);
    const timestamp = new Date().toISOString().split("T")[0];
    const fileName = hasFilters
      ? `projects_filtered_${timestamp}`
      : `projects_all_${timestamp}`;

    try {
      if (format === "excel") {
        exportToExcel(exportData, {
          fileName,
          sheetName: "Projects",
        });
        showToast(
          `Exported ${exportCount} project${exportCount !== 1 ? "s" : ""} to Excel`,
          "success"
        );
      } else if (format === "pdf") {
        exportToPDF(exportData, {
          fileName: `Projects Export - ${timestamp}`,
        });
        showToast(
          `Exported ${exportCount} project${exportCount !== 1 ? "s" : ""} to PDF`,
          "success"
        );
      }
      setShowExportMenu(false);
    } catch (error) {
      console.error("Export error:", error);
      showToast("Error exporting projects", "error");
    }
  };

  // Pagination logic
  const itemsPerPage = 50;
  const totalPages = Math.ceil(filteredProjects.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedProjects = filteredProjects.slice(startIndex, endIndex);

  // Reset page when filters change
  const resetPage = () => setCurrentPage(1);

  return (
    <>
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl">
          <PageHeader
            title="Project Management"
            description="Track and manage all funded and internally supported projects"
            actions={
              <>
                <div className="relative" ref={exportMenuRef}>
                  <button
                    type="button"
                    onClick={() => setShowExportMenu(!showExportMenu)}
                    aria-expanded={showExportMenu}
                    aria-haspopup="menu"
                    className={ui.btnSecondary}
                  >
                    <Download aria-hidden="true" className="h-4 w-4" />
                    Export
                  </button>
                  {showExportMenu && (
                    <div role="menu" className="absolute right-0 z-20 mt-2 w-48 overflow-hidden rounded-3xl glass py-1">
                      <button type="button" role="menuitem" onClick={() => handleExport("excel")} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-ink hover:bg-white/70">
                        <FileSpreadsheet aria-hidden="true" className="h-4 w-4 text-ink-muted" />
                        Export as Excel
                      </button>
                      <button type="button" role="menuitem" onClick={() => handleExport("pdf")} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-ink hover:bg-white/70">
                        <FileText aria-hidden="true" className="h-4 w-4 text-ink-muted" />
                        Export as PDF
                      </button>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setIsModalOpen(true);
                  }}
                  className={ui.btnPrimary}
                >
                  <Plus aria-hidden="true" className="h-4 w-4" />
                  New Project
                </button>
              </>
            }
          />

          {/* Controls */}
          <div className="mb-6 grid grid-cols-1 gap-3 rounded-[1.75rem] glass p-4 md:grid-cols-[2fr_1fr_1fr]">
            <div className="relative">
              <label htmlFor="project-search" className="sr-only">Search projects</label>
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                id="project-search"
                type="search"
                placeholder="Search by title, leader, agency..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  resetPage();
                }}
                className={`${ui.input} pl-9`}
              />
            </div>

            <label htmlFor="project-status-filter" className="sr-only">Filter by project status</label>
            <select
              id="project-status-filter"
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                resetPage();
              }}
              className={ui.input}
            >
              <option value="">All Status</option>
              {projectStatuses.map((status) => (
                <option key={status} value={status}>
                  {titleCase(status)}
                </option>
              ))}
            </select>

            <label htmlFor="project-agency-filter" className="sr-only">Filter by agency</label>
            <select
              id="project-agency-filter"
              value={filterAgencyStatus}
              onChange={(e) => {
                setFilterAgencyStatus(e.target.value);
                resetPage();
              }}
              className={ui.input}
            >
              <option value="">All Agencies</option>
              {agencyStatuses.map((status) => (
                <option key={status} value={status}>
                  {titleCase(status)}
                </option>
              ))}
            </select>
          </div>

          {/* Data Quality Info */}
          {duplicateCount > 0 && (
            <div role="status" className="mb-4 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
              <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0 text-amber-700" />
              <p className="text-sm font-medium text-amber-900">
                Data Quality: {duplicateCount} potential duplicate project{duplicateCount !== 1 ? "s" : ""} detected.
              </p>
            </div>
          )}

          {/* View Toggle */}
          <div role="group" aria-label="View" className="mb-4 inline-flex gap-1 rounded-2xl glass p-1">
            <button
              type="button"
              aria-pressed={viewType === "list"}
              onClick={() => setViewType("list")}
              className={`h-8 rounded-md px-3 text-sm font-medium ${
                viewType === "list"
                  ? "bg-brand-950 text-white shadow-sm"
                  : "border border-ink/10 bg-white text-ink hover:border-brand-700"
              }`}
            >
              List View
            </button>
            <button
              type="button"
              aria-pressed={viewType === "grid"}
              onClick={() => setViewType("grid")}
              className={`h-8 rounded-md px-3 text-sm font-medium ${
                viewType === "grid"
                  ? "bg-brand-950 text-white shadow-sm"
                  : "border border-ink/10 bg-white text-ink hover:border-brand-700"
              }`}
            >
              Grid View
            </button>
          </div>

          {/* Projects */}
          {loading ? (
            <div className="overflow-hidden rounded-[1.75rem] glass">
              <TableSkeleton />
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="rounded-[1.75rem] glass">
              <EmptyTable>No projects found</EmptyTable>
            </div>
          ) : viewType === "list" ? (
            <div>
              <div className="overflow-x-auto rounded-[1.75rem] glass">
                <table className="w-full border-collapse text-sm">
                  <thead className="bg-paper">
                    <tr>
                      <th className="border-b border-ink/10 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted">Title</th>
                      <th className="border-b border-ink/10 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted">Leader</th>
                      <th className="border-b border-ink/10 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted">Status</th>
                      <th className="border-b border-ink/10 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted">Agency</th>
                      <th className="border-b border-ink/10 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted">Amount</th>
                      <th className="border-b border-ink/10 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted">IP Status</th>
                      <th className="border-b border-ink/10 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-ink-muted">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedProjects.map((project) => (
                      <tr key={project.id} className="cursor-pointer transition-colors hover:bg-brand-50/40" onClick={() => setViewingProject(project)}>
                        <td className="border-b border-ink/10 px-4 py-3 text-ink font-medium">{project.project_title}</td>
                        <td className="border-b border-ink/10 px-4 py-3 text-ink">{project.project_leader}</td>
                        <td className="border-b border-ink/10 px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              project.project_status === "completed"
                                ? "bg-brand-100 text-brand-900"
                                : project.project_status === "submitted"
                                ? "bg-sky-100 text-sky-900"
                                : project.project_status === "proposal in writing"
                                ? "bg-yellow-100 text-yellow-800"
                                : project.project_status === "deferred"
                                ? "bg-orange-100 text-orange-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {titleCase(project.project_status)}
                          </span>
                        </td>
                        <td className="border-b border-ink/10 px-4 py-3 text-ink">{project.funding_agency_name}</td>
                        <td className="border-b border-ink/10 px-4 py-3 text-ink">₱{project.funding_amount.toLocaleString()}</td>
                        <td className="border-b border-ink/10 px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              project.ip_status === "granted"
                                ? "bg-brand-100 text-brand-900"
                                : project.ip_status === "on review"
                                ? "bg-yellow-100 text-yellow-800"
                                : "bg-ink/10 text-ink-muted"
                            }`}
                          >
                            {titleCase(project.ip_status)}
                          </span>
                        </td>
                        <td className="border-b border-ink/10 px-4 py-3">
                          <div className="flex gap-2 justify-center" onClick={(e) => e.stopPropagation()}>
                            <button
                              aria-label="Edit project"
                              title="Edit project"
                              onClick={() => handleEdit(project)}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:bg-white/70 hover:text-brand-800"
                            >
                              <Edit2 aria-hidden="true" className="h-4 w-4" />
                            </button>
                            <button
                              aria-label="Delete project"
                              title="Delete project"
                              onClick={() => handleDelete(project.id)}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-red-700 hover:bg-red-50"
                            >
                              <Trash2 aria-hidden="true" className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {totalPages > 1 && (
                <div className="mt-6 flex items-center justify-between">
                  <div className="text-sm text-ink-muted">
                    Showing {startIndex + 1} to {Math.min(endIndex, filteredProjects.length)} of {filteredProjects.length} projects
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                      className="px-4 py-2 border border-ink/10 rounded-lg text-ink font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/70"
                    >
                      Previous
                    </button>
                    <div className="flex items-center gap-2">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                        <button
                          key={page}
                          onClick={() => setCurrentPage(page)}
                          className={`px-3 py-2 rounded-lg font-medium ${
                            currentPage === page
                              ? "bg-brand-950 text-white shadow-sm"
                              : "border border-ink/10 text-ink hover:bg-white/70"
                          }`}
                        >
                          {page}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage === totalPages}
                      className="px-4 py-2 border border-ink/10 rounded-lg text-ink font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/70"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginatedProjects.map((project) => (
                  <div
                    key={project.id}
                    className="cursor-pointer rounded-[1.75rem] glass p-5 transition-shadow hover:border-brand-700/40 hover:shadow-md"
                    onClick={() => setViewingProject(project)}
                  >
                    <div className="mb-4">
                      <h3 className="font-bold text-lg text-ink mb-2">{project.project_title}</h3>
                      <p className="text-sm text-ink mb-3 font-medium">{project.project_summary}</p>
                      <div className="flex gap-2 mb-3 flex-wrap">
                        <span className={`text-xs px-2 py-1 rounded font-medium ${
                          project.project_status === "completed"
                            ? "bg-brand-100 text-brand-900"
                            : project.project_status === "submitted"
                            ? "bg-sky-100 text-sky-900"
                            : project.project_status === "proposal in writing"
                            ? "bg-yellow-100 text-yellow-800"
                            : project.project_status === "deferred"
                            ? "bg-orange-100 text-orange-800"
                            : "bg-red-100 text-red-800"
                        }`}>
                          {titleCase(project.project_status)}
                        </span>
                        <span className={`text-xs px-2 py-1 rounded font-medium ${
                          project.agency_status === "internally"
                            ? "bg-purple-100 text-purple-800"
                            : "bg-indigo-100 text-indigo-800"
                        }`}>
                          {project.agency_status === "internally" ? "Internal" : "External"}
                        </span>
                      </div>
                    </div>

                    <div className="text-xs text-ink mb-4 font-medium space-y-1">
                      <p><span className="text-ink">Leader:</span> {project.project_leader}</p>
                      <p><span className="text-ink">Agency:</span> {project.funding_agency_name}</p>
                      <p><span className="text-ink">Funding:</span> ₱{project.funding_amount.toLocaleString()}</p>
                      <p><span className="text-ink">IP Category:</span> {titleCase(project.ip_category)}</p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(project)}
                        className="flex-1 text-brand-700 hover:text-brand-900 font-bold py-1 hover:bg-white/70 rounded transition"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(project.id)}
                        className="flex-1 text-red-600 hover:text-red-800 font-bold py-1 hover:bg-red-50 rounded transition"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              {totalPages > 1 && (
                <div className="mt-6 flex items-center justify-between">
                  <div className="text-sm text-ink-muted">
                    Showing {startIndex + 1} to {Math.min(endIndex, filteredProjects.length)} of {filteredProjects.length} projects
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                      className="px-4 py-2 border border-ink/10 rounded-lg text-ink font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/70"
                    >
                      Previous
                    </button>
                    <div className="flex items-center gap-2">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                        <button
                          key={page}
                          onClick={() => setCurrentPage(page)}
                          className={`px-3 py-2 rounded-lg font-medium ${
                            currentPage === page
                              ? "bg-brand-950 text-white shadow-sm"
                              : "border border-ink/10 text-ink hover:bg-white/70"
                          }`}
                        >
                          {page}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage === totalPages}
                      className="px-4 py-2 border border-ink/10 rounded-lg text-ink font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/70"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Modal */}
      <Dialog
        open={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          resetForm();
        }}
        title={editingId ? "Edit Project" : "New Project"}
        description="Fields marked with * are required"
        size="xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setIsModalOpen(false);
                resetForm();
              }}
              className={ui.btnSecondary}
            >
              Cancel
            </button>
            <button type="button" onClick={handleSave} className={ui.btnPrimary}>
              {editingId ? "Update Project" : "Create Project"}
            </button>
          </>
        }
      >
            <div className="space-y-6">
              {/* Row 1: Title and Summary */}
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label htmlFor="prj-project-title" className="block text-sm font-semibold text-ink mb-2">Project Title *</label>
                  <input id="prj-project-title"
                    type="text"
                    value={formData.project_title}
                    onChange={(e) => setFormData({ ...formData, project_title: e.target.value })}
                    className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium placeholder:text-ink-muted/70"
                    placeholder="Enter project title"
                  />
                </div>
                <div>
                  <label htmlFor="prj-project-summary" className="block text-sm font-semibold text-ink mb-2">Project Summary</label>
                  <textarea id="prj-project-summary"
                    value={formData.project_summary}
                    onChange={(e) => setFormData({ ...formData, project_summary: e.target.value })}
                    className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium placeholder:text-ink-muted/70"
                    placeholder="Brief summary of the project"
                    rows={3}
                  />
                </div>
              </div>

              {/* Row 2: Leader and Project Status */}
              <div className="grid grid-cols-2 gap-4">
                <div className="relative">
                  <label htmlFor="prj-project-leader" className="block text-sm font-semibold text-ink mb-2">Project Leader *</label>
                  <input id="prj-project-leader"
                    type="text"
                    value={formData.project_leader}
                    onChange={(e) => {
                      const value = e.target.value;
                      setFormData({ ...formData, project_leader: value });
                      setLeaderMatches(getNameMatches(value));
                    }}
                    onFocus={(e) => setLeaderMatches(getNameMatches(e.target.value))}
                    onBlur={() => setTimeout(() => setLeaderMatches([]), 150)}
                    className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium placeholder:text-ink-muted/70"
                    placeholder="Name of project leader"
                  />
                  {leaderMatches.length > 0 && (
                    <div className="absolute z-10 mt-1 w-full max-h-44 overflow-y-auto rounded-2xl glass">
                      {leaderMatches.map((name) => (
                        <button
                          type="button"
                          key={name}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setFormData({ ...formData, project_leader: name });
                            setLeaderMatches([]);
                          }}
                          className="w-full text-left px-3 py-2 text-sm text-ink hover:bg-white/70"
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <label htmlFor="prj-project-status" className="block text-sm font-semibold text-ink mb-2">Project Status *</label>
                  <select id="prj-project-status"
                    value={formData.project_status}
                    onChange={(e) => setFormData({ ...formData, project_status: e.target.value as any })}
                    className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium"
                  >
                    {projectStatuses.map((status) => (
                      <option key={status} value={status}>
                        {titleCase(status)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 3: Project Staff */}
              <div>
                <label htmlFor="prj-project-staff-add-remove-as-needed-class" className="block text-sm font-semibold text-ink mb-2">Project Staff (Add/Remove as needed)</label>
                <div className="space-y-3">
                  {formData.project_staff.map((staff, index) => (
                    <div key={index} className="flex gap-2 items-end">
                      <div className="flex-1 relative">
                        <input
                          type="text"
                          value={staff.name}
                          onChange={(e) => {
                            const value = e.target.value;
                            const newStaff = [...formData.project_staff];
                            newStaff[index].name = value;
                            setFormData({ ...formData, project_staff: newStaff });
                            setStaffMatches((prev) => ({ ...prev, [index]: getNameMatches(value) }));
                          }}
                          onFocus={(e) =>
                            setStaffMatches((prev) => ({
                              ...prev,
                              [index]: getNameMatches(e.target.value),
                            }))
                          }
                          onBlur={() =>
                            setTimeout(() =>
                              setStaffMatches((prev) => ({
                                ...prev,
                                [index]: [],
                              })),
                              150
                            )
                          }
                          className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium placeholder:text-ink-muted/70"
                          placeholder="Staff name"
                        />
                        {staffMatches[index]?.length ? (
                          <div className="absolute z-10 mt-1 w-full max-h-44 overflow-y-auto rounded-2xl glass">
                            {staffMatches[index].map((name) => (
                              <button
                                type="button"
                                key={`${index}-${name}`}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => {
                                  const newStaff = [...formData.project_staff];
                                  newStaff[index].name = name;
                                  setFormData({ ...formData, project_staff: newStaff });
                                  setStaffMatches((prev) => ({ ...prev, [index]: [] }));
                                }}
                                className="w-full text-left px-3 py-2 text-sm text-ink hover:bg-white/70"
                              >
                                {name}
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                      <div className="flex-1">
                        <input
                          type="text"
                          value={staff.role || ""}
                          onChange={(e) => {
                            const newStaff = [...formData.project_staff];
                            newStaff[index].role = e.target.value;
                            setFormData({ ...formData, project_staff: newStaff });
                          }}
                          className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium placeholder:text-ink-muted/70"
                          placeholder="Role (optional)"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const newStaff = formData.project_staff.filter((_, i) => i !== index);
                          setFormData({ ...formData, project_staff: newStaff });
                        }}
                        aria-label="Remove staff member"
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink/10 text-red-700 hover:bg-red-50"
                      >
                        <X aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => {
                    const newStaff = [...formData.project_staff, { name: "", role: "" }];
                    setFormData({ ...formData, project_staff: newStaff });
                  }}
                  className="mt-2 px-4 py-2 bg-brand-950 hover:bg-brand-900 text-white rounded-full font-medium text-sm"
                >
                  + Add Staff
                </button>
              </div>

              {/* Row 4: Funding Information */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">Funding Agency Name *</label>
                  <input id="prj-project-staff-add-remove-as-needed-class"
                    type="text"
                    value={formData.funding_agency_name}
                    onChange={(e) => setFormData({ ...formData, funding_agency_name: e.target.value })}
                    className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium placeholder:text-ink-muted/70"
                    placeholder="Name of funding agency"
                  />
                </div>
                <div>
                  <label htmlFor="prj-agency-status" className="block text-sm font-semibold text-ink mb-2">Agency Status *</label>
                  <select id="prj-agency-status"
                    value={formData.agency_status}
                    onChange={(e) => setFormData({ ...formData, agency_status: e.target.value as any })}
                    className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium"
                  >
                    {agencyStatuses.map((status) => (
                      <option key={status} value={status}>
                        {titleCase(status)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 5: Funding Amount */}
              <div>
                <label htmlFor="prj-funding-amount" className="block text-sm font-semibold text-ink mb-2">Funding Amount (₱)</label>
                <input id="prj-funding-amount"
                  type="number"
                  value={formData.funding_amount}
                  onChange={(e) => setFormData({ ...formData, funding_amount: parseFloat(e.target.value) || 0 })}
                  className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium placeholder:text-ink-muted/70"
                  placeholder="Enter funding amount"
                />
              </div>

              {/* Row 6: Terminal Report */}
              <div>
                <label htmlFor="prj-terminal-report-status" className="block text-sm font-semibold text-ink mb-2">Terminal Report Status</label>
                <select id="prj-terminal-report-status"
                  value={formData.terminal_report_status}
                  onChange={(e) => setFormData({ ...formData, terminal_report_status: e.target.value as any })}
                  className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium"
                >
                    {terminalReportStatuses.map((status) => (
                    <option key={status} value={status}>
                      {titleCase(status)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Row 7: Publication */}
              <div>
                <label htmlFor="prj-publication-status-setformdata-classname" className="block text-sm font-semibold text-ink mb-2">Publication Status</label>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={formData.publication.is_published}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          publication: { ...formData.publication, is_published: e.target.checked },
                        })
                      }
                      className="h-4 w-4"
                    />
                    <span className="text-ink font-medium">Published</span>
                  </label>
                  {formData.publication.is_published && (
                    <input
                      type="text"
                      value={formData.publication.doi || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          publication: { ...formData.publication, doi: e.target.value },
                        })
                      }
                      className="flex-1 px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium placeholder:text-ink-muted/70"
                      placeholder="DOI"
                    />
                  )}
                </div>
              </div>

              {/* Row 8: IP Information */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">IP Status</label>
                  <select id="prj-publication-status-setformdata-classname"
                    value={formData.ip_status}
                    onChange={(e) => setFormData({ ...formData, ip_status: e.target.value as any })}
                    className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium"
                  >
                    {ipStatuses.map((status) => (
                      <option key={status} value={status}>
                        {titleCase(status)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="prj-ip-category" className="block text-sm font-semibold text-ink mb-2">IP Category</label>
                  <select id="prj-ip-category"
                    value={formData.ip_category}
                    onChange={(e) => setFormData({ ...formData, ip_category: e.target.value as any })}
                    className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium"
                  >
                    {ipCategories.map((category) => (
                      <option key={category} value={category}>
                        {titleCase(category)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

            </div>
      </Dialog>

      {/* Project Detail View Modal */}
      <Dialog
        open={!!viewingProject}
        onClose={() => setViewingProject(null)}
        title="Project Details"
        description="View complete project information"
        size="xl"
        footer={
          <button type="button" onClick={() => setViewingProject(null)} className={ui.btnSecondary}>
            Close
          </button>
        }
      >
        {viewingProject && (
            <div className="space-y-6">
              {/* Basic Info */}
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">Project Title</label>
                  <div className="px-4 py-3 rounded-lg border border-ink/10 bg-white/55 text-ink font-medium">{viewingProject.project_title}</div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">Summary</label>
                  <div className="px-4 py-3 rounded-lg border border-ink/10 bg-white/55 text-ink font-medium whitespace-pre-wrap">{viewingProject.project_summary}</div>
                </div>
              </div>

              {/* Leader and Status */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">Project Leader</label>
                  <div className="px-4 py-3 rounded-lg border border-ink/10 bg-white/55 text-ink font-medium">{viewingProject.project_leader}</div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">Project Status</label>
                  <div className="px-4 py-3 bg-white/55 rounded-lg">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      viewingProject.project_status === "completed"
                        ? "bg-brand-100 text-brand-900"
                        : viewingProject.project_status === "submitted"
                        ? "bg-sky-100 text-sky-900"
                        : viewingProject.project_status === "proposal in writing"
                        ? "bg-yellow-100 text-yellow-800"
                        : viewingProject.project_status === "deferred"
                        ? "bg-orange-100 text-orange-800"
                        : "bg-red-100 text-red-800"
                      }`}> 
                      {titleCase(viewingProject.project_status)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Project Staff */}
              <div>
                <label className="block text-sm font-semibold text-ink mb-2">Project Staff</label>
                <div className="px-4 py-3 bg-white/55 rounded-lg">
                  {viewingProject.project_staff.length > 0 ? (
                    <ul className="space-y-1">
                      {viewingProject.project_staff.map((staff, index) => (
                        <li key={index} className="text-ink font-medium">
                          • {staff.name} {staff.role && `(${staff.role})`}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="text-ink font-medium">No staff assigned</span>
                  )}
                </div>
              </div>

              {/* Funding Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">Funding Agency</label>
                  <div className="px-4 py-3 rounded-lg border border-ink/10 bg-white/55 text-ink font-medium">{viewingProject.funding_agency_name}</div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">Agency Status</label>
                  <div className="px-4 py-3 bg-white/55 rounded-lg">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      viewingProject.agency_status === "internally"
                        ? "bg-purple-100 text-purple-800"
                        : "bg-indigo-100 text-indigo-800"
                    }`}>
                      {viewingProject.agency_status === "internally" ? "Internal" : "External"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Funding Amount */}
              <div>
                <label className="block text-sm font-semibold text-ink mb-2">Funding Amount</label>
                <div className="px-4 py-3 rounded-lg border border-ink/10 bg-white/55 text-ink font-medium">₱{viewingProject.funding_amount.toLocaleString()}</div>
              </div>

              {/* Terminal Report */}
              <div>
                <label className="block text-sm font-semibold text-ink mb-2">Terminal Report Status</label>
                <div className="px-4 py-3 rounded-lg border border-ink/10 bg-white/55 text-ink font-medium">{titleCase(viewingProject.terminal_report_status)}</div>
              </div>

              {/* Publication */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">Published</label>
                  <div className="px-4 py-3 bg-white/55 rounded-lg">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      viewingProject.publication.is_published
                        ? "bg-brand-100 text-brand-900"
                        : "bg-ink/10 text-ink-muted"
                    }`}>
                      {viewingProject.publication.is_published ? "Yes" : "No"}
                    </span>
                  </div>
                </div>
                {viewingProject.publication.is_published && viewingProject.publication.doi && (
                  <div>
                    <label className="block text-sm font-semibold text-ink mb-2">DOI</label>
                    <div className="px-4 py-3 rounded-lg border border-ink/10 bg-white/55 text-ink font-medium">{viewingProject.publication.doi}</div>
                  </div>
                )}
              </div>

              {/* IP Information */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">IP Status</label>
                  <div className="px-4 py-3 bg-white/55 rounded-lg">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      viewingProject.ip_status === "granted"
                        ? "bg-brand-100 text-brand-900"
                        : viewingProject.ip_status === "on review"
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-ink/10 text-ink-muted"
                    }`}>
                      {titleCase(viewingProject.ip_status)}
                    </span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">IP Category</label>
                  <div className="px-4 py-3 rounded-lg border border-ink/10 bg-white/55 text-ink font-medium">{titleCase(viewingProject.ip_category)}</div>
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">Created Date</label>
                  <div className="px-4 py-3 rounded-lg border border-ink/10 bg-white/55 text-ink font-medium">{new Date(viewingProject.created_at).toLocaleDateString()}</div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">Last Updated</label>
                  <div className="px-4 py-3 rounded-lg border border-ink/10 bg-white/55 text-ink font-medium">{new Date(viewingProject.updated_at).toLocaleDateString()}</div>
                </div>
              </div>

                {/* Milestones Panel */}
                <div className="pt-5 border-t border-ink/10">
                  <div className="flex items-center gap-2 mb-4">
                    <Flag className="w-4 h-4 text-brand-700" />
                    <h3 className="text-base font-semibold text-ink">Milestones</h3>
                    {milestonesLoading && (
                      <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        Loading...
                      </span>
                    )}
                  </div>

                  <div className="space-y-2 mb-4">
                    {milestones.length === 0 && !milestonesLoading && (
                      <div className="p-3 rounded-lg border border-dashed border-ink/10 bg-white/55 text-center">
                        <p className="text-xs text-ink-muted italic">No milestones yet. Add one below to start tracking progress.</p>
                      </div>
                    )}
                    {milestones.map(m => (
                      <div key={m.id} className="flex items-center gap-2.5 p-2.5 bg-white/55 rounded-lg">
                        <button
                          onClick={() => handleToggleMilestone(m)}
                          className="shrink-0 disabled:opacity-50"
                          disabled={milestoneTogglingId === m.id}
                        >
                          {milestoneTogglingId === m.id ? (
                            <Loader2 className="w-4 h-4 text-ink-muted animate-spin" />
                          ) : m.status === "completed" ? (
                            <CheckSquare className="w-4 h-4 text-brand-700" />
                          ) : (
                            <Square className="w-4 h-4 text-ink-muted" />
                          )}
                        </button>
                        <span className={`flex-1 text-sm ${m.status === "completed" ? "line-through text-ink-muted" : "text-ink"}`}>
                          {m.title}
                        </span>
                        {m.due_date && (
                          <span className="text-xs text-ink-muted">{new Date(m.due_date).toLocaleDateString()}</span>
                        )}
                        <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                          m.status === "completed" ? "bg-brand-100 text-brand-900" :
                          m.status === "in_progress" ? "bg-sky-100 text-sky-900" :
                          "bg-white/55 text-ink-muted"
                        }`}>{m.status}</span>
                      </div>
                    ))}
                  </div>

                  {/* Add milestone form */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newMilestoneTitle}
                      onChange={e => setNewMilestoneTitle(e.target.value)}
                      placeholder="Milestone title..."
                      className="flex-1 h-10 px-3 text-sm border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                      onKeyDown={e => e.key === "Enter" && !milestoneSaving && handleAddMilestone()}
                    />
                    <input
                      type="date"
                      value={newMilestoneDue}
                      onChange={e => setNewMilestoneDue(e.target.value)}
                      className="h-10 px-2.5 text-sm border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                    />
                    <button
                      onClick={handleAddMilestone}
                      disabled={!newMilestoneTitle.trim() || milestoneSaving}
                      className="h-10 min-w-10 px-3 bg-brand-950 text-white text-sm rounded-full hover:bg-brand-900 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {milestoneSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

            </div>
        )}
      </Dialog>

      <ToastContainer toasts={toasts} onClose={removeToast} />
    </>
  );
}
