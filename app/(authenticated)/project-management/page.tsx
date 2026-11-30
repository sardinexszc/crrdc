/**
 * PROJECT MANAGEMENT PAGE
 * 
 * ⚠️  IMPORTANT: This page requires Row Level Security (RLS) to be configured on the Supabase `projects` table.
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

import { useCallback, useEffect, useState } from "react";
import { Edit2, Trash2, Plus, Search, X, Download, CheckSquare, Square, Flag, Loader2 } from "lucide-react";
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
      <main className="flex-1 overflow-y-auto p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900">Project Management</h1>
            <p className="text-gray-600">Track and manage all funded and internally supported projects</p>
          </div>

          {/* Controls */}
          <div className="mb-6 grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-600" />
              <input
                type="text"
                placeholder="Search by title, leader, agency..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  resetPage();
                }}
                className="w-full pl-10 pr-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] focus:border-[#1e6508] text-gray-900 font-medium placeholder-gray-500"
              />
            </div>

            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                resetPage();
              }}
              className="px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] focus:border-[#1e6508] text-gray-900 font-medium"
            >
              <option value="">All Status</option>
              {projectStatuses.map((status) => (
                <option key={status} value={status}>
                  {titleCase(status)}
                </option>
              ))}
            </select>

            <select
              value={filterAgencyStatus}
              onChange={(e) => {
                setFilterAgencyStatus(e.target.value);
                resetPage();
              }}
              className="px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] focus:border-[#1e6508] text-gray-900 font-medium"
            >
              <option value="">All Agencies</option>
              {agencyStatuses.map((status) => (
                <option key={status} value={status}>
                  {titleCase(status)}
                </option>
              ))}
            </select>

            <div className="relative">
              <button
                onClick={() => setShowExportMenu(!showExportMenu)}
                className="w-full border-2 border-[#1e6508] text-[#1e6508] hover:bg-green-50 font-bold py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition"
              >
                <Download className="h-4 w-4" />
                Export
              </button>
              {showExportMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-300 rounded-lg shadow-lg z-10">
                  <button
                    onClick={() => handleExport("excel")}
                    className="w-full text-left px-4 py-2 hover:bg-gray-100 border-b border-gray-200 font-medium text-gray-900"
                  >
                    📊 Export as Excel
                  </button>
                  <button
                    onClick={() => handleExport("pdf")}
                    className="w-full text-left px-4 py-2 hover:bg-gray-100 font-medium text-gray-900"
                  >
                    📄 Export as PDF
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={() => {
                resetForm();
                setIsModalOpen(true);
              }}
              className="bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] hover:shadow-md text-white font-bold py-2 px-4 rounded-lg flex items-center justify-center gap-2"
            >
              <Plus className="h-4 w-4" />
              New Project
            </button>
          </div>

          {/* Data Quality Info */}
          {duplicateCount > 0 && (
            <div className="mb-4 p-3 bg-yellow-100 border border-yellow-400 rounded-lg">
              <p className="text-sm font-medium text-yellow-800">
                ⚠️ Data Quality: {duplicateCount} potential duplicate project{duplicateCount !== 1 ? "s" : ""} detected.
              </p>
            </div>
          )}

          {/* View Toggle */}
          <div className="mb-4 flex gap-2">
            <button
              onClick={() => setViewType("list")}
              className={`px-4 py-2 rounded-lg font-medium ${
                viewType === "list"
                  ? "bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] text-white"
                  : "bg-gray-200 text-gray-700"
              }`}
            >
              List View
            </button>
            <button
              onClick={() => setViewType("grid")}
              className={`px-4 py-2 rounded-lg font-medium ${
                viewType === "grid"
                  ? "bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] text-white"
                  : "bg-gray-200 text-gray-700"
              }`}
            >
              Grid View
            </button>
          </div>

          {/* Projects */}
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <p className="text-gray-500">Loading projects...</p>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="flex justify-center items-center h-64">
              <p className="text-gray-500">No projects found</p>
            </div>
          ) : viewType === "list" ? (
            <div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-gray-300">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="border border-gray-300 px-4 py-2 text-left font-bold text-gray-900">Title</th>
                      <th className="border border-gray-300 px-4 py-2 text-left font-bold text-gray-900">Leader</th>
                      <th className="border border-gray-300 px-4 py-2 text-left font-bold text-gray-900">Status</th>
                      <th className="border border-gray-300 px-4 py-2 text-left font-bold text-gray-900">Agency</th>
                      <th className="border border-gray-300 px-4 py-2 text-left font-bold text-gray-900">Amount</th>
                      <th className="border border-gray-300 px-4 py-2 text-left font-bold text-gray-900">IP Status</th>
                      <th className="border border-gray-300 px-4 py-2 font-bold text-gray-900">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedProjects.map((project) => (
                      <tr key={project.id} className="hover:bg-gray-100 cursor-pointer" onClick={() => setViewingProject(project)}>
                        <td className="border border-gray-300 px-4 py-2 text-gray-900 font-medium">{project.project_title}</td>
                        <td className="border border-gray-300 px-4 py-2 text-gray-800">{project.project_leader}</td>
                        <td className="border border-gray-300 px-4 py-2">
                          <span
                            className={`px-3 py-1 rounded-full text-sm font-medium ${
                              project.project_status === "completed"
                                ? "bg-green-100 text-green-800"
                                : project.project_status === "submitted"
                                ? "bg-blue-100 text-blue-800"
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
                        <td className="border border-gray-300 px-4 py-2 text-gray-800">{project.funding_agency_name}</td>
                        <td className="border border-gray-300 px-4 py-2 text-gray-800">₱{project.funding_amount.toLocaleString()}</td>
                        <td className="border border-gray-300 px-4 py-2">
                          <span
                            className={`px-3 py-1 rounded-full text-sm font-medium ${
                              project.ip_status === "granted"
                                ? "bg-green-100 text-green-800"
                                : project.ip_status === "on review"
                                ? "bg-yellow-100 text-yellow-800"
                                : "bg-gray-100 text-gray-800"
                            }`}
                          >
                            {titleCase(project.ip_status)}
                          </span>
                        </td>
                        <td className="border border-gray-300 px-4 py-2">
                          <div className="flex gap-2 justify-center" onClick={(e) => e.stopPropagation()}>
                            <button
                              aria-label="Edit project"
                              title="Edit project"
                              onClick={() => handleEdit(project)}
                              className="text-[#1e6508] hover:text-[#154a06] font-bold"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              aria-label="Delete project"
                              title="Delete project"
                              onClick={() => handleDelete(project.id)}
                              className="text-red-600 hover:text-red-800 font-bold"
                            >
                              <Trash2 className="h-4 w-4" />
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
                  <div className="text-sm text-gray-600">
                    Showing {startIndex + 1} to {Math.min(endIndex, filteredProjects.length)} of {filteredProjects.length} projects
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                      className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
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
                              ? "bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] text-white"
                              : "border border-gray-300 text-gray-700 hover:bg-gray-100"
                          }`}
                        >
                          {page}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage === totalPages}
                      className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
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
                    className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition border border-gray-200 cursor-pointer hover:bg-gray-50"
                    onClick={() => setViewingProject(project)}
                  >
                    <div className="mb-4">
                      <h3 className="font-bold text-lg text-gray-900 mb-2">{project.project_title}</h3>
                      <p className="text-sm text-gray-700 mb-3 font-medium">{project.project_summary}</p>
                      <div className="flex gap-2 mb-3 flex-wrap">
                        <span className={`text-xs px-2 py-1 rounded font-medium ${
                          project.project_status === "completed"
                            ? "bg-green-100 text-green-800"
                            : project.project_status === "submitted"
                            ? "bg-blue-100 text-blue-800"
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

                    <div className="text-xs text-gray-700 mb-4 font-medium space-y-1">
                      <p><span className="text-gray-900">Leader:</span> {project.project_leader}</p>
                      <p><span className="text-gray-900">Agency:</span> {project.funding_agency_name}</p>
                      <p><span className="text-gray-900">Funding:</span> ₱{project.funding_amount.toLocaleString()}</p>
                      <p><span className="text-gray-900">IP Category:</span> {titleCase(project.ip_category)}</p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(project)}
                        className="flex-1 text-[#1e6508] hover:text-[#154a06] font-bold py-1 hover:bg-green-50 rounded transition"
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
                  <div className="text-sm text-gray-600">
                    Showing {startIndex + 1} to {Math.min(endIndex, filteredProjects.length)} of {filteredProjects.length} projects
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                      disabled={currentPage === 1}
                      className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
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
                              ? "bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] text-white"
                              : "border border-gray-300 text-gray-700 hover:bg-gray-100"
                          }`}
                        >
                          {page}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                      disabled={currentPage === totalPages}
                      className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-4xl w-full max-h-[95vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-green-50 to-green-100 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  {editingId ? "Edit Project" : "New Project"}
                </h2>
                <p className="text-sm text-gray-600 mt-1">Fields marked with * are required</p>
              </div>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  resetForm();
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Row 1: Title and Summary */}
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Project Title *</label>
                  <input
                    type="text"
                    value={formData.project_title}
                    onChange={(e) => setFormData({ ...formData, project_title: e.target.value })}
                    className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] focus:border-[#1e6508] text-gray-900 font-medium placeholder-gray-400"
                    placeholder="Enter project title"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Project Summary</label>
                  <textarea
                    value={formData.project_summary}
                    onChange={(e) => setFormData({ ...formData, project_summary: e.target.value })}
                    className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] focus:border-[#1e6508] text-gray-900 font-medium placeholder-gray-400"
                    placeholder="Brief summary of the project"
                    rows={3}
                  />
                </div>
              </div>

              {/* Row 2: Leader and Project Status */}
              <div className="grid grid-cols-2 gap-4">
                <div className="relative">
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Project Leader *</label>
                  <input
                    type="text"
                    value={formData.project_leader}
                    onChange={(e) => {
                      const value = e.target.value;
                      setFormData({ ...formData, project_leader: value });
                      setLeaderMatches(getNameMatches(value));
                    }}
                    onFocus={(e) => setLeaderMatches(getNameMatches(e.target.value))}
                    onBlur={() => setTimeout(() => setLeaderMatches([]), 150)}
                    className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] focus:border-[#1e6508] text-gray-900 font-medium placeholder-gray-400"
                    placeholder="Name of project leader"
                  />
                  {leaderMatches.length > 0 && (
                    <div className="absolute z-10 mt-1 w-full max-h-44 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg">
                      {leaderMatches.map((name) => (
                        <button
                          type="button"
                          key={name}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setFormData({ ...formData, project_leader: name });
                            setLeaderMatches([]);
                          }}
                          className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Project Status *</label>
                  <select
                    value={formData.project_status}
                    onChange={(e) => setFormData({ ...formData, project_status: e.target.value as any })}
                    className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] focus:border-[#1e6508] text-gray-900 font-medium"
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
                <label className="block text-sm font-semibold text-gray-900 mb-2">Project Staff (Add/Remove as needed)</label>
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
                          className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] focus:border-[#1e6508] text-gray-900 font-medium placeholder-gray-400"
                          placeholder="Staff name"
                        />
                        {staffMatches[index]?.length ? (
                          <div className="absolute z-10 mt-1 w-full max-h-44 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg">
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
                                className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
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
                          className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] focus:border-[#1e6508] text-gray-900 font-medium placeholder-gray-400"
                          placeholder="Role (optional)"
                        />
                      </div>
                      <button
                        onClick={() => {
                          const newStaff = formData.project_staff.filter((_, i) => i !== index);
                          setFormData({ ...formData, project_staff: newStaff });
                        }}
                        className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => {
                    const newStaff = [...formData.project_staff, { name: "", role: "" }];
                    setFormData({ ...formData, project_staff: newStaff });
                  }}
                  className="mt-2 px-4 py-2 bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] hover:shadow-md text-white rounded-lg font-medium text-sm"
                >
                  + Add Staff
                </button>
              </div>

              {/* Row 4: Funding Information */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Funding Agency Name *</label>
                  <input
                    type="text"
                    value={formData.funding_agency_name}
                    onChange={(e) => setFormData({ ...formData, funding_agency_name: e.target.value })}
                    className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] focus:border-[#1e6508] text-gray-900 font-medium placeholder-gray-400"
                    placeholder="Name of funding agency"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Agency Status *</label>
                  <select
                    value={formData.agency_status}
                    onChange={(e) => setFormData({ ...formData, agency_status: e.target.value as any })}
                    className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] focus:border-[#1e6508] text-gray-900 font-medium"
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
                <label className="block text-sm font-semibold text-gray-900 mb-2">Funding Amount (₱)</label>
                <input
                  type="number"
                  value={formData.funding_amount}
                  onChange={(e) => setFormData({ ...formData, funding_amount: parseFloat(e.target.value) || 0 })}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] focus:border-[#1e6508] text-gray-900 font-medium placeholder-gray-400"
                  placeholder="Enter funding amount"
                />
              </div>

              {/* Row 6: Terminal Report */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">Terminal Report Status</label>
                <select
                  value={formData.terminal_report_status}
                  onChange={(e) => setFormData({ ...formData, terminal_report_status: e.target.value as any })}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] focus:border-[#1e6508] text-gray-900 font-medium"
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
                <label className="block text-sm font-semibold text-gray-900 mb-2">Publication Status</label>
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
                    <span className="text-gray-900 font-medium">Published</span>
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
                      className="flex-1 px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] focus:border-[#1e6508] text-gray-900 font-medium placeholder-gray-400"
                      placeholder="DOI"
                    />
                  )}
                </div>
              </div>

              {/* Row 8: IP Information */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">IP Status</label>
                  <select
                    value={formData.ip_status}
                    onChange={(e) => setFormData({ ...formData, ip_status: e.target.value as any })}
                    className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] focus:border-[#1e6508] text-gray-900 font-medium"
                  >
                    {ipStatuses.map((status) => (
                      <option key={status} value={status}>
                        {titleCase(status)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">IP Category</label>
                  <select
                    value={formData.ip_category}
                    onChange={(e) => setFormData({ ...formData, ip_category: e.target.value as any })}
                    className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] focus:border-[#1e6508] text-gray-900 font-medium"
                  >
                    {ipCategories.map((category) => (
                      <option key={category} value={category}>
                        {titleCase(category)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-6 border-t border-gray-200">
                <button
                  onClick={() => {
                    setIsModalOpen(false);
                    resetForm();
                  }}
                  className="flex-1 px-6 py-2 border-2 border-gray-300 text-gray-700 rounded-lg font-bold hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="flex-1 px-6 py-2 bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] hover:shadow-md text-white rounded-lg font-bold"
                >
                  {editingId ? "Update Project" : "Create Project"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Project Detail View Modal */}
      {viewingProject && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-3xl w-full max-h-[95vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-green-50 to-green-100 flex justify-between items-center sticky top-0">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Project Details</h2>
                <p className="text-sm text-gray-600 mt-1">View complete project information</p>
              </div>
              <button
                onClick={() => setViewingProject(null)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Basic Info */}
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Project Title</label>
                  <div className="px-4 py-3 bg-gray-100 rounded-lg text-gray-900 font-medium">{viewingProject.project_title}</div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Summary</label>
                  <div className="px-4 py-3 bg-gray-100 rounded-lg text-gray-900 font-medium whitespace-pre-wrap">{viewingProject.project_summary}</div>
                </div>
              </div>

              {/* Leader and Status */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Project Leader</label>
                  <div className="px-4 py-3 bg-gray-100 rounded-lg text-gray-900 font-medium">{viewingProject.project_leader}</div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Project Status</label>
                  <div className="px-4 py-3 bg-gray-100 rounded-lg">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      viewingProject.project_status === "completed"
                        ? "bg-green-100 text-green-800"
                        : viewingProject.project_status === "submitted"
                        ? "bg-blue-100 text-blue-800"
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
                <label className="block text-sm font-semibold text-gray-900 mb-2">Project Staff</label>
                <div className="px-4 py-3 bg-gray-100 rounded-lg">
                  {viewingProject.project_staff.length > 0 ? (
                    <ul className="space-y-1">
                      {viewingProject.project_staff.map((staff, index) => (
                        <li key={index} className="text-gray-900 font-medium">
                          • {staff.name} {staff.role && `(${staff.role})`}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span className="text-gray-900 font-medium">No staff assigned</span>
                  )}
                </div>
              </div>

              {/* Funding Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Funding Agency</label>
                  <div className="px-4 py-3 bg-gray-100 rounded-lg text-gray-900 font-medium">{viewingProject.funding_agency_name}</div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Agency Status</label>
                  <div className="px-4 py-3 bg-gray-100 rounded-lg">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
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
                <label className="block text-sm font-semibold text-gray-900 mb-2">Funding Amount</label>
                <div className="px-4 py-3 bg-gray-100 rounded-lg text-gray-900 font-medium">₱{viewingProject.funding_amount.toLocaleString()}</div>
              </div>

              {/* Terminal Report */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">Terminal Report Status</label>
                <div className="px-4 py-3 bg-gray-100 rounded-lg text-gray-900 font-medium">{titleCase(viewingProject.terminal_report_status)}</div>
              </div>

              {/* Publication */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Published</label>
                  <div className="px-4 py-3 bg-gray-100 rounded-lg">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      viewingProject.publication.is_published
                        ? "bg-green-100 text-green-800"
                        : "bg-gray-100 text-gray-800"
                    }`}>
                      {viewingProject.publication.is_published ? "Yes" : "No"}
                    </span>
                  </div>
                </div>
                {viewingProject.publication.is_published && viewingProject.publication.doi && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-2">DOI</label>
                    <div className="px-4 py-3 bg-gray-100 rounded-lg text-gray-900 font-medium">{viewingProject.publication.doi}</div>
                  </div>
                )}
              </div>

              {/* IP Information */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">IP Status</label>
                  <div className="px-4 py-3 bg-gray-100 rounded-lg">
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                      viewingProject.ip_status === "granted"
                        ? "bg-green-100 text-green-800"
                        : viewingProject.ip_status === "on review"
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-gray-100 text-gray-800"
                    }`}>
                      {titleCase(viewingProject.ip_status)}
                    </span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">IP Category</label>
                  <div className="px-4 py-3 bg-gray-100 rounded-lg text-gray-900 font-medium">{titleCase(viewingProject.ip_category)}</div>
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Created Date</label>
                  <div className="px-4 py-3 bg-gray-100 rounded-lg text-gray-900 font-medium">{new Date(viewingProject.created_at).toLocaleDateString()}</div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Last Updated</label>
                  <div className="px-4 py-3 bg-gray-100 rounded-lg text-gray-900 font-medium">{new Date(viewingProject.updated_at).toLocaleDateString()}</div>
                </div>
              </div>

                {/* Milestones Panel */}
                <div className="pt-5 border-t border-gray-200">
                  <div className="flex items-center gap-2 mb-4">
                    <Flag className="w-4 h-4 text-[#1e6508]" />
                    <h3 className="text-base font-semibold text-gray-900">Milestones</h3>
                    {milestonesLoading && (
                      <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        Loading...
                      </span>
                    )}
                  </div>

                  <div className="space-y-2 mb-4">
                    {milestones.length === 0 && !milestonesLoading && (
                      <div className="p-3 rounded-lg border border-dashed border-gray-300 bg-gray-50 text-center">
                        <p className="text-xs text-gray-500 italic">No milestones yet. Add one below to start tracking progress.</p>
                      </div>
                    )}
                    {milestones.map(m => (
                      <div key={m.id} className="flex items-center gap-2.5 p-2.5 bg-gray-50 rounded-lg">
                        <button
                          onClick={() => handleToggleMilestone(m)}
                          className="shrink-0 disabled:opacity-50"
                          disabled={milestoneTogglingId === m.id}
                        >
                          {milestoneTogglingId === m.id ? (
                            <Loader2 className="w-4 h-4 text-gray-400 animate-spin" />
                          ) : m.status === "completed" ? (
                            <CheckSquare className="w-4 h-4 text-green-600" />
                          ) : (
                            <Square className="w-4 h-4 text-gray-400" />
                          )}
                        </button>
                        <span className={`flex-1 text-sm ${m.status === "completed" ? "line-through text-gray-400" : "text-gray-800"}`}>
                          {m.title}
                        </span>
                        {m.due_date && (
                          <span className="text-xs text-gray-400">{new Date(m.due_date).toLocaleDateString()}</span>
                        )}
                        <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                          m.status === "completed" ? "bg-green-100 text-green-700" :
                          m.status === "in_progress" ? "bg-blue-100 text-blue-700" :
                          "bg-gray-100 text-gray-600"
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
                      className="flex-1 h-10 px-3 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508]"
                      onKeyDown={e => e.key === "Enter" && !milestoneSaving && handleAddMilestone()}
                    />
                    <input
                      type="date"
                      value={newMilestoneDue}
                      onChange={e => setNewMilestoneDue(e.target.value)}
                      className="h-10 px-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508]"
                    />
                    <button
                      onClick={handleAddMilestone}
                      disabled={!newMilestoneTitle.trim() || milestoneSaving}
                      className="h-10 min-w-10 px-3 bg-[#1e6508] text-white text-sm rounded-lg hover:bg-[#154a06] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {milestoneSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

              <div className="flex gap-3 pt-6 border-t border-gray-200">
                <button
                  onClick={() => setViewingProject(null)}
                  className="flex-1 px-6 py-2 border-2 border-gray-300 text-gray-700 rounded-lg font-bold hover:bg-gray-100"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ToastContainer toasts={toasts} onClose={removeToast} />
    </>
  );
}
