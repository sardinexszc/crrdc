/**
 * FACULTIES & STAFF PAGE
 * 
 * ⚠️  IMPORTANT: This page requires Row Level Security (RLS) to be configured on the Supabase `team_members` table.
 * 
 * Required Policies for team_members table:
 * - SELECT: auth.role() = 'authenticated'
 * - INSERT: auth.role() = 'authenticated'
 * - UPDATE: auth.role() = 'authenticated'
 * - DELETE: auth.role() = 'authenticated'
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, Edit2, Trash2, Search, Mail, Phone, Download, GraduationCap, Eye, ArrowUpDown, Upload } from "lucide-react";
import { supabase } from "@/utils/supabase/client";
import { signIn } from "next-auth/react";
import Sidebar from "../components/common/sidebar";
import Header from "../components/common/header";
import Footer from "../components/common/footer";
import Pagination from "@/components/ui/Pagination";
import { useToast } from "@/utils/hooks/use-toast";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { exportToExcel, exportToPDF, findDuplicates } from "@/utils/exportData";
import { createNotification } from "@/utils/notifications";
import { useUserRole } from "@/utils/hooks/use-user-role";
import { isSuperUser } from "@/utils/auth/rbac";

type DriveFileMeta = {
    id: string;
    name: string;
    mimeType: string;
    webViewLink?: string | null;
    webContentLink?: string | null;
    thumbnailLink?: string | null;
    createdTime?: string | null;
};

interface BaseEmployee {
    id: string;
    full_name: string;
    clsu_email: string;
    clsu2_email: string;
    phone: string;
    avatar_url: string;
    avatar_drive_meta?: DriveFileMeta | null;
    division: string;
    is_active: boolean;
    pds_url: string;
    pds_drive_meta?: DriveFileMeta | null;
    cv_url: string;
    cv_drive_meta?: DriveFileMeta | null;
    study_leave_doc_url: string;
    study_leave_drive_meta?: DriveFileMeta | null;
    idp_program: string;
    idp_school: string;
    idp_start_date: string;
    idp_end_date: string;
    idp_remarks: string;
    created_at: string;
    updated_at?: string | null;
    created_by?: string | null;
    updated_by?: string | null;
}

interface AcademicEmployee extends BaseEmployee {
    faculty_workload_url: string;
    faculty_workload_drive_meta?: DriveFileMeta | null;
}

type NonAcademicEmployee = BaseEmployee;

type UnifiedWritePayload = {
    employeeType: "academic" | "non_academic";
    full_name: string;
    clsu_email: string;
    clsu2_email: string;
    division: string;
    is_active: boolean;
    phone: string;
    avatar_url: string;
    avatar_drive_meta: DriveFileMeta | null;
    pds_url: string;
    pds_drive_meta: DriveFileMeta | null;
    cv_url: string;
    cv_drive_meta: DriveFileMeta | null;
    study_leave_doc_url: string;
    study_leave_drive_meta: DriveFileMeta | null;
    idp_program: string;
    idp_school: string;
    idp_start_date: string | null;
    idp_end_date: string | null;
    idp_remarks: string;
    faculty_workload_url?: string;
    faculty_workload_drive_meta?: DriveFileMeta | null;
};

type UnifiedProfileRow = {
    user_id: string;
    employee_type: string;
    clsu_email: string | null;
    clsu2_email: string | null;
    division: string | null;
    phone: string | null;
    avatar_url: string | null;
    avatar_drive_meta?: DriveFileMeta | null;
    pds_url: string | null;
    pds_drive_meta?: DriveFileMeta | null;
    cv_url: string | null;
    cv_drive_meta?: DriveFileMeta | null;
    study_leave_doc_url: string | null;
    study_leave_drive_meta?: DriveFileMeta | null;
    faculty_workload_url?: string | null;
    faculty_workload_drive_meta?: DriveFileMeta | null;
    idp_program: string | null;
    idp_school: string | null;
    idp_start_date: string | null;
    idp_end_date: string | null;
    idp_remarks: string | null;
    created_at: string | null;
    updated_at: string | null;
    source_employee_id?: string | null;
};

type UserLiteRow = {
    id: string;
    full_name: string | null;
    is_active: boolean | null;
    created_at: string | null;
    updated_at: string | null;
};

type PendingPortalUser = {
    id: string;
    full_name: string;
    email: string;
    created_at: string;
    employee_type: "faculty" | "staff" | null;
    division: string | null;
};

type PendingApprovalBanner = {
    type: "success" | "warning";
    message: string;
};

export default function FacultiesStaffPage() {
    const SUPER_ADMIN_EMAIL = "crrdc@clsu.edu.ph";
    const { email: roleEmail, rawRole, isLoading: roleLoading } = useUserRole();
    const hasSuperAccess = isSuperUser(roleEmail, rawRole);
    const [academicEmployees, setAcademicEmployees] = useState<AcademicEmployee[]>([]);
    const [nonAcademicEmployees, setNonAcademicEmployees] = useState<NonAcademicEmployee[]>([]);
    const [filteredAcademic, setFilteredAcademic] = useState<AcademicEmployee[]>([]);
    const [filteredNonAcademic, setFilteredNonAcademic] = useState<NonAcademicEmployee[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingMember, setEditingMember] = useState<AcademicEmployee | NonAcademicEmployee | null>(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [activeTab, setActiveTab] = useState<"academic" | "non-academic">("academic");
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(6);
    const [showConfirmDialog, setShowConfirmDialog] = useState(false);
    const [memberToDelete, setMemberToDelete] = useState<string | null>(null);
    const [memberNameToDelete, setMemberNameToDelete] = useState<string | null>(null);
    const [memberTypeToDelete, setMemberTypeToDelete] = useState<"academic" | "non-academic" | null>(null);
    const [showExportMenu, setShowExportMenu] = useState(false);
    const [duplicateCount, setDuplicateCount] = useState(0);
    const [divisionFilter, setDivisionFilter] = useState("all");
    const [statusFilter, setStatusFilter] = useState("all");
    const [viewType, setViewType] = useState<"grid" | "table">("grid");
    const [sortKey, setSortKey] = useState<"name" | "division" | "status" | "created_at">("created_at");
    const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
    const [showProfileModal, setShowProfileModal] = useState(false);
    const [profileMember, setProfileMember] = useState<AcademicEmployee | NonAcademicEmployee | null>(null);
    const [importing, setImporting] = useState(false);
    const [uploadingField, setUploadingField] = useState<"avatar" | "pds" | "cv" | "study_leave" | "workload" | null>(null);
    const [driveReady, setDriveReady] = useState(false);
    const [driveConnecting, setDriveConnecting] = useState(false);
    const [driveStatus, setDriveStatus] = useState<{ connected: boolean; email?: string; ownerEmail?: string; error?: string } | null>(null);
    const [userEmail, setUserEmail] = useState<string | null>(null);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmNewPassword, setConfirmNewPassword] = useState("");
    const [passwordSaving, setPasswordSaving] = useState(false);
    const [pendingUsers, setPendingUsers] = useState<PendingPortalUser[]>([]);
    const [pendingRoleSelections, setPendingRoleSelections] = useState<Record<string, "administrative" | "information_communication" | "super_admin">>({});
    const [pendingEmployeeTypeSelections, setPendingEmployeeTypeSelections] = useState<Record<string, "faculty" | "staff">>({});
    const [pendingDivisionSelections, setPendingDivisionSelections] = useState<Record<string, string>>({});
    const [approvalWorkingId, setApprovalWorkingId] = useState<string | null>(null);
    const [deletePendingWorkingId, setDeletePendingWorkingId] = useState<string | null>(null);
    const [repairingPendingUsers, setRepairingPendingUsers] = useState(false);
    const [pendingApprovalBanner, setPendingApprovalBanner] = useState<PendingApprovalBanner | null>(null);
    const [showInviteModal, setShowInviteModal] = useState(false);
    const [inviteFormData, setInviteFormData] = useState({ email: "", fullName: "", division: "", employeeType: "faculty" });
    const [inviteSending, setInviteSending] = useState(false);
    const { toasts, showToast, removeToast } = useToast();
    const importInputRef = useRef<HTMLInputElement | null>(null);

    // Bulk selection
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [bulkUpdating, setBulkUpdating] = useState(false);
    const [expiringDocs, setExpiringDocs] = useState<any[]>([]);
    const [expiringDocsLoaded, setExpiringDocsLoaded] = useState(false);

    const fetchExpiringDocs = useCallback(async () => {
        if (!hasSuperAccess) {
            setExpiringDocs([]);
            setExpiringDocsLoaded(true);
            return;
        }
        try {
            const res = await fetch("/api/staff/expiring-docs?days=30");
            const json = await res.json();
            if (json.ok) setExpiringDocs(json.expiringDocs || []);
        } catch { /* ignore */ } finally { setExpiringDocsLoaded(true); }
    }, [hasSuperAccess]);

    const handleBulkStatus = async (is_active: boolean) => {
        if (!hasSuperAccess) {
            showToast("Only Super Admin can bulk update statuses.", "error");
            return;
        }
        if (selectedIds.size === 0) return;
        setBulkUpdating(true);
        try {
            const res = await fetch("/api/staff/bulk-status", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ids: Array.from(selectedIds), employeeType: activeTab === "academic" ? "academic" : "non_academic", is_active }),
            });
            const json = await res.json();
            if (json.ok) {
                showToast(`Updated ${json.updated} employees to ${is_active ? "Active" : "Inactive"}`, "success");
                setSelectedIds(new Set());
                if (activeTab === "academic") fetchAcademicEmployees(); else fetchNonAcademicEmployees();
            } else {
                showToast(json.error || "Bulk update failed", "error");
            }
        } catch { showToast("Request failed", "error"); } finally { setBulkUpdating(false); }
    };

    const handleInviteEmployee = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!inviteFormData.email || !inviteFormData.email.includes("@")) {
            showToast("Please enter a valid email address.", "error");
            return;
        }

        setInviteSending(true);

        try {
            const res = await fetch("/api/auth/invite-employee", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: inviteFormData.email,
                    fullName: inviteFormData.fullName || inviteFormData.email.split("@")[0],
                    division: inviteFormData.division || null,
                    employeeType: inviteFormData.employeeType || null,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                showToast(data.error || "Failed to send invitation.", "error");
                setInviteSending(false);
                return;
            }

            showToast(`Invitation sent to ${inviteFormData.email}. They will receive an email with a sign-in link.`, "success");
            setInviteFormData({ email: "", fullName: "", division: "", employeeType: "faculty" });
            setShowInviteModal(false);
            setInviteSending(false);
        } catch (error: any) {
            showToast(error?.message || "An error occurred.", "error");
            setInviteSending(false);
        }
    };

    const toggleSelectId = (id: string) => {
        setSelectedIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    };

    const toggleSelectAll = (members: BaseEmployee[]) => {
        if (members.every(m => selectedIds.has(m.id))) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(members.map(m => m.id)));
        }
    };

    const divisionOptions = [
        "Crop Management Division",
        "Farm Resources and Post-Harvest Division",
        "Information and Communication Division",
        "Plant Breeding and Genetic Resources Division",
    ];

    const pendingDivisionOptions = [
        "Information and Communication Division",
        "Farm Resources and Post-Harvest Division",
        "Crop Management Division",
        "Plant Breeding and Genetic Resources Division",
    ];

    const normalizePendingEmployeeType = (value: string | null): "faculty" | "staff" | null => {
        const normalized = (value || "").trim().toLowerCase();
        if (normalized === "academic" || normalized === "faculty") return "faculty";
        if (normalized === "non_academic" || normalized === "staff") return "staff";
        return null;
    };

    const normalizePendingDivision = (value: string | null): string | null => {
        if (!value) return null;
        const normalized = value.trim().toLowerCase();
        const divisionMap: Record<string, string> = {
            "information and communication division": "Information and Communication Division",
            "information and communcation divistion": "Information and Communication Division",
            "farm resources and post-harvest division": "Farm Resources and Post-Harvest Division",
            "crop management division": "Crop Management Division",
            "crops management division": "Crop Management Division",
            "plant breeding and genetic resources division": "Plant Breeding and Genetic Resources Division",
        };
        return divisionMap[normalized] || null;
    };

    const [formData, setFormData] = useState({
        full_name: "",
        clsu_email: "",
        clsu2_email: "",
        phone: "",
        avatar_url: "",
        avatar_drive_meta: null as DriveFileMeta | null,
        division: "",
        is_active: true,
        pds_url: "",
        pds_drive_meta: null as DriveFileMeta | null,
        cv_url: "",
        cv_drive_meta: null as DriveFileMeta | null,
        study_leave_doc_url: "",
        study_leave_drive_meta: null as DriveFileMeta | null,
        idp_program: "",
        idp_school: "",
        idp_start_date: "",
        idp_end_date: "",
        idp_remarks: "",
        faculty_workload_url: "",
        faculty_workload_drive_meta: null as DriveFileMeta | null,
    });

    const normalizeText = (value: string) => value.toLowerCase().trim();

    const isValidEmail = (value: string) => {
        if (!value.trim()) return false;
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
    };

    const MAX_DOC_BYTES = 50 * 1024 * 1024;
    const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

    const getDriveLink = (meta: DriveFileMeta | null, field: "avatar" | "pds" | "cv" | "study_leave" | "workload") => {
        if (!meta) return "";
        if (field === "avatar") {
            return meta.webContentLink || meta.thumbnailLink || meta.webViewLink || "";
        }
        return meta.webViewLink || meta.webContentLink || "";
    };

    const validateUpload = (field: "avatar" | "pds" | "cv" | "study_leave" | "workload", file: File) => {
        if (field === "avatar") {
            if (!file.type.startsWith("image/")) {
                return "Avatar must be an image file.";
            }
            if (file.size > MAX_AVATAR_BYTES) {
                return "Avatar exceeds 5MB limit.";
            }
            return "";
        }

        const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
        if (!isPdf) {
            return "Only PDF files are allowed for documents.";
        }
        if (file.size > MAX_DOC_BYTES) {
            return "File exceeds 50MB limit.";
        }
        return "";
    };

    const handleDriveUpload = async (field: "avatar" | "pds" | "cv" | "study_leave" | "workload", file: File) => {
        if (!driveStatus?.connected) {
            showToast("Google Drive is not connected. Connect Drive first.", "error");
            return;
        }

        if (!driveReady) {
            showToast("Drive is still initializing. Please try again in a moment.", "error");
            return;
        }

        const validationError = validateUpload(field, file);
        if (validationError) {
            showToast(validationError, "error");
            return;
        }

        setUploadingField(field);
        try {
            const body = new FormData();
            body.append("field", field);
            body.append("file", file);

            const response = await fetch("/api/drive/upload", {
                method: "POST",
                body,
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data?.error || "Upload failed.");
            }

            const meta = data.meta as DriveFileMeta;
            const link = getDriveLink(meta, field);

            setFormData((prev) => {
                if (field === "avatar") {
                    return { ...prev, avatar_url: link, avatar_drive_meta: meta };
                }
                if (field === "pds") {
                    return { ...prev, pds_url: link, pds_drive_meta: meta };
                }
                if (field === "cv") {
                    return { ...prev, cv_url: link, cv_drive_meta: meta };
                }
                if (field === "study_leave") {
                    return { ...prev, study_leave_doc_url: link, study_leave_drive_meta: meta };
                }
                return { ...prev, faculty_workload_url: link, faculty_workload_drive_meta: meta };
            });

            showToast("File uploaded successfully.", "success");
            await createNotification({
                title: "Document uploaded",
                message: `${field.toUpperCase()} uploaded to Google Drive.`,
                type: "document",
                targetType: "drive_file",
            });
        } catch (error: any) {
            showToast(error?.message || "Upload failed.", "error");
        } finally {
            setUploadingField(null);
        }
    };

    const formatDate = (value?: string | null) => {
        if (!value) return "N/A";
        const parsed = new Date(value);
        if (Number.isNaN(parsed.getTime())) return value;
        return parsed.toLocaleDateString();
    };

    const parseCsvRows = (content: string) => {
        const rows: string[][] = [];
        let current: string[] = [];
        let buffer = "";
        let inQuotes = false;

        for (let i = 0; i < content.length; i += 1) {
            const char = content[i];
            const next = content[i + 1];

            if (char === '"') {
                if (inQuotes && next === '"') {
                    buffer += '"';
                    i += 1;
                } else {
                    inQuotes = !inQuotes;
                }
                continue;
            }

            if (char === "," && !inQuotes) {
                current.push(buffer);
                buffer = "";
                continue;
            }

            if ((char === "\n" || char === "\r") && !inQuotes) {
                if (buffer.length > 0 || current.length > 0) {
                    current.push(buffer);
                    rows.push(current.map((cell) => cell.trim()));
                    current = [];
                    buffer = "";
                }
                continue;
            }

            buffer += char;
        }

        if (buffer.length > 0 || current.length > 0) {
            current.push(buffer);
            rows.push(current.map((cell) => cell.trim()));
        }

        return rows.filter((row) => row.some((cell) => cell !== ""));
    };

    const normalizeHeader = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

    const mapCsvField = (header: string) => {
        const key = normalizeHeader(header);
        const map: Record<string, string> = {
            full_name: "full_name",
            name: "full_name",
            clsu_email: "clsu_email",
            clsuemail: "clsu_email",
            clsu2_email: "clsu2_email",
            clsu2email: "clsu2_email",
            phone: "phone",
            avatar_url: "avatar_url",
            division: "division",
            is_active: "is_active",
            active: "is_active",
            pds_url: "pds_url",
            cv_url: "cv_url",
            study_leave_doc_url: "study_leave_doc_url",
            idp_program: "idp_program",
            idp_school: "idp_school",
            idp_start_date: "idp_start_date",
            idp_end_date: "idp_end_date",
            idp_remarks: "idp_remarks",
            faculty_workload_url: "faculty_workload_url",
        };

        return map[key] || "";
    };

    const parseCsv = (content: string) => {
        const rows = parseCsvRows(content);
        if (rows.length === 0) return [] as Record<string, string>[];
        const [headerRow, ...dataRows] = rows;
        const mappedHeaders = headerRow.map(mapCsvField);

        return dataRows.map((row) => {
            const record: Record<string, string> = {};
            mappedHeaders.forEach((field, index) => {
                if (!field) return;
                record[field] = row[index] || "";
            });
            return record;
        });
    };

    const toBoolean = (value: string) => {
        const normalized = normalizeText(value);
        if (["true", "yes", "1", "active"].includes(normalized)) return true;
        if (["false", "no", "0", "inactive", "study_leave", "study", "leave"].includes(normalized)) return false;
        return true;
    };

    const mapUnifiedToBaseEmployee = useCallback((profile: UnifiedProfileRow, user: UserLiteRow | undefined): BaseEmployee => ({
        id: profile.user_id,
        full_name: user?.full_name || "",
        clsu_email: profile.clsu_email || "",
        clsu2_email: profile.clsu2_email || "",
        phone: profile.phone || "",
        avatar_url: profile.avatar_url || "",
        avatar_drive_meta: profile.avatar_drive_meta || null,
        division: profile.division || "",
        is_active: Boolean(user?.is_active),
        pds_url: profile.pds_url || "",
        pds_drive_meta: profile.pds_drive_meta || null,
        cv_url: profile.cv_url || "",
        cv_drive_meta: profile.cv_drive_meta || null,
        study_leave_doc_url: profile.study_leave_doc_url || "",
        study_leave_drive_meta: profile.study_leave_drive_meta || null,
        idp_program: profile.idp_program || "",
        idp_school: profile.idp_school || "",
        idp_start_date: profile.idp_start_date || "",
        idp_end_date: profile.idp_end_date || "",
        idp_remarks: profile.idp_remarks || "",
        created_at: profile.created_at || user?.created_at || new Date(0).toISOString(),
        updated_at: profile.updated_at || user?.updated_at || null,
    }), []);

    const loadUnifiedEmployees = useCallback(async (employeeType: "academic" | "non_academic") => {
        const { data: profilesData, error: profilesError } = await supabase
            .from("user_profiles")
            .select("user_id, employee_type, clsu_email, clsu2_email, division, phone, avatar_url, avatar_drive_meta, pds_url, pds_drive_meta, cv_url, cv_drive_meta, study_leave_doc_url, study_leave_drive_meta, faculty_workload_url, faculty_workload_drive_meta, idp_program, idp_school, idp_start_date, idp_end_date, idp_remarks, created_at, updated_at, source_employee_id")
            .eq("employee_type", employeeType)
            .order("created_at", { ascending: false });

        if (profilesError) throw profilesError;

        const profiles = (profilesData || []) as UnifiedProfileRow[];
        if (profiles.length === 0) {
            return [] as UnifiedProfileRow[];
        }

        const userIds = profiles.map((profile) => profile.user_id);
        const { data: usersData, error: usersError } = await supabase
            .from("users")
            .select("id, full_name, is_active, created_at, updated_at")
            .in("id", userIds);

        if (usersError) throw usersError;

        const userMap = new Map<string, UserLiteRow>();
        ((usersData || []) as UserLiteRow[]).forEach((user) => {
            userMap.set(user.id, user);
        });

        return profiles.map((profile) => ({
            ...mapUnifiedToBaseEmployee(profile, userMap.get(profile.user_id)),
            faculty_workload_url: profile.faculty_workload_url || "",
            faculty_workload_drive_meta: profile.faculty_workload_drive_meta || null,
        }));
    }, [mapUnifiedToBaseEmployee]);

    const resolveProfileUserId = useCallback(async (emails: string[]) => {
        const normalized = emails.map((email) => email.trim().toLowerCase()).filter(Boolean);
        if (normalized.length === 0) return null;

        const { data, error } = await supabase
            .from("user_profiles")
            .select("user_id, clsu_email")
            .in("clsu_email", normalized)
            .limit(1)
            .maybeSingle();

        if (error) throw error;
        return data?.user_id || null;
    }, []);

    const resolveOrCreateUserForProfile = useCallback(async (payload: UnifiedWritePayload, fallbackLookupEmail?: string | null) => {
        const existingProfileUserId = await resolveProfileUserId([fallbackLookupEmail || "", payload.clsu_email]);
        if (existingProfileUserId) {
            const { error: updateUserError } = await supabase
                .from("users")
                .update({
                    full_name: payload.full_name,
                    is_active: payload.is_active,
                    updated_at: new Date().toISOString(),
                })
                .eq("id", existingProfileUserId);
            if (updateUserError) throw updateUserError;
            return existingProfileUserId;
        }

        const lookupEmail = payload.clsu_email.trim().toLowerCase();
        const { data: existingUser, error: existingUserError } = await supabase
            .from("users")
            .select("id")
            .eq("email", lookupEmail)
            .maybeSingle();

        if (existingUserError) throw existingUserError;
        if (existingUser?.id) {
            const { error: updateExistingUserError } = await supabase
                .from("users")
                .update({
                    full_name: payload.full_name,
                    is_active: payload.is_active,
                    updated_at: new Date().toISOString(),
                })
                .eq("id", existingUser.id);
            if (updateExistingUserError) throw updateExistingUserError;
            return existingUser.id;
        }

        const { data: createdUser, error: createUserError } = await supabase
            .from("users")
            .insert({
                email: lookupEmail,
                full_name: payload.full_name,
                role: "pending",
                is_active: payload.is_active,
            })
            .select("id")
            .single();

        if (createUserError) throw createUserError;
        return createdUser.id as string;
    }, [resolveProfileUserId]);

    const upsertUnifiedProfile = useCallback(async (payload: UnifiedWritePayload, fallbackLookupEmail?: string | null) => {
        const userId = await resolveOrCreateUserForProfile(payload, fallbackLookupEmail);
        const { error: profileUpsertError } = await supabase
            .from("user_profiles")
            .upsert({
                user_id: userId,
                employee_type: payload.employeeType,
                clsu_email: payload.clsu_email,
                clsu2_email: payload.clsu2_email,
                division: payload.division,
                phone: payload.phone,
                avatar_url: payload.avatar_url,
                avatar_drive_meta: payload.avatar_drive_meta,
                pds_url: payload.pds_url,
                pds_drive_meta: payload.pds_drive_meta,
                cv_url: payload.cv_url,
                cv_drive_meta: payload.cv_drive_meta,
                study_leave_doc_url: payload.study_leave_doc_url,
                study_leave_drive_meta: payload.study_leave_drive_meta,
                faculty_workload_url: payload.employeeType === "academic" ? payload.faculty_workload_url || "" : null,
                faculty_workload_drive_meta: payload.employeeType === "academic" ? payload.faculty_workload_drive_meta || null : null,
                idp_program: payload.idp_program,
                idp_school: payload.idp_school,
                idp_start_date: payload.idp_start_date,
                idp_end_date: payload.idp_end_date,
                idp_remarks: payload.idp_remarks,
            }, { onConflict: "user_id" });

        if (profileUpsertError) throw profileUpsertError;
    }, [resolveOrCreateUserForProfile]);

    const openProfileModal = (member: AcademicEmployee | NonAcademicEmployee) => {
        setProfileMember(member);
        setShowProfileModal(true);
    };

    const fetchAcademicEmployees = useCallback(async () => {
        try {
            const unifiedData = (await loadUnifiedEmployees("academic")) as AcademicEmployee[];
            setAcademicEmployees(unifiedData);
        } catch (error) {
            console.error("Error fetching academic employees:", error);
        } finally {
            setLoading(false);
        }
    }, [loadUnifiedEmployees]);

    const fetchNonAcademicEmployees = useCallback(async () => {
        try {
            const unifiedData = (await loadUnifiedEmployees("non_academic")) as NonAcademicEmployee[];
            setNonAcademicEmployees(unifiedData);
        } catch (error) {
            console.error("Error fetching non-academic employees:", error);
        } finally {
            setLoading(false);
        }
    }, [loadUnifiedEmployees]);

    const fetchPendingUsers = useCallback(async () => {
        if (!hasSuperAccess) {
            setPendingUsers([]);
            setPendingRoleSelections({});
            setPendingEmployeeTypeSelections({});
            setPendingDivisionSelections({});
            return;
        }

        try {
            const { data: pendingRows, error: pendingError } = await supabase
                .from("users")
                .select("id, full_name, email, created_at")
                .in("role", ["pending", "user"])
                .order("created_at", { ascending: false });

            if (pendingError) throw pendingError;

            const baseRows = (pendingRows || []) as Array<{
                id: string;
                full_name: string | null;
                email: string;
                created_at: string;
            }>;

            const filteredRows = baseRows.filter((row) => {
                const email = row.email.trim().toLowerCase();
                return email.endsWith("@clsu.edu.ph") && email !== SUPER_ADMIN_EMAIL;
            });

            if (filteredRows.length === 0) {
                setPendingUsers([]);
                setPendingRoleSelections({});
                setPendingEmployeeTypeSelections({});
                setPendingDivisionSelections({});
                return;
            }

            const userIds = filteredRows.map((row) => row.id);
            const { data: profileRows, error: profileError } = await supabase
                .from("user_profiles")
                .select("user_id, employee_type, division")
                .in("user_id", userIds);

            if (profileError) throw profileError;

            const profileMap = new Map<string, { employee_type: "faculty" | "staff" | null; division: string | null }>();
            (profileRows || []).forEach((row: any) => {
                profileMap.set(row.user_id, {
                    employee_type: normalizePendingEmployeeType(row.employee_type || null),
                    division: normalizePendingDivision(row.division || null),
                });
            });

            const mappedUsers: PendingPortalUser[] = filteredRows.map((row) => {
                const profile = profileMap.get(row.id);
                return {
                    id: row.id,
                    full_name: row.full_name || row.email,
                    email: row.email,
                    created_at: row.created_at,
                    employee_type: profile?.employee_type || null,
                    division: profile?.division || null,
                };
            });

            setPendingUsers(mappedUsers);
            setPendingRoleSelections((prev) => {
                const next = { ...prev };
                mappedUsers.forEach((user) => {
                    if (next[user.id]) return;
                    next[user.id] = user.employee_type === "faculty" ? "information_communication" : "administrative";
                });
                return next;
            });

            setPendingEmployeeTypeSelections((prev) => {
                const next = { ...prev };
                mappedUsers.forEach((user) => {
                    if (next[user.id]) return;
                    next[user.id] = user.employee_type || "staff";
                });
                return next;
            });

            setPendingDivisionSelections((prev) => {
                const next = { ...prev };
                mappedUsers.forEach((user) => {
                    if (next[user.id]) return;
                    next[user.id] = user.division || "";
                });
                return next;
            });
        } catch (error: any) {
            showToast(error?.message || "Failed to load pending approvals.", "error");
        }
    }, [hasSuperAccess, showToast]);

    const fetchSelfEmployee = useCallback(async () => {
        if (!currentUserId) {
            setAcademicEmployees([]);
            setNonAcademicEmployees([]);
            setLoading(false);
            return;
        }

        try {
            const [profileResult, userResult] = await Promise.all([
                supabase
                    .from("user_profiles")
                    .select("user_id, employee_type, clsu_email, clsu2_email, division, phone, avatar_url, avatar_drive_meta, pds_url, pds_drive_meta, cv_url, cv_drive_meta, study_leave_doc_url, study_leave_drive_meta, faculty_workload_url, faculty_workload_drive_meta, idp_program, idp_school, idp_start_date, idp_end_date, idp_remarks, created_at, updated_at, source_employee_id")
                    .eq("user_id", currentUserId)
                    .maybeSingle(),
                supabase
                    .from("users")
                    .select("id, full_name, is_active, created_at, updated_at")
                    .eq("id", currentUserId)
                    .maybeSingle(),
            ]);

            if (profileResult.error) throw profileResult.error;
            if (userResult.error) throw userResult.error;

            const profile = profileResult.data as UnifiedProfileRow | null;
            const user = userResult.data as UserLiteRow | null;

            if (!profile) {
                setAcademicEmployees([]);
                setNonAcademicEmployees([]);
                return;
            }

            const mapped = {
                ...mapUnifiedToBaseEmployee(profile, user || undefined),
                faculty_workload_url: profile.faculty_workload_url || "",
                faculty_workload_drive_meta: profile.faculty_workload_drive_meta || null,
            } as AcademicEmployee;

            if (profile.employee_type === "academic") {
                setActiveTab("academic");
                setAcademicEmployees([mapped]);
                setNonAcademicEmployees([]);
                setFormData({
                    full_name: mapped.full_name || "",
                    clsu_email: mapped.clsu_email || "",
                    clsu2_email: mapped.clsu2_email || "",
                    phone: mapped.phone || "",
                    avatar_url: mapped.avatar_url || "",
                    avatar_drive_meta: mapped.avatar_drive_meta || null,
                    division: mapped.division || "",
                    is_active: mapped.is_active ?? true,
                    pds_url: mapped.pds_url || "",
                    pds_drive_meta: mapped.pds_drive_meta || null,
                    cv_url: mapped.cv_url || "",
                    cv_drive_meta: mapped.cv_drive_meta || null,
                    study_leave_doc_url: mapped.study_leave_doc_url || "",
                    study_leave_drive_meta: mapped.study_leave_drive_meta || null,
                    idp_program: mapped.idp_program || "",
                    idp_school: mapped.idp_school || "",
                    idp_start_date: mapped.idp_start_date || "",
                    idp_end_date: mapped.idp_end_date || "",
                    idp_remarks: mapped.idp_remarks || "",
                    faculty_workload_url: mapped.faculty_workload_url || "",
                    faculty_workload_drive_meta: mapped.faculty_workload_drive_meta || null,
                });
            } else {
                setActiveTab("non-academic");
                setAcademicEmployees([]);
                setNonAcademicEmployees([mapped]);
                setFormData({
                    full_name: mapped.full_name || "",
                    clsu_email: mapped.clsu_email || "",
                    clsu2_email: mapped.clsu2_email || "",
                    phone: mapped.phone || "",
                    avatar_url: mapped.avatar_url || "",
                    avatar_drive_meta: mapped.avatar_drive_meta || null,
                    division: mapped.division || "",
                    is_active: mapped.is_active ?? true,
                    pds_url: mapped.pds_url || "",
                    pds_drive_meta: mapped.pds_drive_meta || null,
                    cv_url: mapped.cv_url || "",
                    cv_drive_meta: mapped.cv_drive_meta || null,
                    study_leave_doc_url: mapped.study_leave_doc_url || "",
                    study_leave_drive_meta: mapped.study_leave_drive_meta || null,
                    idp_program: mapped.idp_program || "",
                    idp_school: mapped.idp_school || "",
                    idp_start_date: mapped.idp_start_date || "",
                    idp_end_date: mapped.idp_end_date || "",
                    idp_remarks: mapped.idp_remarks || "",
                    faculty_workload_url: "",
                    faculty_workload_drive_meta: null,
                });
            }
        } catch (error) {
            console.error("Error fetching self profile:", error);
            setAcademicEmployees([]);
            setNonAcademicEmployees([]);
        } finally {
            setLoading(false);
        }
    }, [currentUserId, mapUnifiedToBaseEmployee]);

    const filterEmployees = useCallback(() => {
        const matchesSearch = (m: BaseEmployee) => {
            const term = normalizeText(searchTerm);
            return (
                normalizeText(m.full_name).includes(term) ||
                normalizeText(m.division).includes(term) ||
                normalizeText(m.clsu_email).includes(term) ||
                normalizeText(m.clsu2_email).includes(term) ||
                normalizeText(m.phone).includes(term) ||
                normalizeText(m.idp_program || "").includes(term) ||
                normalizeText(m.idp_school || "").includes(term)
            );
        };

        const matchesDivision = (m: BaseEmployee) => {
            if (divisionFilter === "all") return true;
            return m.division === divisionFilter;
        };

        const matchesStatus = (m: BaseEmployee) => {
            if (statusFilter === "all") return true;
            if (statusFilter === "active") return m.is_active;
            return !m.is_active;
        };

        setFilteredAcademic(academicEmployees.filter((m) => matchesSearch(m) && matchesDivision(m) && matchesStatus(m)));
        setFilteredNonAcademic(nonAcademicEmployees.filter((m) => matchesSearch(m) && matchesDivision(m) && matchesStatus(m)));
    }, [academicEmployees, nonAcademicEmployees, searchTerm, divisionFilter, statusFilter]);

    useEffect(() => {
        if (roleLoading) return;
        if (hasSuperAccess) {
            fetchAcademicEmployees();
            fetchNonAcademicEmployees();
            fetchPendingUsers();
        } else {
            fetchSelfEmployee();
        }
    }, [roleLoading, hasSuperAccess, fetchAcademicEmployees, fetchNonAcademicEmployees, fetchPendingUsers, fetchSelfEmployee]);

    useEffect(() => {
        fetchExpiringDocs();
    }, [fetchExpiringDocs]);

    useEffect(() => {
        const loadUserEmail = async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser();
                setUserEmail(user?.email || null);
                setCurrentUserId(user?.id || null);
            } catch (error) {
                console.error("Error fetching user:", error);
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
            } catch (error: any) {
                setDriveStatus({ connected: false, error: error?.message || "Unable to check Drive status." });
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
                console.error("Drive init error:", error);
                showToast(error?.message || "Unable to initialize Drive storage.", "error");
            }
        };

        initDrive();
    }, [driveStatus?.connected, showToast]);

    useEffect(() => {
        filterEmployees();
    }, [filterEmployees]);

    // Check and count duplicates (CLSU email, CLSU2 email, phone)
    useEffect(() => {
        const fields: Array<keyof BaseEmployee> = ["clsu_email", "clsu2_email", "phone"];
        const countDuplicates = (items: BaseEmployee[]) => fields.reduce((total, field) => {
            const withValues = items.filter((item) => String(item[field] || "").trim() !== "");
            const { duplicates } = findDuplicates(withValues, [field]);
            return total + duplicates.length;
        }, 0);

        setDuplicateCount(countDuplicates(academicEmployees) + countDuplicates(nonAcademicEmployees));
    }, [academicEmployees, nonAcademicEmployees]);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, divisionFilter, statusFilter, activeTab, sortKey, sortDirection]);

    const activeList = activeTab === "academic" ? filteredAcademic : filteredNonAcademic;
    const sortedActiveList = [...activeList].sort((a, b) => {
        const direction = sortDirection === "asc" ? 1 : -1;
        let aValue: string | number = "";
        let bValue: string | number = "";

        switch (sortKey) {
            case "name":
                aValue = a.full_name.toLowerCase();
                bValue = b.full_name.toLowerCase();
                break;
            case "division":
                aValue = a.division.toLowerCase();
                bValue = b.division.toLowerCase();
                break;
            case "status":
                aValue = a.is_active ? 1 : 0;
                bValue = b.is_active ? 1 : 0;
                break;
            case "created_at":
                aValue = a.created_at || "";
                bValue = b.created_at || "";
                break;
            default:
                aValue = a.full_name.toLowerCase();
                bValue = b.full_name.toLowerCase();
                break;
        }

        if (aValue < bValue) return -1 * direction;
        if (aValue > bValue) return 1 * direction;
        return 0;
    });

    // Get paginated members
    const getPaginatedMembers = () => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        return sortedActiveList.slice(startIndex, endIndex);
    };

    const totalPages = Math.ceil(activeList.length / itemsPerPage);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Validate required fields
        if (!formData.full_name.trim() || !formData.clsu_email.trim() || !formData.clsu2_email.trim() || !formData.division.trim()) {
            showToast("Please fill in all required fields", "error");
            return;
        }

        if (!isValidEmail(formData.clsu_email) || !isValidEmail(formData.clsu2_email)) {
            showToast("Please enter valid CLSU email addresses", "error");
            return;
        }

        try {
            // Check if user is authenticated
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                throw new Error("User not authenticated");
            }
            console.log("User authenticated:", user.email);

            const employeeType = activeTab === "academic" ? "academic" : "non_academic";

            if (editingMember) {
                await upsertUnifiedProfile({
                    employeeType,
                    full_name: formData.full_name.trim(),
                    clsu_email: formData.clsu_email.trim(),
                    clsu2_email: formData.clsu2_email.trim(),
                    division: formData.division.trim(),
                    is_active: formData.is_active,
                    phone: formData.phone.trim(),
                    avatar_url: formData.avatar_url.trim(),
                    avatar_drive_meta: formData.avatar_drive_meta,
                    pds_url: formData.pds_url.trim(),
                    pds_drive_meta: formData.pds_drive_meta,
                    cv_url: formData.cv_url.trim(),
                    cv_drive_meta: formData.cv_drive_meta,
                    study_leave_doc_url: formData.study_leave_doc_url.trim(),
                    study_leave_drive_meta: formData.study_leave_drive_meta,
                    idp_program: formData.idp_program.trim(),
                    idp_school: formData.idp_school.trim(),
                    idp_start_date: formData.idp_start_date || null,
                    idp_end_date: formData.idp_end_date || null,
                    idp_remarks: formData.idp_remarks.trim(),
                    faculty_workload_url: formData.faculty_workload_url.trim(),
                    faculty_workload_drive_meta: formData.faculty_workload_drive_meta,
                }, editingMember.clsu_email);

                await createNotification({
                    title: "Employee updated",
                    message: `${formData.full_name} was updated.`,
                    type: "staff",
                    targetType: "employee",
                    targetId: editingMember.id,
                });
            } else {
                await upsertUnifiedProfile({
                    employeeType,
                    full_name: formData.full_name.trim(),
                    clsu_email: formData.clsu_email.trim(),
                    clsu2_email: formData.clsu2_email.trim(),
                    division: formData.division.trim(),
                    is_active: formData.is_active,
                    phone: formData.phone.trim(),
                    avatar_url: formData.avatar_url.trim(),
                    avatar_drive_meta: formData.avatar_drive_meta,
                    pds_url: formData.pds_url.trim(),
                    pds_drive_meta: formData.pds_drive_meta,
                    cv_url: formData.cv_url.trim(),
                    cv_drive_meta: formData.cv_drive_meta,
                    study_leave_doc_url: formData.study_leave_doc_url.trim(),
                    study_leave_drive_meta: formData.study_leave_drive_meta,
                    idp_program: formData.idp_program.trim(),
                    idp_school: formData.idp_school.trim(),
                    idp_start_date: formData.idp_start_date || null,
                    idp_end_date: formData.idp_end_date || null,
                    idp_remarks: formData.idp_remarks.trim(),
                    faculty_workload_url: formData.faculty_workload_url.trim(),
                    faculty_workload_drive_meta: formData.faculty_workload_drive_meta,
                });

                await createNotification({
                    title: "Employee added",
                    message: `${formData.full_name} was added.`,
                    type: "staff",
                    targetType: "employee",
                });
            }

            if (hasSuperAccess) {
                await fetchAcademicEmployees();
                await fetchNonAcademicEmployees();
            } else {
                await fetchSelfEmployee();
            }
            closeModal();
            showToast("Employee saved successfully!", "success");
        } catch (error: any) {
            console.error("Error saving employee:", error);
            console.error("Error type:", typeof error);
            console.error("Error keys:", Object.keys(error || {}));
            console.error("Full error object:", JSON.stringify(error, null, 2));

            let errorMessage = "Unknown error occurred";
            if (error?.message) {
                errorMessage = error.message;
            } else if (error?.error_description) {
                errorMessage = error.error_description;
            } else if (error?.details) {
                errorMessage = error.details;
            } else if (error?.hint) {
                errorMessage = error.hint;
            } else if (typeof error === 'string') {
                errorMessage = error;
            }

            showToast(`Error saving employee: ${errorMessage}`, "error");
        }
    };

    const handleDelete = async (id: string, type: "academic" | "non-academic") => {
        if (!hasSuperAccess) {
            showToast("Only Super Admin can delete profiles.", "error");
            return;
        }
        setMemberToDelete(id);
        setMemberTypeToDelete(type);
        const sourceList = type === "academic" ? academicEmployees : nonAcademicEmployees;
        setMemberNameToDelete(sourceList.find((member) => member.id === id)?.full_name || null);
        setShowConfirmDialog(true);
    };

    const confirmDelete = async () => {
        if (!memberToDelete || !memberTypeToDelete) return;

        try {
            const { error: deleteProfileError } = await supabase
                .from("user_profiles")
                .delete()
                .eq("user_id", memberToDelete);

            if (deleteProfileError) throw deleteProfileError;

            await fetchAcademicEmployees();
            await fetchNonAcademicEmployees();
            showToast("Employee deleted successfully!", "success");
            await createNotification({
                title: "Employee deleted",
                message: `${memberNameToDelete || "An employee"} was removed.`,
                type: "staff",
                targetType: "employee",
            });
        } catch (error: any) {
            console.error("Error deleting employee:", error);
            const errorMessage = error?.message || error?.error_description || "Unknown error occurred";
            showToast(`Error deleting employee: ${errorMessage}`, "error");
        } finally {
            setShowConfirmDialog(false);
            setMemberToDelete(null);
            setMemberTypeToDelete(null);
            setMemberNameToDelete(null);
        }
    };

    const openModal = (member?: AcademicEmployee | NonAcademicEmployee, type: "academic" | "non-academic" = activeTab) => {
        if (!hasSuperAccess && !member) {
            showToast("You can only edit your own profile.", "error");
            return;
        }
        setActiveTab(type);
        if (member) {
            setEditingMember(member);
            setFormData({
                full_name: member.full_name || "",
                clsu_email: member.clsu_email || "",
                clsu2_email: member.clsu2_email || "",
                phone: member.phone || "",
                avatar_url: member.avatar_url || "",
                avatar_drive_meta: member.avatar_drive_meta || null,
                division: member.division || "",
                is_active: member.is_active ?? true,
                pds_url: member.pds_url || "",
                pds_drive_meta: member.pds_drive_meta || null,
                cv_url: member.cv_url || "",
                cv_drive_meta: member.cv_drive_meta || null,
                study_leave_doc_url: member.study_leave_doc_url || "",
                study_leave_drive_meta: member.study_leave_drive_meta || null,
                idp_program: member.idp_program || "",
                idp_school: member.idp_school || "",
                idp_start_date: member.idp_start_date || "",
                idp_end_date: member.idp_end_date || "",
                idp_remarks: member.idp_remarks || "",
                faculty_workload_url: "faculty_workload_url" in member ? member.faculty_workload_url || "" : "",
                faculty_workload_drive_meta: "faculty_workload_drive_meta" in member ? member.faculty_workload_drive_meta || null : null,
            });
        } else {
            setEditingMember(null);
            setFormData({
                full_name: "",
                clsu_email: "",
                clsu2_email: "",
                phone: "",
                avatar_url: "",
                avatar_drive_meta: null,
                division: "",
                is_active: true,
                pds_url: "",
                pds_drive_meta: null,
                cv_url: "",
                cv_drive_meta: null,
                study_leave_doc_url: "",
                study_leave_drive_meta: null,
                idp_program: "",
                idp_school: "",
                idp_start_date: "",
                idp_end_date: "",
                idp_remarks: "",
                faculty_workload_url: "",
                faculty_workload_drive_meta: null,
            });
        }
        setShowModal(true);
    };

    const prepareExportData = (dataToExport: (AcademicEmployee | NonAcademicEmployee)[]) => {
        return dataToExport.map((member) => ({
            "Full Name": member.full_name,
            "CLSU Email": member.clsu_email,
            "CLSU2 Email": member.clsu2_email,
            "Division": member.division,
            "Phone": member.phone,
            "Active": member.is_active ? "Yes" : "No",
            "PDS URL": member.pds_url || "N/A",
            "CV URL": member.cv_url || "N/A",
            "Study Leave Doc URL": member.study_leave_doc_url || "N/A",
            "IDP Program": member.idp_program || "N/A",
            "IDP School": member.idp_school || "N/A",
            "IDP Start Date": member.idp_start_date || "N/A",
            "IDP End Date": member.idp_end_date || "N/A",
            "IDP Remarks": member.idp_remarks || "N/A",
            "Faculty Workload URL": "faculty_workload_url" in member ? member.faculty_workload_url || "N/A" : "N/A",
            "Created At": member.created_at || "N/A",
            "Updated At": member.updated_at || "N/A",
            "Created By": member.created_by || "N/A",
            "Updated By": member.updated_by || "N/A",
        }));
    };

    const handleImportCsv = async (file: File) => {
        if (!hasSuperAccess) {
            showToast("Only Super Admin can import CSV.", "error");
            return;
        }
        setImporting(true);
        try {
            const content = await file.text();
            const records = parseCsv(content);

            if (records.length === 0) {
                showToast("No valid rows found in CSV", "error");
                return;
            }

            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                throw new Error("User not authenticated");
            }

            const employeeType = activeTab === "academic" ? "academic" : "non_academic";

            const inserts: Array<{ [key: string]: any }> = [];
            let skipped = 0;

            records.forEach((record) => {
                const full_name = record.full_name?.trim() || "";
                const clsu_email = record.clsu_email?.trim() || "";
                const clsu2_email = record.clsu2_email?.trim() || "";
                const division = record.division?.trim() || "";

                if (!full_name || !clsu_email || !clsu2_email || !division) {
                    skipped += 1;
                    return;
                }

                if (!isValidEmail(clsu_email) || !isValidEmail(clsu2_email)) {
                    skipped += 1;
                    return;
                }

                inserts.push({
                    full_name,
                    clsu_email,
                    clsu2_email,
                    phone: record.phone?.trim() || "",
                    avatar_url: record.avatar_url?.trim() || "",
                    division,
                    is_active: record.is_active ? toBoolean(record.is_active) : true,
                    pds_url: record.pds_url?.trim() || "",
                    cv_url: record.cv_url?.trim() || "",
                    study_leave_doc_url: record.study_leave_doc_url?.trim() || "",
                    idp_program: record.idp_program?.trim() || "",
                    idp_school: record.idp_school?.trim() || "",
                    idp_start_date: record.idp_start_date?.trim() || null,
                    idp_end_date: record.idp_end_date?.trim() || null,
                    idp_remarks: record.idp_remarks?.trim() || "",
                    ...(activeTab === "academic" ? { faculty_workload_url: record.faculty_workload_url?.trim() || "" } : {}),
                });
            });

            if (inserts.length === 0) {
                showToast("No valid rows to import", "error");
                return;
            }

            // Unified-only write path (Phase 6).
            for (const row of inserts) {
                await upsertUnifiedProfile({
                    employeeType,
                    full_name: row.full_name,
                    clsu_email: row.clsu_email,
                    clsu2_email: row.clsu2_email,
                    division: row.division,
                    is_active: row.is_active,
                    phone: row.phone,
                    avatar_url: row.avatar_url,
                    avatar_drive_meta: null,
                    pds_url: row.pds_url,
                    pds_drive_meta: null,
                    cv_url: row.cv_url,
                    cv_drive_meta: null,
                    study_leave_doc_url: row.study_leave_doc_url,
                    study_leave_drive_meta: null,
                    idp_program: row.idp_program,
                    idp_school: row.idp_school,
                    idp_start_date: row.idp_start_date,
                    idp_end_date: row.idp_end_date,
                    idp_remarks: row.idp_remarks,
                    faculty_workload_url: row.faculty_workload_url,
                    faculty_workload_drive_meta: null,
                });
            }

            await fetchAcademicEmployees();
            await fetchNonAcademicEmployees();

            const insertedCount = inserts.length;
            showToast(`Imported ${insertedCount} employee${insertedCount !== 1 ? "s" : ""}${skipped ? `, skipped ${skipped}` : ""}`, "success");
        } catch (error: any) {
            console.error("Error importing CSV:", error);
            showToast(`Import failed: ${error?.message || "Unknown error"}`, "error");
        } finally {
            setImporting(false);
            if (importInputRef.current) {
                importInputRef.current.value = "";
            }
        }
    };

    const downloadCsvTemplate = () => {
        const headers = [
            "full_name",
            "clsu_email",
            "clsu2_email",
            "phone",
            "division",
            "is_active",
            "avatar_url",
            "pds_url",
            "cv_url",
            "study_leave_doc_url",
            "idp_program",
            "idp_school",
            "idp_start_date",
            "idp_end_date",
            "idp_remarks",
            "faculty_workload_url",
        ];
        const sample = [
            "Juan Dela Cruz",
            "juan@clsu.edu.ph",
            "juan@clsu2.edu.ph",
            "09123456789",
            "Crop Management Division",
            "active",
            "https://example.com/avatar.jpg",
            "https://example.com/pds.pdf",
            "https://example.com/cv.pdf",
            "https://example.com/study-leave.pdf",
            "MS Agronomy",
            "CLSU",
            "2025-01-15",
            "2026-01-15",
            "On track",
            "https://example.com/workload.pdf",
        ];

        const content = `${headers.join(",")}\n${sample.join(",")}`;
        const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "employee_import_template.csv";
        link.click();
        URL.revokeObjectURL(url);
    };

    const handleExport = (format: "excel" | "pdf") => {
        if (!hasSuperAccess) {
            showToast("Only Super Admin can export employee lists.", "error");
            return;
        }
        const dataToExport = activeTab === "academic" ? filteredAcademic : filteredNonAcademic;
        const exportCount = dataToExport.length;

        if (exportCount === 0) {
            showToast("No employees to export", "error");
            return;
        }

        const exportData = prepareExportData(dataToExport);
        const timestamp = new Date().toISOString().split("T")[0];
        const fileName = activeTab === "academic"
            ? `academic_employees_${timestamp}`
            : `non_academic_employees_${timestamp}`;

        try {
            if (format === "excel") {
                exportToExcel(exportData, { fileName, sheetName: activeTab === "academic" ? "Academic Employees" : "Non-Academic Employees" });
                showToast(`Exported ${exportCount} employee${exportCount !== 1 ? "s" : ""} to Excel`, "success");
            } else {
                exportToPDF(exportData, { fileName: `${activeTab === "academic" ? "Academic" : "Non-Academic"} Employees Export - ${timestamp}` });
                showToast(`Exported ${exportCount} employee${exportCount !== 1 ? "s" : ""} to PDF`, "success");
            }
            setShowExportMenu(false);
        } catch (error) {
            console.error("Export error:", error);
            showToast("Error exporting employees", "error");
        }
    };

    const isAdminEmail = Boolean(userEmail && userEmail.toLowerCase().endsWith("@clsu.edu.ph"));
    const canConnectDrive = isAdminEmail && !driveConnecting;

    const handleConnectDrive = async () => {
        if (!isAdminEmail) {
            showToast("Only @clsu.edu.ph accounts can connect Google Drive.", "error");
            return;
        }

        setDriveConnecting(true);
        try {
            await signIn("google", {
                callbackUrl: "/faculties-staff?drive=connected",
            });
        } catch (error: any) {
            showToast(error?.message || "Unable to start Google Drive connection.", "error");
            setDriveConnecting(false);
        }
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingMember(null);
    };

    const handleSelfProfileSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentUserId) {
            showToast("Unable to resolve your account. Please re-login.", "error");
            return;
        }

        if (!formData.full_name.trim() || !formData.clsu_email.trim() || !formData.clsu2_email.trim()) {
            showToast("Full name, CLSU email, and CLSU2 email are required.", "error");
            return;
        }

        if (!isValidEmail(formData.clsu_email) || !isValidEmail(formData.clsu2_email)) {
            showToast("Please provide valid CLSU email addresses.", "error");
            return;
        }

        const employeeType = activeTab === "academic" ? "academic" : "non_academic";

        try {
            await upsertUnifiedProfile({
                employeeType,
                full_name: formData.full_name.trim(),
                clsu_email: formData.clsu_email.trim(),
                clsu2_email: formData.clsu2_email.trim(),
                division: formData.division.trim(),
                is_active: formData.is_active,
                phone: formData.phone.trim(),
                avatar_url: formData.avatar_url.trim(),
                avatar_drive_meta: formData.avatar_drive_meta,
                pds_url: formData.pds_url.trim(),
                pds_drive_meta: formData.pds_drive_meta,
                cv_url: formData.cv_url.trim(),
                cv_drive_meta: formData.cv_drive_meta,
                study_leave_doc_url: formData.study_leave_doc_url.trim(),
                study_leave_drive_meta: formData.study_leave_drive_meta,
                idp_program: formData.idp_program.trim(),
                idp_school: formData.idp_school.trim(),
                idp_start_date: formData.idp_start_date || null,
                idp_end_date: formData.idp_end_date || null,
                idp_remarks: formData.idp_remarks.trim(),
                faculty_workload_url: formData.faculty_workload_url.trim(),
                faculty_workload_drive_meta: formData.faculty_workload_drive_meta,
            }, formData.clsu_email);

            await fetchSelfEmployee();
            showToast("Profile updated successfully.", "success");
        } catch (error: any) {
            showToast(error?.message || "Failed to update profile.", "error");
        }
    };

    const handlePasswordChange = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentPassword || !newPassword || !confirmNewPassword) {
            showToast("Current password, new password, and confirmation are required.", "error");
            return;
        }
        if (newPassword.length < 8) {
            showToast("Password must be at least 8 characters.", "error");
            return;
        }
        if (newPassword !== confirmNewPassword) {
            showToast("New password and confirmation do not match.", "error");
            return;
        }

        setPasswordSaving(true);
        try {
            const emailToVerify = userEmail?.trim().toLowerCase();
            if (!emailToVerify) {
                throw new Error("Unable to verify your account email. Please re-login.");
            }

            const { error: verifyError } = await supabase.auth.signInWithPassword({
                email: emailToVerify,
                password: currentPassword,
            });
            if (verifyError) {
                throw new Error("Current password is incorrect.");
            }

            const { error } = await supabase.auth.updateUser({ password: newPassword });
            if (error) throw error;
            setCurrentPassword("");
            setNewPassword("");
            setConfirmNewPassword("");
            showToast("Password changed successfully.", "success");
        } catch (error: any) {
            showToast(error?.message || "Failed to change password.", "error");
        } finally {
            setPasswordSaving(false);
        }
    };

    const approvePendingPortalUser = async (user: PendingPortalUser) => {
        setApprovalWorkingId(user.id);
        setPendingApprovalBanner(null);
        try {
            const response = await fetch("/api/users/approve", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    userId: user.id,
                    role: pendingRoleSelections[user.id] || (user.employee_type === "faculty" ? "information_communication" : "administrative"),
                    employeeType: pendingEmployeeTypeSelections[user.id] || user.employee_type || "staff",
                    division: pendingDivisionSelections[user.id] || user.division || "",
                }),
            });

            const result = await response.json();
            if (!response.ok || !result?.ok) {
                throw new Error(result?.error || "Approval failed.");
            }

            showToast(`${user.full_name} has been approved.`, "success");
            if (result.emailWarning) {
                showToast(`Approval email not sent: ${result.emailWarning}`, "warning");
                setPendingApprovalBanner({
                    type: "warning",
                    message: `Account approved, but approval email was skipped: ${result.emailWarning}`,
                });
            } else {
                setPendingApprovalBanner({
                    type: "success",
                    message: `Account approved and notification email sent to ${user.email}.`,
                });
            }

            await fetchPendingUsers();
        } catch (error: any) {
            showToast(error?.message || "Failed to approve user.", "error");
        } finally {
            setApprovalWorkingId(null);
        }
    };

    const repairMissingPendingUsers = async () => {
        setRepairingPendingUsers(true);
        try {
            const response = await fetch("/api/users/repair-pending", {
                method: "POST",
            });

            const result = await response.json();
            if (!response.ok || !result?.ok) {
                throw new Error(result?.error || "Repair failed.");
            }

            if (result.repairedCount > 0) {
                showToast(`Recovered ${result.repairedCount} missing account(s) into the approval queue.`, "success");
            } else {
                showToast("No missing auth users were found to repair.", "info");
            }

            await fetchPendingUsers();
        } catch (error: any) {
            showToast(error?.message || "Failed to repair missing users.", "error");
        } finally {
            setRepairingPendingUsers(false);
        }
    };

    const deletePendingPortalUser = async (user: PendingPortalUser) => {
        const confirmed = window.confirm(`Delete pending account for ${user.full_name} (${user.email})?`);
        if (!confirmed) return;

        setDeletePendingWorkingId(user.id);
        try {
            const response = await fetch("/api/users/delete", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId: user.id }),
            });

            const result = await response.json();
            if (!response.ok || !result?.ok) {
                throw new Error(result?.error || "Delete failed.");
            }

            showToast(`${user.full_name} has been deleted from pending access requests.`, "success");
            await fetchPendingUsers();
        } catch (error: any) {
            showToast(error?.message || "Failed to delete pending user.", "error");
        } finally {
            setDeletePendingWorkingId(null);
        }
    };

    if (loading || roleLoading) {
        return (
            <div className="flex h-screen items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-16 w-16 border-4 border-[#1e6508] border-t-transparent mx-auto mb-4"></div>
                    <p className="text-gray-600 font-medium">Loading profile...</p>
                </div>
            </div>
        );
    }

    if (!hasSuperAccess) {
        return (
            <div className="flex h-screen bg-gray-50">
                <Sidebar />

                <div className="flex-1 flex flex-col overflow-hidden">
                    <Header />

                    <main className="flex-1 overflow-y-auto p-6 space-y-6">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
                            <p className="text-gray-600">Update your personal information and account security settings.</p>
                        </div>

                        <section className="bg-white rounded-xl shadow-sm p-6">
                            <h2 className="text-lg font-semibold text-gray-900 mb-4">Profile Information</h2>
                            <form onSubmit={handleSelfProfileSave} className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                                        <input
                                            type="text"
                                            required
                                            value={formData.full_name}
                                            onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Division</label>
                                        <input
                                            type="text"
                                            value={formData.division || "Not assigned"}
                                            disabled
                                            className="w-full px-4 py-2 border border-gray-200 bg-gray-50 rounded-lg text-gray-500"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">CLSU Email</label>
                                        <input
                                            type="email"
                                            required
                                            value={formData.clsu_email}
                                            onChange={(e) => setFormData({ ...formData, clsu_email: e.target.value })}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">CLSU2 Email</label>
                                        <input
                                            type="email"
                                            required
                                            value={formData.clsu2_email}
                                            onChange={(e) => setFormData({ ...formData, clsu2_email: e.target.value })}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                                    <input
                                        type="tel"
                                        value={formData.phone}
                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Avatar Upload</label>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            disabled={uploadingField === "avatar"}
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) handleDriveUpload("avatar", file);
                                            }}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">PDS Upload (PDF)</label>
                                        <input
                                            type="file"
                                            accept="application/pdf,.pdf"
                                            disabled={uploadingField === "pds"}
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) handleDriveUpload("pds", file);
                                            }}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">CV Upload (PDF)</label>
                                        <input
                                            type="file"
                                            accept="application/pdf,.pdf"
                                            disabled={uploadingField === "cv"}
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) handleDriveUpload("cv", file);
                                            }}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Study Leave Document (PDF)</label>
                                        <input
                                            type="file"
                                            accept="application/pdf,.pdf"
                                            disabled={uploadingField === "study_leave"}
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) handleDriveUpload("study_leave", file);
                                            }}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
                                        />
                                    </div>
                                </div>

                                {activeTab === "academic" && (
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">Faculty Workload (PDF)</label>
                                        <input
                                            type="file"
                                            accept="application/pdf,.pdf"
                                            disabled={uploadingField === "workload"}
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) handleDriveUpload("workload", file);
                                            }}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
                                        />
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={uploadingField !== null}
                                    className="px-6 py-2 bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] text-white rounded-lg font-medium disabled:opacity-60"
                                >
                                    {uploadingField ? "Uploading..." : "Save Profile"}
                                </button>
                            </form>
                        </section>

                        <section className="bg-white rounded-xl shadow-sm p-6">
                            <h2 className="text-lg font-semibold text-gray-900 mb-4">Security Settings</h2>
                            <form onSubmit={handlePasswordChange} className="space-y-4 max-w-xl">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Current Password</label>
                                    <input
                                        type="password"
                                        value={currentPassword}
                                        onChange={(e) => setCurrentPassword(e.target.value)}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">New Password</label>
                                    <input
                                        type="password"
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
                                        placeholder="At least 8 characters"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">Confirm New Password</label>
                                    <input
                                        type="password"
                                        value={confirmNewPassword}
                                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
                                    />
                                </div>
                                <button
                                    type="submit"
                                    disabled={passwordSaving}
                                    className="px-6 py-2 bg-gray-900 text-white rounded-lg font-medium disabled:opacity-60"
                                >
                                    {passwordSaving ? "Updating..." : "Change Password"}
                                </button>
                            </form>
                        </section>
                    </main>

                    <Footer />
                </div>

                <ToastContainer toasts={toasts} onClose={removeToast} />
            </div>
        );
    }

    return (
        <div className="flex h-screen bg-gray-50">
            <Sidebar />

            <div className="flex-1 flex flex-col overflow-hidden">
                <Header />

                <main className="flex-1 overflow-y-auto p-6">
                    {/* Page Header */}
                    <div className="flex items-center justify-between mb-6 animate-fade-in">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                                {hasSuperAccess ? "People Management" : "My Faculty/Staff Profile"}
                            </h1>
                            <p className="text-gray-600">
                                {hasSuperAccess ? "Review pending Google sign-ins, approve portal access, and manage employee profiles." : "View and update your own profile"}
                            </p>
                        </div>
                        <div className="flex gap-2">
                            {driveStatus?.connected ? (
                                <div className="flex items-center gap-2">
                                    <div className="flex items-center gap-2 px-3 py-2 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
                                        <span className="font-medium">Drive connected</span>
                                        <span className="text-xs">{driveStatus.email || driveStatus.ownerEmail}</span>
                                    </div>
                                    <span className="text-xs text-gray-500">Only crrdc@clsu.edu.ph can refresh the Drive token.</span>
                                    <button
                                        onClick={handleConnectDrive}
                                        disabled={!canConnectDrive}
                                        className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-all duration-200 disabled:opacity-60"
                                    >
                                        {driveConnecting ? "Reconnecting..." : "Reconnect"}
                                    </button>
                                </div>
                            ) : (
                                <button
                                    onClick={handleConnectDrive}
                                    disabled={!canConnectDrive}
                                    className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-all duration-200 disabled:opacity-60"
                                >
                                    {driveConnecting ? "Connecting..." : "Connect Google Drive"}
                                </button>
                            )}
                            {hasSuperAccess && <div>
                                <input
                                    ref={importInputRef}
                                    type="file"
                                    accept=".csv"
                                    className="hidden"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                            handleImportCsv(file);
                                        }
                                    }}
                                />
                                <button
                                    onClick={() => importInputRef.current?.click()}
                                    disabled={importing}
                                    className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-all duration-200 disabled:opacity-60"
                                >
                                    <Upload className="w-4 h-4" />
                                    {importing ? "Importing..." : "Import CSV"}
                                </button>
                            </div>}
                            {hasSuperAccess && <div className="relative">
                                <button
                                    onClick={() => setShowExportMenu(!showExportMenu)}
                                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all duration-200"
                                >
                                    <Download className="w-4 h-4" />
                                    Export
                                </button>
                                {showExportMenu && (
                                    <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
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
                            </div>}
                            {hasSuperAccess && <button
                                onClick={() => setShowInviteModal(true)}
                                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:shadow-lg transition-all duration-200 hover:scale-105 group"
                            >
                                <Mail className="w-5 h-5 group-hover:scale-110 transition-transform duration-200" />
                                Invite Employee
                            </button>}
                            {hasSuperAccess && <button
                                onClick={() => openModal()}
                                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] text-white rounded-lg hover:shadow-lg transition-all duration-200 hover:scale-105 group"
                            >
                                <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-200" />
                                Add Member
                            </button>}
                        </div>
                    </div>

                    <div className="mb-6 bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 mb-4">
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900">Pending Portal Access</h2>
                                <p className="text-sm text-gray-600 mt-1">
                                    New Google users are intentionally blocked until the super admin approves them. Once approved, they can sign in with Google and access the dashboard.
                                </p>
                            </div>
                            <button
                                onClick={repairMissingPendingUsers}
                                disabled={repairingPendingUsers}
                                className="px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-60"
                            >
                                {repairingPendingUsers ? "Repairing..." : "Repair Missing Pending Users"}
                            </button>
                        </div>

                        {pendingApprovalBanner && (
                            <div
                                className={`mb-4 rounded-lg border p-4 text-sm ${pendingApprovalBanner.type === "warning"
                                        ? "bg-amber-50 border-amber-200 text-amber-900"
                                        : "bg-emerald-50 border-emerald-200 text-emerald-900"
                                    }`}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <p>{pendingApprovalBanner.message}</p>
                                    <button
                                        type="button"
                                        onClick={() => setPendingApprovalBanner(null)}
                                        className="text-xs font-semibold underline underline-offset-2"
                                    >
                                        Dismiss
                                    </button>
                                </div>
                            </div>
                        )}

                        {pendingUsers.length === 0 ? (
                            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800">
                                No users are waiting for approval right now.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full text-sm">
                                    <thead className="bg-gray-50 border-b border-gray-200">
                                        <tr>
                                            <th className="text-left px-4 py-3 font-semibold text-gray-700">Name</th>
                                            <th className="text-left px-4 py-3 font-semibold text-gray-700">Email</th>
                                            <th className="text-left px-4 py-3 font-semibold text-gray-700">Employee Type</th>
                                            <th className="text-left px-4 py-3 font-semibold text-gray-700">Division</th>
                                            <th className="text-left px-4 py-3 font-semibold text-gray-700">Grant Role</th>
                                            <th className="text-left px-4 py-3 font-semibold text-gray-700">Created</th>
                                            <th className="text-left px-4 py-3 font-semibold text-gray-700">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {pendingUsers.map((user) => (
                                            <tr key={user.id} className="border-b border-gray-100">
                                                <td className="px-4 py-3 font-medium text-gray-900">{user.full_name}</td>
                                                <td className="px-4 py-3 text-gray-700">{user.email}</td>
                                                <td className="px-4 py-3">
                                                    <select
                                                        className="border border-gray-300 bg-white text-gray-900 rounded-lg px-3 py-2 text-sm font-medium"
                                                        value={pendingEmployeeTypeSelections[user.id] || user.employee_type || "staff"}
                                                        onChange={(event) =>
                                                            setPendingEmployeeTypeSelections((prev) => ({
                                                                ...prev,
                                                                [user.id]: event.target.value as "faculty" | "staff",
                                                            }))
                                                        }
                                                    >
                                                        <option className="text-gray-900" value="faculty">Faculty</option>
                                                        <option className="text-gray-900" value="staff">Staff</option>
                                                    </select>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <select
                                                        className="border border-gray-300 bg-white text-gray-900 rounded-lg px-3 py-2 text-sm font-medium"
                                                        value={pendingDivisionSelections[user.id] || user.division || ""}
                                                        onChange={(event) =>
                                                            setPendingDivisionSelections((prev) => ({
                                                                ...prev,
                                                                [user.id]: event.target.value,
                                                            }))
                                                        }
                                                    >
                                                        <option className="text-gray-500" value="">Select division</option>
                                                        {pendingDivisionOptions.map((division) => (
                                                            <option className="text-gray-900" key={division} value={division}>{division}</option>
                                                        ))}
                                                    </select>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <select
                                                        className="border border-gray-300 bg-white text-gray-900 rounded-lg px-3 py-2 text-sm font-medium"
                                                        value={pendingRoleSelections[user.id] || "information_communication"}
                                                        onChange={(event) =>
                                                            setPendingRoleSelections((prev) => ({
                                                                ...prev,
                                                                [user.id]: event.target.value as "administrative" | "information_communication" | "super_admin",
                                                            }))
                                                        }
                                                    >
                                                        <option className="text-gray-900" value="administrative">Administrative</option>
                                                        <option className="text-gray-900" value="information_communication">Information & Communication</option>
                                                        <option className="text-gray-900" value="super_admin">Super Admin</option>
                                                    </select>
                                                </td>
                                                <td className="px-4 py-3 text-gray-600">{new Date(user.created_at).toLocaleString()}</td>
                                                <td className="px-4 py-3">
                                                    {(!pendingDivisionSelections[user.id] && !user.division) && (
                                                        <p className="text-xs text-amber-700 mb-2">Select division before approval.</p>
                                                    )}
                                                    <div className="flex items-center gap-2">
                                                        <button
                                                            onClick={() => approvePendingPortalUser(user)}
                                                            disabled={approvalWorkingId === user.id || deletePendingWorkingId === user.id || !(pendingDivisionSelections[user.id] || user.division)}
                                                            className="bg-[#1e6508] text-white px-3 py-2 rounded-lg hover:bg-[#154a06] disabled:opacity-60"
                                                        >
                                                            {approvalWorkingId === user.id ? "Approving..." : "Approve and Notify"}
                                                        </button>
                                                        <button
                                                            onClick={() => deletePendingPortalUser(user)}
                                                            disabled={approvalWorkingId === user.id || deletePendingWorkingId === user.id}
                                                            className="bg-red-600 text-white px-3 py-2 rounded-lg hover:bg-red-700 disabled:opacity-60"
                                                        >
                                                            {deletePendingWorkingId === user.id ? "Deleting..." : "Delete"}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    {/* Tabs */}
                    {hasSuperAccess && <div className="mb-4 flex gap-2">
                        <button
                            onClick={() => {
                                setActiveTab("academic");
                                setCurrentPage(1);
                            }}
                            className={`px-4 py-2 rounded-lg font-medium ${activeTab === "academic"
                                ? "bg-[#1e6508] text-white"
                                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                }`}
                        >
                            Academic Employees
                        </button>
                        <button
                            onClick={() => {
                                setActiveTab("non-academic");
                                setCurrentPage(1);
                            }}
                            className={`px-4 py-2 rounded-lg font-medium ${activeTab === "non-academic"
                                ? "bg-[#1e6508] text-white"
                                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                }`}
                        >
                            Non-Academic Employees
                        </button>
                    </div>}

                        {/* Expiring Docs Banner */}
                        {expiringDocsLoaded && expiringDocs.length > 0 && (
                            <div className="mb-4 p-4 bg-amber-50 border border-amber-300 rounded-xl flex items-start gap-3">
                                <span className="text-amber-500 text-lg">⚠️</span>
                                <div>
                                    <p className="text-sm font-semibold text-amber-800">
                                        {expiringDocs.length} employee document{expiringDocs.length > 1 ? "s" : ""} expiring within 30 days
                                    </p>
                                    <p className="text-xs text-amber-700 mt-0.5">
                                        {expiringDocs.slice(0, 3).map((d: any) => d.employee_name || d.employee_id).join(", ")}
                                        {expiringDocs.length > 3 ? ` and ${expiringDocs.length - 3} more…` : ""}
                                    </p>
                                </div>
                            </div>
                        )}

                    {/* Filters */}
                    <div className="bg-white rounded-xl shadow-sm p-6 mb-6 hover:shadow-md transition-all duration-300 animate-fade-in">
                        {duplicateCount > 0 && (
                            <div className="mb-4 p-3 bg-yellow-100 border border-yellow-400 rounded-lg">
                                <p className="text-sm font-medium text-yellow-800">
                                    ⚠️ Data Quality: {duplicateCount} potential duplicate values found across CLSU email, CLSU2 email, or phone.
                                </p>
                            </div>
                        )}
                        {/* Search */}
                        <div className="mb-6">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <input
                                    type="text"
                                    placeholder="Search by name, email, phone, division, program, or school..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Division</label>
                                <select
                                    value={divisionFilter}
                                    onChange={(e) => setDivisionFilter(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                                >
                                    <option value="all">All divisions</option>
                                    {divisionOptions.map((division) => (
                                        <option key={division} value={division}>{division}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Status</label>
                                <select
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                                >
                                    <option value="all">All statuses</option>
                                    <option value="active">Active</option>
                                    <option value="study-leave">On Study Leave</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Sort by</label>
                                <select
                                    value={sortKey}
                                    onChange={(e) => setSortKey(e.target.value as "name" | "division" | "status" | "created_at")}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                                >
                                    <option value="created_at">Date added</option>
                                    <option value="name">Name</option>
                                    <option value="division">Division</option>
                                    <option value="status">Status</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">View</label>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setViewType("grid")}
                                        className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium ${viewType === "grid" ? "bg-[#1e6508] text-white" : "bg-gray-100 text-gray-700"}`}
                                    >
                                        Grid
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setViewType("table")}
                                        className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium ${viewType === "table" ? "bg-[#1e6508] text-white" : "bg-gray-100 text-gray-700"}`}
                                    >
                                        Table
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center justify-between text-sm text-gray-500">
                            <button
                                type="button"
                                onClick={() => setSortDirection(sortDirection === "asc" ? "desc" : "asc")}
                                className="inline-flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg hover:bg-gray-50"
                            >
                                <ArrowUpDown className="w-4 h-4" />
                                {sortDirection === "asc" ? "Ascending" : "Descending"}
                            </button>
                            <button
                                type="button"
                                onClick={downloadCsvTemplate}
                                className="text-[#1e6508] hover:text-[#2a8f0c] font-medium"
                            >
                                Download CSV template
                            </button>
                        </div>

                        <div className="text-sm text-gray-500">
                            Search by name, CLSU email, CLSU2 email, phone, division, program, or school.
                        </div>
                    </div>

                        {/* Bulk Actions Bar */}
                        {hasSuperAccess && selectedIds.size > 0 && (
                            <div className="mb-3 flex items-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                <span className="text-sm font-semibold text-blue-800">{selectedIds.size} selected</span>
                                <button
                                    onClick={() => handleBulkStatus(true)}
                                    disabled={bulkUpdating}
                                    className="px-4 py-1.5 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 disabled:opacity-50"
                                >
                                    Set Active
                                </button>
                                <button
                                    onClick={() => handleBulkStatus(false)}
                                    disabled={bulkUpdating}
                                    className="px-4 py-1.5 bg-gray-500 text-white text-sm font-semibold rounded-lg hover:bg-gray-600 disabled:opacity-50"
                                >
                                    Set Inactive
                                </button>
                                <button
                                    onClick={() => setSelectedIds(new Set())}
                                    className="text-sm text-gray-500 hover:text-gray-700 underline"
                                >
                                    Clear
                                </button>
                            </div>
                        )}

                    {/* Employees Grid/Table */}
                    {viewType === "grid" ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {getPaginatedMembers().map((member, index) => (
                                <div
                                    key={member.id}
                                    className="bg-white rounded-xl shadow-sm p-6 hover:shadow-lg transition-all duration-300 hover:scale-105 animate-fade-in group"
                                    style={{ animationDelay: `${index * 100}ms` }}
                                >
                                    <div className="flex items-center gap-4 mb-4">
                                        <div className="w-16 h-16 rounded-full flex items-center justify-center shadow-md group-hover:shadow-lg transition-all duration-200 overflow-hidden">
                                            {member.avatar_url ? (
                                                <img
                                                    src={member.avatar_url}
                                                    alt={member.full_name}
                                                    className="w-full h-full object-cover"
                                                    onError={(e) => {
                                                        e.currentTarget.style.display = 'none';
                                                        const nextElement = e.currentTarget.nextElementSibling as HTMLElement;
                                                        if (nextElement) {
                                                            nextElement.style.display = 'flex';
                                                        }
                                                    }}
                                                />
                                            ) : null}
                                            <div
                                                className={`w-full h-full bg-gradient-to-br from-[#1e6508] to-[#fbd502] rounded-full flex items-center justify-center ${member.avatar_url ? 'hidden' : 'flex'}`}
                                            >
                                                <span className="text-white font-bold text-xl">
                                                    {member.full_name.charAt(0).toUpperCase()}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="font-bold text-gray-900 group-hover:text-[#1e6508] transition-colors duration-200">
                                                {member.full_name}
                                            </h3>
                                            <div className="flex flex-wrap gap-2 mt-1">
                                                <span className="inline-block px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                                                    {member.division}
                                                </span>
                                                {!member.is_active && (
                                                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-medium">
                                                        <GraduationCap className="w-3 h-3" />
                                                        On Study Leave
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-2 mb-4">
                                        <div className="flex items-center gap-2 text-sm text-gray-600">
                                            <Mail className="w-4 h-4" />
                                            <span className="truncate">{member.clsu_email}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-sm text-gray-600">
                                            <Mail className="w-4 h-4" />
                                            <span className="truncate">{member.clsu2_email}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-sm text-gray-600">
                                            <Phone className="w-4 h-4" />
                                            <span>{member.phone}</span>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-2 mb-4 text-xs">
                                        {member.pds_url && (
                                            <a
                                                href={member.pds_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="px-2 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                                            >
                                                PDS
                                            </a>
                                        )}
                                        {member.cv_url && (
                                            <a
                                                href={member.cv_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="px-2 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                                            >
                                                CV
                                            </a>
                                        )}
                                        {activeTab === "academic" && (member as AcademicEmployee).faculty_workload_url && (
                                            <a
                                                href={(member as AcademicEmployee).faculty_workload_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="px-2 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                                            >
                                                Workload
                                            </a>
                                        )}
                                        {member.study_leave_doc_url && (
                                            <a
                                                href={member.study_leave_doc_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="px-2 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                                            >
                                                Study Leave Doc
                                            </a>
                                        )}
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <span
                                            className={`px-3 py-1 rounded-full text-xs font-medium ${member.is_active
                                                ? "bg-green-100 text-green-700"
                                                : "bg-gray-100 text-gray-700"
                                                }`}
                                        >
                                            {member.is_active ? "Active" : "Inactive"}
                                        </span>
                                        {!member.is_active && (
                                            <span className="px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-700">
                                                IDP: {member.idp_program || "In Progress"}
                                            </span>
                                        )}
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => openProfileModal(member)}
                                                className="text-gray-600 hover:text-gray-800 transition-colors p-1 hover:bg-gray-100 rounded"
                                            >
                                                <Eye className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => openModal(member, activeTab)}
                                                className="text-blue-600 hover:text-blue-800 transition-colors p-1 hover:bg-blue-50 rounded"
                                            >
                                                <Edit2 className="w-4 h-4" />
                                            </button>
                                            {hasSuperAccess && (
                                                <button
                                                    onClick={() => handleDelete(member.id, activeTab)}
                                                    className="text-red-600 hover:text-red-800 transition-colors p-1 hover:bg-red-50 rounded"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="min-w-full text-sm">
                                    <thead className="bg-gray-50 text-gray-600">
                                        <tr>
                                            {hasSuperAccess && <th className="px-4 py-3 w-8">
                                                <input
                                                    type="checkbox"
                                                    checked={getPaginatedMembers().length > 0 && getPaginatedMembers().every(m => selectedIds.has(m.id))}
                                                    onChange={() => toggleSelectAll(getPaginatedMembers())}
                                                    className="rounded"
                                                />
                                            </th>}
                                            <th className="text-left px-4 py-3">Name</th>
                                            <th className="text-left px-4 py-3">Division</th>
                                            <th className="text-left px-4 py-3">Status</th>
                                            <th className="text-left px-4 py-3">Email</th>
                                            <th className="text-left px-4 py-3">Phone</th>
                                            <th className="text-left px-4 py-3">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {getPaginatedMembers().map((member) => (
                                            <tr key={member.id} className="border-t">
                                                {hasSuperAccess && <td className="px-4 py-3 w-8">
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedIds.has(member.id)}
                                                        onChange={() => toggleSelectId(member.id)}
                                                        className="rounded"
                                                    />
                                                </td>}
                                                <td className="px-4 py-3 font-medium text-gray-900">{member.full_name}</td>
                                                <td className="px-4 py-3 text-gray-600">{member.division}</td>
                                                <td className="px-4 py-3">
                                                    <span
                                                        className={`px-2 py-1 rounded-full text-xs font-medium ${member.is_active
                                                            ? "bg-green-100 text-green-700"
                                                            : "bg-gray-100 text-gray-700"
                                                            }`}
                                                    >
                                                        {member.is_active ? "Active" : "Inactive"}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-gray-600">{member.clsu_email}</td>
                                                <td className="px-4 py-3 text-gray-600">{member.phone}</td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-2">
                                                        <button
                                                            onClick={() => openProfileModal(member)}
                                                            className="text-gray-600 hover:text-gray-800 transition-colors p-1 hover:bg-gray-100 rounded"
                                                        >
                                                            <Eye className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => openModal(member, activeTab)}
                                                            className="text-blue-600 hover:text-blue-800 transition-colors p-1 hover:bg-blue-50 rounded"
                                                        >
                                                            <Edit2 className="w-4 h-4" />
                                                        </button>
                                                        {hasSuperAccess && (
                                                            <button
                                                                onClick={() => handleDelete(member.id, activeTab)}
                                                                className="text-red-600 hover:text-red-800 transition-colors p-1 hover:bg-red-50 rounded"
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {activeList.length === 0 && (
                        <div className="col-span-full text-center py-12 text-gray-500">
                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Search className="w-8 h-8 text-gray-400" />
                            </div>
                            <p className="text-lg font-medium">No employees found</p>
                            <p className="text-sm">Try adjusting your search or filters</p>
                        </div>
                    )}

                    {/* Pagination */}
                    {activeList.length > 0 && (
                        <div className="col-span-full">
                            <Pagination
                                currentPage={currentPage}
                                totalPages={totalPages}
                                onPageChange={setCurrentPage}
                                itemsPerPage={itemsPerPage}
                                totalItems={activeList.length}
                            />
                        </div>
                    )}
                </main>

                <Footer />
            </div>

            {/* Add/Edit Modal */}
            {showModal && (
                <div
                    className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            closeModal();
                        }
                    }}
                >
                    <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-fade-in transform scale-95 group-hover:scale-100 transition-all duration-300">
                        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
                            <h3 className="text-xl font-bold text-gray-900">
                                {editingMember
                                    ? `Edit ${activeTab === "academic" ? "Academic" : "Non-Academic"} Employee`
                                    : `Add New ${activeTab === "academic" ? "Academic" : "Non-Academic"} Employee`}
                            </h3>
                            <button
                                onClick={closeModal}
                                className="text-gray-500 hover:text-gray-700 text-2xl"
                            >
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Full Name <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.full_name}
                                        onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Division <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        required
                                        value={formData.division}
                                        onChange={(e) => setFormData({ ...formData, division: e.target.value })}
                                        disabled={!hasSuperAccess}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                    >
                                        <option value="">Select division</option>
                                        {divisionOptions.map((division) => (
                                            <option key={division} value={division}>
                                                {division}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        CLSU Email <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="email"
                                        required
                                        value={formData.clsu_email}
                                        onChange={(e) => setFormData({ ...formData, clsu_email: e.target.value })}
                                        className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 text-gray-900 ${!isValidEmail(formData.clsu_email) && formData.clsu_email ? "border-red-400 focus:ring-red-400" : "border-gray-300 focus:ring-[#1e6508]"}`}
                                    />
                                    {!isValidEmail(formData.clsu_email) && formData.clsu_email && (
                                        <p className="text-xs text-red-500 mt-1">Enter a valid CLSU email.</p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        CLSU2 Email <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="email"
                                        required
                                        value={formData.clsu2_email}
                                        onChange={(e) => setFormData({ ...formData, clsu2_email: e.target.value })}
                                        className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 text-gray-900 ${!isValidEmail(formData.clsu2_email) && formData.clsu2_email ? "border-red-400 focus:ring-red-400" : "border-gray-300 focus:ring-[#1e6508]"}`}
                                    />
                                    {!isValidEmail(formData.clsu2_email) && formData.clsu2_email && (
                                        <p className="text-xs text-red-500 mt-1">Enter a valid CLSU2 email.</p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Phone
                                    </label>
                                    <input
                                        type="tel"
                                        value={formData.phone}
                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        {activeTab === "academic" ? "Active as Faculty" : "Active Employee"}
                                    </label>
                                    <select
                                        value={formData.is_active ? "active" : "inactive"}
                                        onChange={(e) => setFormData({ ...formData, is_active: e.target.value === "active" })}
                                        disabled={!hasSuperAccess}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                    >
                                        <option value="active">Active</option>
                                        <option value="inactive">Inactive (Study Leave)</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Avatar Upload
                                    </label>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        disabled={uploadingField === "avatar"}
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                                handleDriveUpload("avatar", file);
                                            }
                                        }}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                    />
                                    <p className="text-xs text-gray-500 mt-1">Images only, up to 5MB.</p>
                                    {formData.avatar_url && (
                                        <a
                                            href={formData.avatar_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-xs text-blue-600 hover:text-blue-800"
                                        >
                                            View current avatar
                                        </a>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        PDS Upload (PDF)
                                    </label>
                                    <input
                                        type="file"
                                        accept="application/pdf,.pdf"
                                        disabled={uploadingField === "pds"}
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                                handleDriveUpload("pds", file);
                                            }
                                        }}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                    />
                                    <p className="text-xs text-gray-500 mt-1">PDF only, up to 50MB.</p>
                                    {formData.pds_url && (
                                        <a
                                            href={formData.pds_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-xs text-blue-600 hover:text-blue-800"
                                        >
                                            View current PDS
                                        </a>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Curriculum Vitae Upload (PDF)
                                    </label>
                                    <input
                                        type="file"
                                        accept="application/pdf,.pdf"
                                        disabled={uploadingField === "cv"}
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                                handleDriveUpload("cv", file);
                                            }
                                        }}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                    />
                                    <p className="text-xs text-gray-500 mt-1">PDF only, up to 50MB.</p>
                                    {formData.cv_url && (
                                        <a
                                            href={formData.cv_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-xs text-blue-600 hover:text-blue-800"
                                        >
                                            View current CV
                                        </a>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Study Leave Document Upload (PDF)
                                    </label>
                                    <input
                                        type="file"
                                        accept="application/pdf,.pdf"
                                        disabled={uploadingField === "study_leave"}
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                                handleDriveUpload("study_leave", file);
                                            }
                                        }}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                    />
                                    <p className="text-xs text-gray-500 mt-1">PDF only, up to 50MB.</p>
                                    {formData.study_leave_doc_url && (
                                        <a
                                            href={formData.study_leave_doc_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-xs text-blue-600 hover:text-blue-800"
                                        >
                                            View current study leave document
                                        </a>
                                    )}
                                </div>
                            </div>

                            {activeTab === "academic" && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Faculty Workload Upload (PDF)
                                    </label>
                                    <input
                                        type="file"
                                        accept="application/pdf,.pdf"
                                        disabled={uploadingField === "workload"}
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                                handleDriveUpload("workload", file);
                                            }
                                        }}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                    />
                                    <p className="text-xs text-gray-500 mt-1">PDF only, up to 50MB.</p>
                                    {formData.faculty_workload_url && (
                                        <a
                                            href={formData.faculty_workload_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-xs text-blue-600 hover:text-blue-800"
                                        >
                                            View current workload
                                        </a>
                                    )}
                                </div>
                            )}

                            <div className="border-t pt-4">
                                <h4 className="text-sm font-semibold text-gray-900 mb-3">Individual Development Plan (IDP)</h4>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Program / Course
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.idp_program}
                                            onChange={(e) => setFormData({ ...formData, idp_program: e.target.value })}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            School / Institution
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.idp_school}
                                            onChange={(e) => setFormData({ ...formData, idp_school: e.target.value })}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4 mt-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Start Date
                                        </label>
                                        <input
                                            type="date"
                                            value={formData.idp_start_date}
                                            onChange={(e) => setFormData({ ...formData, idp_start_date: e.target.value })}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            End Date
                                        </label>
                                        <input
                                            type="date"
                                            value={formData.idp_end_date}
                                            onChange={(e) => setFormData({ ...formData, idp_end_date: e.target.value })}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                        />
                                    </div>
                                </div>

                                <div className="mt-4">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Remarks
                                    </label>
                                    <textarea
                                        rows={3}
                                        value={formData.idp_remarks}
                                        onChange={(e) => setFormData({ ...formData, idp_remarks: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                    />
                                </div>
                            </div>

                            <div className="flex gap-4 pt-4">
                                <button
                                    type="submit"
                                    disabled={uploadingField !== null}
                                    className="flex-1 py-3 bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] text-white font-semibold rounded-lg hover:shadow-lg transition-all disabled:opacity-60"
                                >
                                    {uploadingField ? "Uploading..." : editingMember ? "Update Member" : "Add Member"}
                                </button>
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="flex-1 py-3 border-2 border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-all"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Invite Employee Modal */}
            {showInviteModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl shadow-xl p-8 max-w-md w-full mx-4 animate-[slideUp_0.3s_ease-out]">
                        <h2 className="text-2xl font-bold text-gray-900 mb-1">Invite Employee</h2>
                        <p className="text-gray-600 text-sm mb-6">Send a magic link sign-in invitation to a new employee.</p>

                        <form onSubmit={handleInviteEmployee} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
                                <input
                                    type="email"
                                    value={inviteFormData.email}
                                    onChange={(e) => setInviteFormData({ ...inviteFormData, email: e.target.value })}
                                    placeholder="employee@clsu.edu.ph"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Full Name (Optional)</label>
                                <input
                                    type="text"
                                    value={inviteFormData.fullName}
                                    onChange={(e) => setInviteFormData({ ...inviteFormData, fullName: e.target.value })}
                                    placeholder="Employee Name"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Employee Type (Optional)</label>
                                <select
                                    value={inviteFormData.employeeType}
                                    onChange={(e) => setInviteFormData({ ...inviteFormData, employeeType: e.target.value as "faculty" | "staff" })}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                                >
                                    <option value="faculty">Faculty</option>
                                    <option value="staff">Staff</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Division (Optional)</label>
                                <select
                                    value={inviteFormData.division}
                                    onChange={(e) => setInviteFormData({ ...inviteFormData, division: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                                >
                                    <option value="">Select a division</option>
                                    {divisionOptions.map((div) => (
                                        <option key={div} value={div}>{div}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
                                <p className="font-medium mb-1">How it works:</p>
                                <ul className="list-disc list-inside space-y-1 text-xs">
                                    <li>Employee receives a sign-in link via email</li>
                                    <li>They click the link and are authenticated</li>
                                    <li>Account starts in "pending" status until approved</li>
                                    <li>After approval, they can access the dashboard</li>
                                </ul>
                            </div>

                            <div className="flex gap-3 pt-4">
                                <button
                                    type="submit"
                                    disabled={inviteSending}
                                    className="flex-1 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-all disabled:opacity-60"
                                >
                                    {inviteSending ? "Sending..." : "Send Invitation"}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowInviteModal(false)}
                                    className="flex-1 py-3 border-2 border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-all"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Toast Container */}
            <ToastContainer toasts={toasts} onClose={removeToast} />

            {/* Confirm Dialog */}
            <ConfirmDialog
                isOpen={showConfirmDialog}
                title="Delete Employee"
                message="Are you sure you want to delete this employee? This action cannot be undone."
                confirmText="Delete"
                cancelText="Cancel"
                onConfirm={confirmDelete}
                onCancel={() => {
                    setShowConfirmDialog(false);
                    setMemberToDelete(null);
                    setMemberTypeToDelete(null);
                }}
                type="danger"
            />

            {/* Profile Modal */}
            {showProfileModal && profileMember && (
                <div
                    className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) {
                            setShowProfileModal(false);
                            setProfileMember(null);
                        }
                    }}
                >
                    <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
                            <div>
                                <h3 className="text-xl font-bold text-gray-900">{profileMember.full_name}</h3>
                                <p className="text-sm text-gray-500">{profileMember.division}</p>
                            </div>
                            <button
                                onClick={() => {
                                    setShowProfileModal(false);
                                    setProfileMember(null);
                                }}
                                className="text-gray-500 hover:text-gray-700 text-2xl"
                            >
                                ×
                            </button>
                        </div>
                        <div className="p-6 space-y-4 text-sm text-gray-700">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-xs text-gray-500">CLSU Email</p>
                                    <p className="font-medium">{profileMember.clsu_email}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500">CLSU2 Email</p>
                                    <p className="font-medium">{profileMember.clsu2_email}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500">Phone</p>
                                    <p className="font-medium">{profileMember.phone || "N/A"}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500">Status</p>
                                    <p className="font-medium">{profileMember.is_active ? "Active" : "On Study Leave"}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-xs text-gray-500">PDS</p>
                                    {profileMember.pds_url ? (
                                        <a
                                            href={profileMember.pds_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-blue-600 hover:text-blue-800"
                                        >
                                            Open PDS
                                        </a>
                                    ) : (
                                        <p>N/A</p>
                                    )}
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500">CV</p>
                                    {profileMember.cv_url ? (
                                        <a
                                            href={profileMember.cv_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-blue-600 hover:text-blue-800"
                                        >
                                            Open CV
                                        </a>
                                    ) : (
                                        <p>N/A</p>
                                    )}
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500">Study Leave Document</p>
                                    {profileMember.study_leave_doc_url ? (
                                        <a
                                            href={profileMember.study_leave_doc_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-blue-600 hover:text-blue-800"
                                        >
                                            Open Document
                                        </a>
                                    ) : (
                                        <p>N/A</p>
                                    )}
                                </div>
                                {activeTab === "academic" && (profileMember as AcademicEmployee).faculty_workload_url && (
                                    <div>
                                        <p className="text-xs text-gray-500">Faculty Workload</p>
                                        <a
                                            href={(profileMember as AcademicEmployee).faculty_workload_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-blue-600 hover:text-blue-800"
                                        >
                                            Open Workload
                                        </a>
                                    </div>
                                )}
                            </div>

                            <div className="border-t pt-4">
                                <p className="text-xs text-gray-500">IDP Program / School</p>
                                <p className="font-medium">{profileMember.idp_program || "N/A"} {profileMember.idp_school ? `- ${profileMember.idp_school}` : ""}</p>
                                <p className="text-xs text-gray-500 mt-2">IDP Dates</p>
                                <p className="font-medium">{formatDate(profileMember.idp_start_date)} - {formatDate(profileMember.idp_end_date)}</p>
                                <p className="text-xs text-gray-500 mt-2">Remarks</p>
                                <p className="font-medium">{profileMember.idp_remarks || "N/A"}</p>
                            </div>

                            <div className="border-t pt-4 grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-xs text-gray-500">Created At</p>
                                    <p className="font-medium">{formatDate(profileMember.created_at)}</p>
                                    <p className="text-xs text-gray-500 mt-2">Created By</p>
                                    <p className="font-medium">{profileMember.created_by || "N/A"}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500">Last Updated</p>
                                    <p className="font-medium">{formatDate(profileMember.updated_at)}</p>
                                    <p className="text-xs text-gray-500 mt-2">Updated By</p>
                                    <p className="font-medium">{profileMember.updated_by || "N/A"}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
