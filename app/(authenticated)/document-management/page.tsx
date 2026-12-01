/**
 * DOCUMENT MANAGEMENT PAGE
 * 
 *  IMPORTANT: This page requires Row Level Security (RLS) to be configured on the Supabase `documents` table.
 * 
 * Setup Instructions:
 * 1. Go to Supabase Dashboard → SQL Editor
 * 2. Run the SQL from: DOCUMENT_RLS_POLICIES.sql
 * 3. Or use the template in: RLS_TEMPLATE.md (Pattern: Admin Tables)
 * 
 * Required Policies for documents table:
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
import { Edit2, Trash2, Plus, Search, ExternalLink, Download, FileSpreadsheet, FileText, HardDrive, AlertTriangle } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { ui } from "@/components/ui/styles";
import PageHeader from "../components/common/page-header";
import { EmptyTable, TableSkeleton } from "../components/common/list-parts";
import { supabase } from "@/utils/supabase/client";

import { useToast } from "@/utils/hooks/use-toast";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { exportToExcel, exportToPDF, findDuplicates } from "@/utils/exportData";

interface Document {
  id: string;
  document_id: string; // unique document identifier (e.g., "DOC-001")
  document_name: string;
  document_label: string;
  document_category: string;
  document_date?: string | null;
  confidentiality_level?: "public" | "internal" | "confidential" | "restricted";
  status: "pending" | "approved" | "archived";
  file_link?: string;
  file_links?: string[];
  drive_files_meta?: Array<{
    id: string;
    name: string;
    mimeType: string;
    webViewLink?: string | null;
    webContentLink?: string | null;
    createdTime?: string | null;
  }>;
  submitted_by?: string;
  uploader_info: {
    admin_id: string;
    admin_name: string;
    admin_email: string;
  };
  notes?: string;
  created_at: string;
  updated_at: string;
  hash: string; // for duplicate detection
}

const DRIVE_CONNECT_ERRORS: Record<string, string> = {
  account: "Drive must be connected with the CRRDC Drive owner account.",
  denied: "Google Drive access was not granted.",
  state: "The Drive connection request expired. Please try again.",
  token: "Google did not return a usable Drive token. Please try again.",
  config: "Google Drive is not configured on the server.",
};

export default function DocumentManagementPage() {
  const titleCase = (s: string) =>
    s
      .split(" ")
      .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : w))
      .join(" ");
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewType, setViewType] = useState<"list" | "grid">("list");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterConfidentiality, setFilterConfidentiality] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortKey, setSortKey] = useState<"created_at" | "name" | "category" | "status" | "confidentiality" | "document_date">("created_at");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [viewingDocument, setViewingDocument] = useState<Document | null>(null);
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
  const [driveReady, setDriveReady] = useState(false);
  const [driveConnecting, setDriveConnecting] = useState(false);
  const [driveStatus, setDriveStatus] = useState<{ connected: boolean; email?: string; ownerEmail?: string; error?: string } | null>(null);
  const [migratingFiles, setMigratingFiles] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [uploadingAttachments, setUploadingAttachments] = useState(false);
  const [uploadedAttachments, setUploadedAttachments] = useState<Array<{ name: string; url: string; meta: any }>>([]);
  const { toasts, showToast, removeToast } = useToast();

  const [formData, setFormData] = useState({
    document_id: "",
    document_name: "",
    document_label: "",
    document_category: "",
    custom_category: "",
    document_date: "",
    confidentiality_level: "internal" as "public" | "internal" | "confidential" | "restricted",
    status: "pending" as "pending" | "approved" | "archived",
    file_link: "",
    submitted_by: "",
    notes: "",
  });

  const documentCategories = [
    "ISO Documents",
    "Employee Leave",
    "SPMS Documents",
    "Procurement",
    "Project Documents",
    "Legal Documents",
    "Financial Documents",
    "Custom",
  ];

  const leaveTypes = ["Vacation", "Sick", "Forced", "Wellness", "Maternity", "Paternity"];
  const documentLabelsByCategory: Record<string, string[]> = {
    "ISO Documents": ["Manual", "Procedure", "Work Instruction", "Form", "Record"],
    "Employee Leave": leaveTypes,
    "SPMS Documents": ["IPCR", "OPCR", "Performance Review", "Target Sheet", "Evaluation"],
    Procurement: ["Purchase Request", "Purchase Order", "Quotation", "Invoice", "Acceptance Report"],
    "Project Documents": ["Proposal", "Progress Report", "Terminal Report", "Work Plan", "Monitoring Sheet"],
    "Legal Documents": ["MOA", "Contract", "Memorandum", "Compliance Certificate", "Affidavit"],
    "Financial Documents": ["Budget Plan", "Disbursement", "Liquidation", "Financial Statement", "Audit Report"],
    Custom: ["General"],
  };

  const documentStatuses = ["pending", "approved", "archived"];
  const confidentialityLevels: Array<"public" | "internal" | "confidential" | "restricted"> = ["public", "internal", "confidential", "restricted"];
  const selectedLabelOptions = documentLabelsByCategory[formData.document_category] || ["Report", "Certificate", "Invoice", "Policy", "Other"];
  const filterCategoryOptions = Array.from(
    new Set([
      ...documents.map((doc) => doc.document_category).filter(Boolean),
      ...documentCategories.filter((cat) => cat !== "Custom"),
    ])
  );

  const fetchDocuments = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("documents")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setDocuments(data || []);
    } catch (error) {
      console.error("Error fetching documents:", error);
      showToast("Error fetching documents", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  // Fetch documents
  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  useEffect(() => {
    const loadUserEmail = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        setUserEmail(user?.email || null);
      } catch {
        setUserEmail(null);
      }
    };

    loadUserEmail();
  }, []);

  useEffect(() => {
    const loadDriveStatus = async () => {
      try {
        const response = await fetch("/api/drive/status");
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data?.error || "Unable to check Drive status.");
        }
        setDriveStatus({
          connected: Boolean(data.connected),
          email: data.email,
          ownerEmail: data.ownerEmail,
          error: data.error,
        });
        setDriveConnecting(false);
      } catch {
        setDriveStatus({ connected: false, error: "Unable to check Drive status right now." });
        setDriveConnecting(false);
      }
    };

    loadDriveStatus();
  }, []);

  useEffect(() => {
    const initDrive = async () => {
      if (!driveStatus?.connected) {
        setDriveReady(false);
        return;
      }

      try {
        const response = await fetch("/api/drive/init", { method: "POST" });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data?.error || "Drive initialization failed.");
        }
        setDriveReady(true);
      } catch (error: any) {
        setDriveReady(false);
        console.error("Drive init error:", error);
      }
    };

    initDrive();
  }, [driveStatus?.connected]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterCategory, filterStatus, filterConfidentiality, dateFrom, dateTo, sortKey, sortDirection, viewType]);

  const uploadDocumentAttachments = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (!driveStatus?.connected) {
      showToast("Google Drive is not connected. Connect Drive first.", "error");
      return;
    }
    if (!formData.document_date) {
      showToast("Document Date is required before uploading attachments.", "error");
      return;
    }
    if (!driveReady) {
      showToast("Google Drive is not connected/ready yet.", "error");
      return;
    }

    setUploadingAttachments(true);
    try {
      const results: Array<{ name: string; url: string; meta: any }> = [];
      const normalizedCategory =
        formData.document_category === "Custom"
          ? formData.custom_category.trim() || "Uncategorized"
          : formData.document_category || "Uncategorized";
      const uploadYear = String(new Date(formData.document_date).getFullYear());

      for (const file of Array.from(files)) {
        const body = new FormData();
        body.append("field", "document");
        body.append("documentYear", uploadYear);
        body.append("documentCategory", normalizedCategory);
        body.append("file", file);

        const response = await fetch("/api/drive/upload?field=document", {
          method: "POST",
          body,
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data?.error || `Upload failed for ${file.name}`);
        }

        const meta = data.meta;
        const url = meta?.webViewLink || meta?.webContentLink || "";
        results.push({ name: file.name, url, meta });
      }

      setUploadedAttachments((prev) => [...prev, ...results]);
      showToast(`Uploaded ${results.length} file${results.length > 1 ? "s" : ""} successfully.`, "success");
    } catch (error: any) {
      showToast(error?.message || "Attachment upload failed.", "error");
    } finally {
      setUploadingAttachments(false);
    }
  };

  // Generate hash for duplicate detection
  const generateHash = (data: any) => {
    const str = `${data.document_name}${data.document_label}${data.document_category}`;
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash).toString(16);
  };

  // Check for duplicate documents
  const checkDuplicate = async (data: any, excludeId?: string) => {
    const newHash = generateHash(data);
    const { data: existingDocs, error } = await supabase
      .from("documents")
      .select("id, document_name, hash")
      .eq("hash", newHash);

    if (!error && existingDocs && existingDocs.length > 0) {
      const docsList = existingDocs as Array<{ id: string; document_name?: string | null; hash?: string | null }>;
      const duplicates = docsList.filter(doc => doc.id !== excludeId);
      if (duplicates.length > 0) {
        return duplicates;
      }
    }
    return null;
  };

  const handleSave = async () => {
    try {
      const normalizedCategory =
        formData.document_category === "Custom"
          ? formData.custom_category.trim()
          : formData.document_category;

      if (!formData.document_id || !formData.document_name || !formData.document_label || !normalizedCategory) {
        showToast("Please fill in all required fields (including Document ID)", "error");
        return;
      }

      // Check for duplicates by document_id
      const duplicatePayload = {
        ...formData,
        document_category: normalizedCategory,
      };
      const duplicates = await checkDuplicate(duplicatePayload, editingId || undefined);
      if (duplicates) {
        showToast(
          `Warning: Similar document "${duplicates[0].document_name}" already exists. Click to view`,
          "warning"
        );
      }

      const hash = generateHash(duplicatePayload);
      const { data: authData } = await supabase.auth.getUser();
      
      if (!authData.user?.id) {
        showToast("User authentication error. Please log in again.", "error");
        return;
      }

      let userData = null;
      try {
        const { data: userResult } = await supabase
          .from("users")
          .select("full_name, email")
          .eq("id", authData.user.id)
          .single();
        
        userData = userResult;
      } catch {
        console.warn("User profile not found, will use auth email as fallback");
      }

      // Use profile data or fallback to auth data
      const adminName = userData?.full_name || authData.user?.email?.split("@")[0] || "Admin";
      const adminEmail = userData?.email || authData.user?.email || "unknown@example.com";

      const documentData = {
        document_id: formData.document_id,
        document_name: formData.document_name,
        document_label: formData.document_label,
        document_category: normalizedCategory,
        document_date: formData.document_date || null,
        confidentiality_level: formData.confidentiality_level,
        status: formData.status,
        file_link: uploadedAttachments[0]?.url || formData.file_link || null,
        file_links: uploadedAttachments.length > 0 ? uploadedAttachments.map((item) => item.url) : null,
        drive_files_meta: uploadedAttachments.length > 0 ? uploadedAttachments.map((item) => item.meta) : null,
        submitted_by: formData.submitted_by || null,
        uploader_info: {
          admin_id: authData.user.id,
          admin_name: adminName,
          admin_email: adminEmail,
        },
        notes: formData.notes || null,
        hash,
        updated_at: new Date().toISOString(),
      };

      if (editingId) {
        const { error } = await supabase
          .from("documents")
          .update(documentData)
          .eq("id", editingId);

        if (error) throw error;
        showToast("Document updated successfully", "success");
      } else {
        const { error } = await supabase.from("documents").insert([documentData]);

        if (error) throw error;
        showToast("Document created successfully", "success");
      }

      setIsModalOpen(false);
      resetForm();
      await fetchDocuments();
    } catch (error: any) {
      console.error("Error saving document:", error);
      const errorMessage = error?.message || error?.error_description || JSON.stringify(error) || "Unknown error occurred";
      showToast(`Error saving document: ${errorMessage}`, "error");
    }
  };

  const handleEdit = (doc: Document) => {
    const existingLinks = Array.isArray(doc.file_links)
      ? doc.file_links
      : doc.file_link
        ? [doc.file_link]
        : [];

    const existingMeta = Array.isArray(doc.drive_files_meta) ? doc.drive_files_meta : [];

    setFormData({
      document_id: doc.document_id,
      document_name: doc.document_name,
      document_label: doc.document_label,
      document_category: documentCategories.includes(doc.document_category) ? doc.document_category : "Custom",
      custom_category: documentCategories.includes(doc.document_category) ? "" : doc.document_category,
      document_date: doc.document_date || "",
      confidentiality_level: doc.confidentiality_level || "internal",
      status: doc.status,
      file_link: doc.file_link || "",
      submitted_by: doc.submitted_by || "",
      notes: doc.notes || "",
    });
    setUploadedAttachments(
      existingLinks.map((link, index) => ({
        name: existingMeta[index]?.name || `Attachment ${index + 1}`,
        url: link,
        meta: existingMeta[index] || null,
      }))
    );
    setEditingId(doc.id);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this document?")) {
      try {
        const { error } = await supabase.from("documents").delete().eq("id", id);

        if (error) throw error;
        showToast("Document deleted successfully", "success");
        await fetchDocuments();
      } catch (error) {
        console.error("Error deleting document:", error);
        showToast("Error deleting document", "error");
      }
    }
  };

  const resetForm = () => {
    setFormData({
      document_id: "",
      document_name: "",
      document_label: "",
      document_category: "",
      custom_category: "",
      document_date: "",
      confidentiality_level: "internal",
      status: "pending",
      file_link: "",
      submitted_by: "",
      notes: "",
    });
    setEditingId(null);
    setUploadedAttachments([]);
  };

  const getAttachmentLinks = (doc: Document) => {
    if (Array.isArray(doc.file_links) && doc.file_links.length > 0) {
      return doc.file_links;
    }
    return doc.file_link ? [doc.file_link] : [];
  };

  const removeAttachmentAt = (index: number) => {
    const next = uploadedAttachments.filter((_, i) => i !== index);
    setUploadedAttachments(next);

    if (next.length === 0) {
      setFormData((prev) => ({ ...prev, file_link: "" }));
    }
  };

  const clearAllAttachments = () => {
    setUploadedAttachments([]);
    setFormData((prev) => ({ ...prev, file_link: "" }));
  };

  const isAdminEmail = Boolean(userEmail && userEmail.toLowerCase().endsWith("@clsu.edu.ph"));
  const canConnectDrive = isAdminEmail && !driveConnecting;

  const handleConnectDrive = () => {
    if (!isAdminEmail) {
      showToast("Only @clsu.edu.ph accounts can connect Google Drive.", "error");
      return;
    }

    // Server-side flow: saves the Drive token without changing who is logged in.
    setDriveConnecting(true);
    window.location.assign("/api/drive/connect?returnTo=/document-management");
  };

  // Show the result of a Drive connection attempt, then clean up the URL.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const driveError = params.get("drive_error");
    const driveConnected = params.get("drive") === "connected";
    if (!driveError && !driveConnected) return;

    if (driveError) {
      showToast(DRIVE_CONNECT_ERRORS[driveError] || "Unable to connect Google Drive.", "error");
    } else {
      showToast("Google Drive connected.", "success");
    }
    window.history.replaceState(null, "", window.location.pathname);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleMigrateOldFiles = async () => {
    if (!driveStatus?.connected) {
      showToast("Google Drive is not connected. Connect Drive first.", "error");
      return;
    }

    setMigratingFiles(true);
    try {
      const response = await fetch("/api/drive/migrate-documents", { method: "POST" });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Document migration failed.");
      }

      const result = data?.result;
      showToast(
        `Migration complete: scanned ${result?.scanned || 0}, moved ${result?.moved || 0}, skipped ${result?.skipped || 0}.`,
        "success"
      );
    } catch (error: any) {
      showToast(error?.message || "Document migration failed.", "error");
    } finally {
      setMigratingFiles(false);
    }
  };

  // Filter documents
  const filteredDocuments = documents.filter((doc) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      doc.document_name.toLowerCase().includes(term) ||
      doc.document_label.toLowerCase().includes(term) ||
      doc.document_category.toLowerCase().includes(term) ||
      (doc.submitted_by || "").toLowerCase().includes(term);
    const matchesCategory = !filterCategory || doc.document_category === filterCategory;
    const matchesStatus = !filterStatus || doc.status === filterStatus;
    const matchesConfidentiality = !filterConfidentiality || (doc.confidentiality_level || "internal") === filterConfidentiality;

    const effectiveDate = doc.document_date || doc.created_at;
    const matchesDateFrom = !dateFrom || effectiveDate >= dateFrom;
    const matchesDateTo = !dateTo || effectiveDate <= dateTo;

    return matchesSearch && matchesCategory && matchesStatus && matchesConfidentiality && matchesDateFrom && matchesDateTo;
  });

  const sortedFilteredDocuments = [...filteredDocuments].sort((a, b) => {
    const direction = sortDirection === "asc" ? 1 : -1;
    let aValue: string | number = "";
    let bValue: string | number = "";

    switch (sortKey) {
      case "name":
        aValue = a.document_name.toLowerCase();
        bValue = b.document_name.toLowerCase();
        break;
      case "category":
        aValue = a.document_category.toLowerCase();
        bValue = b.document_category.toLowerCase();
        break;
      case "status":
        aValue = a.status.toLowerCase();
        bValue = b.status.toLowerCase();
        break;
      case "confidentiality":
        aValue = (a.confidentiality_level || "internal").toLowerCase();
        bValue = (b.confidentiality_level || "internal").toLowerCase();
        break;
      case "document_date":
        aValue = a.document_date || "";
        bValue = b.document_date || "";
        break;
      case "created_at":
      default:
        aValue = a.created_at || "";
        bValue = b.created_at || "";
    }

    if (aValue < bValue) return -1 * direction;
    if (aValue > bValue) return 1 * direction;
    return 0;
  });
  // Check and count duplicates by document_id
  useEffect(() => {
    const { duplicates } = findDuplicates(
      documents,
      ["document_id"]
    );
    setDuplicateCount(duplicates.length);
  }, [documents]);

  // Prepare export data with proper formatting
  const prepareExportData = (dataToExport: Document[]) => {
    return dataToExport.map((doc) => ({
      "Document ID": doc.document_id,
      "Document Name": doc.document_name,
      "Label": titleCase(doc.document_label),
      "Category": titleCase(doc.document_category),
      "Document Date": doc.document_date ? new Date(doc.document_date).toLocaleDateString() : "N/A",
      "Confidentiality": titleCase(doc.confidentiality_level || "internal"),
      "Attachment Count": getAttachmentLinks(doc).length,
      "Status": titleCase(doc.status),
      "Uploaded By": doc.uploader_info.admin_name,
      "Email": doc.uploader_info.admin_email,
      "Date Created": new Date(doc.created_at).toLocaleDateString(),
      "File Link": doc.file_link || "N/A",
      "Notes": doc.notes || "N/A",
    }));
  };

  // Handle export
  const handleExport = (format: "excel" | "pdf") => {
    const dataToExport = sortedFilteredDocuments.length > 0 ? sortedFilteredDocuments : documents;
    const hasFilters = searchTerm || filterCategory || filterStatus || filterConfidentiality || dateFrom || dateTo;
    const exportCount = dataToExport.length;

    if (exportCount === 0) {
      showToast("No documents to export", "error");
      return;
    }

    const exportData = prepareExportData(dataToExport);
    const timestamp = new Date().toISOString().split("T")[0];
    const fileName = hasFilters
      ? `documents_filtered_${timestamp}`
      : `documents_all_${timestamp}`;

    try {
      if (format === "excel") {
        exportToExcel(exportData, {
          fileName,
          sheetName: "Documents",
        });
        showToast(
          `Exported ${exportCount} document${exportCount !== 1 ? "s" : ""} to Excel`,
          "success"
        );
      } else if (format === "pdf") {
        exportToPDF(exportData, {
          fileName: `Documents Export - ${timestamp}`,
        });
        showToast(
          `Exported ${exportCount} document${exportCount !== 1 ? "s" : ""} to PDF`,
          "success"
        );
      }
      setShowExportMenu(false);
    } catch (error) {
      console.error("Export error:", error);
      showToast("Error exporting documents", "error");
    }
  };

  // Pagination logic
  const itemsPerPage = 50;
  const totalPages = Math.ceil(sortedFilteredDocuments.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedDocuments = sortedFilteredDocuments.slice(startIndex, endIndex);

  // Reset page when filters change
  const resetPage = () => setCurrentPage(1);

  const resetAllFilters = () => {
    setSearchTerm("");
    setFilterCategory("");
    setFilterStatus("");
    setFilterConfidentiality("");
    setDateFrom("");
    setDateTo("");
    setSortKey("created_at");
    setSortDirection("desc");
  };

  return (
    <>
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl">
          <PageHeader
            title="Document Management"
            description="Track and manage all organizational documents"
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
                <button type="button" onClick={() => setIsModalOpen(true)} className={ui.btnPrimary}>
                  <Plus aria-hidden="true" className="h-4 w-4" />
                  New Document
                </button>
              </>
            }
          />

          {/* Google Drive connection */}
          <div className="mb-6 flex flex-col gap-3 rounded-[1.75rem] glass p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${driveStatus?.connected ? "bg-brand-100 text-brand-800" : "bg-amber-100 text-amber-800"}`}>
                <HardDrive aria-hidden="true" className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">
                  {driveStatus?.connected ? "Drive connected" : "Google Drive not connected"}
                </p>
                <p className="truncate text-xs text-ink-muted">
                  {driveStatus?.connected
                    ? `${driveStatus.email || driveStatus.ownerEmail || ""} · Only crrdc@clsu.edu.ph can refresh the Drive token.`
                    : driveStatus?.error || "Connect Drive to upload attachments."}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleConnectDrive} disabled={!canConnectDrive} className={ui.btnSecondary}>
                {driveStatus?.connected
                  ? driveConnecting ? "Reconnecting..." : "Reconnect"
                  : driveConnecting ? "Connecting..." : "Connect Google Drive"}
              </button>
              {driveStatus?.connected && (
                <button type="button" onClick={handleMigrateOldFiles} disabled={migratingFiles} className={ui.btnSecondary}>
                  {migratingFiles ? "Migrating..." : "Migrate Old Files"}
                </button>
              )}
            </div>
          </div>

          <div className="rounded-[1.75rem] glass p-4 sm:p-6 mb-6">
            <div className="mb-6">
              <div className="relative">
                <label htmlFor="doc-search" className="sr-only">Search documents</label>
                <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-ink-muted" />
                <input
                  id="doc-search"
                  type="text"
                  placeholder="Search by name, label, category, or submitted by..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    resetPage();
                  }}
                  className="h-11 w-full rounded-xl border border-ink/10 bg-white/75 pl-10 pr-4 text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
              <div>
                <label htmlFor="doc-category" className="block text-xs font-medium text-ink-muted mb-1">Category</label>
                <select id="doc-category"
                  value={filterCategory}
                  onChange={(e) => {
                    setFilterCategory(e.target.value);
                    resetPage();
                  }}
                  className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                >
                  <option value="">All Categories</option>
                  {filterCategoryOptions.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="doc-status" className="block text-xs font-medium text-ink-muted mb-1">Status</label>
                <select id="doc-status"
                  value={filterStatus}
                  onChange={(e) => {
                    setFilterStatus(e.target.value);
                    resetPage();
                  }}
                  className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                >
                  <option value="">All Status</option>
                  {documentStatuses.map((status) => (
                    <option key={status} value={status}>{titleCase(status)}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="doc-confidentiality" className="block text-xs font-medium text-ink-muted mb-1">Confidentiality</label>
                <select id="doc-confidentiality"
                  value={filterConfidentiality}
                  onChange={(e) => {
                    setFilterConfidentiality(e.target.value);
                    resetPage();
                  }}
                  className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                >
                  <option value="">All Levels</option>
                  {confidentialityLevels.map((level) => (
                    <option key={level} value={level}>{titleCase(level)}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="doc-sort-by" className="block text-xs font-medium text-ink-muted mb-1">Sort by</label>
                <select id="doc-sort-by"
                  value={sortKey}
                  onChange={(e) => setSortKey(e.target.value as "created_at" | "name" | "category" | "status" | "confidentiality" | "document_date")}
                  className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                >
                  <option value="created_at">Date Added</option>
                  <option value="name">Name</option>
                  <option value="category">Category</option>
                  <option value="status">Status</option>
                  <option value="confidentiality">Confidentiality</option>
                  <option value="document_date">Document Date</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="doc-from-date" className="block text-xs font-medium text-ink-muted mb-1">From Date</label>
                <input id="doc-from-date"
                  type="date"
                  value={dateFrom}
                  onChange={(e) => {
                    setDateFrom(e.target.value);
                    resetPage();
                  }}
                  className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                />
              </div>

              <div>
                <label htmlFor="doc-to-date" className="block text-xs font-medium text-ink-muted mb-1">To Date</label>
                <input id="doc-to-date"
                  type="date"
                  value={dateTo}
                  onChange={(e) => {
                    setDateTo(e.target.value);
                    resetPage();
                  }}
                  className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                />
              </div>

              <div>
                <label htmlFor="doc-sort-direction" className="block text-xs font-medium text-ink-muted mb-1">Sort Direction</label>
                <select id="doc-sort-direction"
                  value={sortDirection}
                  onChange={(e) => setSortDirection(e.target.value as "asc" | "desc")}
                  className="h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                >
                  <option value="desc">Descending</option>
                  <option value="asc">Ascending</option>
                </select>
              </div>

              <div className="flex items-end gap-2">
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className={`${ui.btnSecondary} w-full`}
                >
                  Reset Filters
                </button>
              </div>
            </div>
          </div>

          {/* Data Quality Info */}
          {duplicateCount > 0 && (
            <div role="status" className="mb-4 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
              <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0 text-amber-700" />
              <p className="text-sm font-medium text-amber-900">
                Data Quality: {duplicateCount} potential duplicate document{duplicateCount !== 1 ? "s" : ""} detected.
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

          {/* Documents */}
          {loading ? (
            <div className="overflow-hidden rounded-[1.75rem] glass">
              <TableSkeleton />
            </div>
          ) : sortedFilteredDocuments.length === 0 ? (
            <div className="rounded-[1.75rem] glass">
              <EmptyTable>No documents found</EmptyTable>
            </div>
          ) : viewType === "list" ? (
            <div>
              <div className="overflow-x-auto rounded-[1.75rem] glass">
                <table className="w-full border-collapse text-sm">
                  <thead className="bg-paper">
                    <tr>
                      <th className="border-b border-ink/10 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted">Name</th>
                      <th className="border-b border-ink/10 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted">Type</th>
                      <th className="border-b border-ink/10 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted">Category</th>
                      <th className="border-b border-ink/10 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted">Status</th>
                      <th className="border-b border-ink/10 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted">Uploaded By</th>
                      <th className="border-b border-ink/10 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted">Date</th>
                      <th className="border-b border-ink/10 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-ink-muted">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedDocuments.map((doc) => (
                    <tr key={doc.id} className="cursor-pointer transition-colors hover:bg-brand-50/40" onClick={() => setViewingDocument(doc)}>
                      <td className="border-b border-ink/10 px-4 py-3 text-ink font-medium">{doc.document_name}</td>
                      <td className="border-b border-ink/10 px-4 py-3 text-ink">{titleCase(doc.document_label)}</td>
                      <td className="border-b border-ink/10 px-4 py-3 text-ink">{titleCase(doc.document_category)}</td>
                      <td className="border-b border-ink/10 px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            doc.status === "approved"
                              ? "bg-brand-100 text-brand-900"
                              : doc.status === "pending"
                              ? "bg-yellow-100 text-yellow-800"
                              : "bg-ink/10 text-ink-muted"
                          }`}
                        >
                          {titleCase(doc.status)}
                        </span>
                      </td>
                      <td className="border-b border-ink/10 px-4 py-3">
                        <div className="text-sm">
                          <p className="font-medium text-ink">{doc.uploader_info.admin_name}</p>
                          <p className="text-ink">{doc.uploader_info.admin_email}</p>
                        </div>
                      </td>
                      <td className="border-b border-ink/10 px-4 py-3 text-sm text-ink">
                        {new Date(doc.created_at).toLocaleDateString()}
                      </td>
                      <td className="border-b border-ink/10 px-4 py-3">
                        <div className="flex gap-2 justify-center" onClick={(e) => e.stopPropagation()}>
                          <button
                            aria-label="Edit document"
                              title="Edit document"
                              onClick={() => handleEdit(doc)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:bg-white/70 hover:text-brand-800"
                          >
                            <Edit2 aria-hidden="true" className="h-4 w-4" />
                          </button>
                          <button
                            aria-label="Delete document"
                              title="Delete document"
                              onClick={() => handleDelete(doc.id)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-red-700 hover:bg-red-50"
                          >
                            <Trash2 aria-hidden="true" className="h-4 w-4" />
                          </button>
                          {getAttachmentLinks(doc).length > 0 && (
                            <a
                              href={getAttachmentLinks(doc)[0]}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-brand-700 hover:text-brand-900"
                              title={`Open attachment${getAttachmentLinks(doc).length > 1 ? "s" : ""}`}
                            >
                              <ExternalLink aria-hidden="true" className="h-4 w-4" />
                            </a>
                          )}
                          {getAttachmentLinks(doc).length > 1 && (
                            <span className="text-xs bg-white/55 text-ink px-2 py-1 rounded">
                              {getAttachmentLinks(doc).length}
                            </span>
                          )}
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
                    Showing {startIndex + 1} to {Math.min(endIndex, sortedFilteredDocuments.length)} of {sortedFilteredDocuments.length} documents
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
                {paginatedDocuments.map((doc) => (
                <div
                  key={doc.id}
                  className="cursor-pointer rounded-[1.75rem] glass p-5 transition-shadow hover:border-brand-700/40 hover:shadow-md"
                  onClick={() => setViewingDocument(doc)}
                >
                  <div className="mb-4">
                    <h3 className="font-bold text-lg text-ink mb-2">{doc.document_name}</h3>
                    <div className="flex gap-2 mb-2 flex-wrap">
                      <span className="text-xs bg-brand-100 text-brand-900 px-2 py-1 rounded font-medium">
                        {titleCase(doc.document_label)}
                      </span>
                      <span className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded font-medium">
                        {titleCase(doc.document_category)}
                      </span>
                      <span
                        className={`text-xs px-2 py-1 rounded font-medium ${
                          doc.status === "approved"
                            ? "bg-brand-100 text-brand-900"
                            : doc.status === "pending"
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-ink/10 text-ink-muted"
                        }`}
                      >
                        {titleCase(doc.status)}
                      </span>
                    </div>
                    {doc.notes && <p className="text-sm text-ink mb-2 font-medium">{doc.notes}</p>}
                  </div>

                  <div className="text-xs text-ink mb-4 font-medium">
                    <p className="text-ink">Uploaded: {new Date(doc.created_at).toLocaleDateString()}</p>
                    <p className="text-ink">By: {doc.uploader_info.admin_name}</p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEdit(doc)}
                      className="flex-1 text-brand-700 hover:text-brand-900 font-bold py-1 hover:bg-white/70 rounded transition"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(doc.id)}
                      className="flex-1 text-red-600 hover:text-red-800 font-bold py-1 hover:bg-red-50 rounded transition"
                    >
                      Delete
                    </button>
                    {getAttachmentLinks(doc).length > 0 && (
                      <a
                        href={getAttachmentLinks(doc)[0]}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 text-brand-700 hover:text-brand-900 font-bold py-1 hover:bg-white/70 rounded transition"
                      >
                        Link{getAttachmentLinks(doc).length > 1 ? ` (${getAttachmentLinks(doc).length})` : ""}
                      </a>
                    )}
                  </div>
                </div>
              ))}
              </div>
              {totalPages > 1 && (
                <div className="mt-6 flex items-center justify-between">
                  <div className="text-sm text-ink-muted">
                    Showing {startIndex + 1} to {Math.min(endIndex, sortedFilteredDocuments.length)} of {sortedFilteredDocuments.length} documents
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
        title={editingId ? "Edit Document" : "New Document"}
        description="Fields marked with * are required"
        size="lg"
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
              {editingId ? "Update" : "Create"}
            </button>
          </>
        }
      >
            <div className="space-y-5">
              <div>
                <label htmlFor="doc-document-id-unique-identifier-e-g-doc-00" className="block text-sm font-semibold text-ink mb-2">Document ID * <span className="text-xs text-ink-muted">(Unique identifier, e.g., DOC-001)</span></label>
                <input id="doc-document-id-unique-identifier-e-g-doc-00"
                  type="text"
                  value={formData.document_id}
                  onChange={(e) =>
                    setFormData({ ...formData, document_id: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium placeholder:text-ink-muted/70"
                  placeholder="e.g., DOC-001, DOC-002"
                />
              </div>

              <div>
                <label htmlFor="doc-document-name" className="block text-sm font-semibold text-ink mb-2">Document Name *</label>
                <input id="doc-document-name"
                  type="text"
                  value={formData.document_name}
                  onChange={(e) =>
                    setFormData({ ...formData, document_name: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium placeholder:text-ink-muted/70"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="doc-document-category" className="block text-sm font-semibold text-ink mb-2">Document Category *</label>
                  <select id="doc-document-category"
                    value={formData.document_category}
                    onChange={(e) => setFormData({ ...formData, document_category: e.target.value })}
                    className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium"
                  >
                    <option value="">Select Category</option>
                    {documentCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="doc-document-label" className="block text-sm font-semibold text-ink mb-2">Document Label *</label>
                  <input id="doc-document-label"
                    type="text"
                    list="document-label-options"
                    value={formData.document_label}
                    onChange={(e) => setFormData({ ...formData, document_label: e.target.value })}
                    placeholder="Select or type a document label"
                    className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium"
                  />
                  <datalist id="document-label-options">
                    {selectedLabelOptions.map((type) => (
                      <option key={type} value={type} />
                    ))}
                  </datalist>
                </div>
              </div>

              {formData.document_category === "Custom" && (
                <div>
                  <label htmlFor="doc-custom-category-name" className="block text-sm font-semibold text-ink mb-2">Custom Category Name *</label>
                  <input id="doc-custom-category-name"
                    type="text"
                    value={formData.custom_category}
                    onChange={(e) => setFormData({ ...formData, custom_category: e.target.value })}
                    className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium placeholder:text-ink-muted/70"
                    placeholder="Enter custom category"
                  />
                </div>
              )}

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label htmlFor="doc-document-date" className="block text-sm font-semibold text-ink mb-2">Document Date</label>
                  <input id="doc-document-date"
                    type="date"
                    value={formData.document_date}
                    onChange={(e) => setFormData({ ...formData, document_date: e.target.value })}
                    className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium"
                  />
                  <p className="text-xs text-ink-muted mt-1">Required before uploading files. Folder uses this year.</p>
                </div>

                <div>
                  <label htmlFor="doc-confidentiality-2" className="block text-sm font-semibold text-ink mb-2">Confidentiality</label>
                  <select id="doc-confidentiality-2"
                    value={formData.confidentiality_level}
                    onChange={(e) =>
                      setFormData({ ...formData, confidentiality_level: e.target.value as "public" | "internal" | "confidential" | "restricted" })
                    }
                    className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium"
                  >
                    {confidentialityLevels.map((level) => (
                      <option key={level} value={level}>
                        {titleCase(level)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="doc-status-2" className="block text-sm font-semibold text-ink mb-2">Status</label>
                  <select id="doc-status-2"
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({ ...formData, status: e.target.value as "pending" | "approved" | "archived" })
                    }
                    className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium"
                  >
                    {documentStatuses.map((status) => (
                      <option key={status} value={status}>
                        {titleCase(status)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="doc-submitted-by" className="block text-sm font-semibold text-ink mb-2">Submitted By</label>
                  <input id="doc-submitted-by"
                    type="text"
                    value={formData.submitted_by}
                    onChange={(e) => setFormData({ ...formData, submitted_by: e.target.value })}
                    className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium placeholder:text-ink-muted/70"
                    placeholder="Employee name or ID"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="doc-document-attachments-google-drive" className="block text-sm font-semibold text-ink mb-2">Document Attachments (Google Drive)</label>
                <input id="doc-document-attachments-google-drive"
                  type="file"
                  accept="application/pdf,.pdf,image/*"
                  multiple
                  disabled={uploadingAttachments}
                  onChange={(e) => uploadDocumentAttachments(e.target.files)}
                  className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium"
                />
                <p className="text-xs text-ink-muted mt-1">Supports multiple files. PDFs/images recommended.</p>

                {uploadedAttachments.length > 0 && (
                  <div className="mt-3 space-y-2">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={clearAllAttachments}
                        className="text-xs px-2 py-1 bg-red-50 text-red-700 rounded hover:bg-red-100"
                      >
                        Clear All
                      </button>
                    </div>
                    {uploadedAttachments.map((attachment, index) => (
                      <div key={`${attachment.url}-${index}`} className="flex items-center justify-between gap-2 p-2 border border-ink/10 rounded-lg">
                        <a
                          href={attachment.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-brand-700 hover:text-brand-900 truncate"
                        >
                          {attachment.name}
                        </a>
                        <button
                          type="button"
                          onClick={() => removeAttachmentAt(index)}
                          className="text-xs px-2 py-1 bg-red-50 text-red-600 rounded hover:bg-red-100"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {uploadedAttachments.length === 0 && (
                  <input
                    type="url"
                    value={formData.file_link}
                    onChange={(e) => setFormData({ ...formData, file_link: e.target.value })}
                    className="mt-3 w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium placeholder:text-ink-muted/70"
                    placeholder="Fallback single link (optional)"
                  />
                )}
              </div>

              <div>
                <label htmlFor="doc-notes" className="block text-sm font-semibold text-ink mb-2">Notes</label>
                <textarea id="doc-notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 text-ink font-medium placeholder:text-ink-muted/70"
                  placeholder="Additional notes"
                  rows={3}
                />
              </div>
            </div>

      </Dialog>

      {/* Detail View Modal */}
      <Dialog
        open={!!viewingDocument}
        onClose={() => setViewingDocument(null)}
        title="Document Details"
        description="View document information"
        size="lg"
        footer={
          <button type="button" onClick={() => setViewingDocument(null)} className={ui.btnSecondary}>
            Close
          </button>
        }
      >
        {viewingDocument && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">Document Name</label>
                  <div className="px-4 py-3 rounded-lg border border-ink/10 bg-white/55 text-ink font-medium">{viewingDocument.document_name}</div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">Category</label>
                  <div className="px-4 py-3 rounded-lg border border-ink/10 bg-white/55 text-ink font-medium">{viewingDocument.document_category}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">Document Label</label>
                  <div className="px-4 py-3 rounded-lg border border-ink/10 bg-white/55 text-ink font-medium">{viewingDocument.document_label}</div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">Status</label>
                  <div className="px-4 py-3 bg-white/55 rounded-lg">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      viewingDocument.status === "approved"
                        ? "bg-brand-100 text-brand-900"
                        : viewingDocument.status === "pending"
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-ink/10 text-ink-muted"
                    }`}>
                      {viewingDocument.status}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">Uploaded By</label>
                  <div className="px-4 py-3 rounded-lg border border-ink/10 bg-white/55 text-ink font-medium">{viewingDocument.uploader_info.admin_name}</div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">Email</label>
                  <div className="px-4 py-3 rounded-lg border border-ink/10 bg-white/55 text-ink font-medium">{viewingDocument.uploader_info.admin_email}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">Document Date</label>
                  <div className="px-4 py-3 rounded-lg border border-ink/10 bg-white/55 text-ink font-medium">
                    {viewingDocument.document_date ? new Date(viewingDocument.document_date).toLocaleDateString() : "N/A"}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">Confidentiality</label>
                  <div className="px-4 py-3 rounded-lg border border-ink/10 bg-white/55 text-ink font-medium">
                    {titleCase(viewingDocument.confidentiality_level || "internal")}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">Created Date</label>
                  <div className="px-4 py-3 rounded-lg border border-ink/10 bg-white/55 text-ink font-medium">{new Date(viewingDocument.created_at).toLocaleDateString()}</div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">Last Updated</label>
                  <div className="px-4 py-3 rounded-lg border border-ink/10 bg-white/55 text-ink font-medium">{new Date(viewingDocument.updated_at).toLocaleDateString()}</div>
                </div>
              </div>

              {getAttachmentLinks(viewingDocument).length > 0 && (
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">Attachments</label>
                  <div className="space-y-2">
                    {getAttachmentLinks(viewingDocument).map((link, index) => (
                      <a
                        key={`${link}-${index}`}
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block px-4 py-3 bg-brand-50 rounded-lg text-brand-700 font-medium hover:underline"
                      >
                        Attachment {index + 1}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {viewingDocument.notes && (
                <div>
                  <label className="block text-sm font-semibold text-ink mb-2">Notes</label>
                  <div className="px-4 py-3 rounded-lg border border-ink/10 bg-white/55 text-ink font-medium whitespace-pre-wrap">{viewingDocument.notes}</div>
                </div>
              )}

            </div>
        )}
      </Dialog>

      <ToastContainer toasts={toasts} onClose={removeToast} />
    </>
  );
}
