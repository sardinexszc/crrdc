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

import { useCallback, useEffect, useState } from "react";
import { Plus, Edit2, Trash2, Search, Mail, Phone, Download, GraduationCap } from "lucide-react";
import { supabase } from "@/utils/supabase/client";
import Sidebar from "../components/common/sidebar";
import Header from "../components/common/header";
import Footer from "../components/common/footer";
import Pagination from "@/components/ui/Pagination";
import { useToast } from "@/utils/hooks/use-toast";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { exportToExcel, exportToPDF, findDuplicates } from "@/utils/exportData";

interface BaseEmployee {
    id: string;
    full_name: string;
    clsu_email: string;
    clsu2_email: string;
    phone: string;
    avatar_url: string;
    division: string;
    is_active: boolean;
    pds_url: string;
    cv_url: string;
    study_leave_doc_url: string;
    idp_program: string;
    idp_school: string;
    idp_start_date: string;
    idp_end_date: string;
    idp_remarks: string;
    created_at: string;
}

interface AcademicEmployee extends BaseEmployee {
    faculty_workload_url: string;
}

type NonAcademicEmployee = BaseEmployee;

export default function FacultiesStaffPage() {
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
    const [memberTypeToDelete, setMemberTypeToDelete] = useState<"academic" | "non-academic" | null>(null);
    const [showExportMenu, setShowExportMenu] = useState(false);
    const [duplicateCount, setDuplicateCount] = useState(0);
    const { toasts, showToast, removeToast } = useToast();

    const divisionOptions = [
        "Crop Management Division",
        "Farm Resources and Post-Harvest Division",
        "Information and Communication Division",
        "Plant Breeding and Genetic Resources Division",
    ];

    const [formData, setFormData] = useState({
        full_name: "",
        clsu_email: "",
        clsu2_email: "",
        phone: "",
        avatar_url: "",
        division: "",
        is_active: true,
        pds_url: "",
        cv_url: "",
        study_leave_doc_url: "",
        idp_program: "",
        idp_school: "",
        idp_start_date: "",
        idp_end_date: "",
        idp_remarks: "",
        faculty_workload_url: "",
    });

    const fetchAcademicEmployees = async () => {
        try {
            const { data, error } = await supabase
                .from("academic_employees")
                .select("*")
                .order("created_at", { ascending: false });

            if (error) throw error;
            setAcademicEmployees(data || []);
        } catch (error) {
            console.error("Error fetching academic employees:", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchNonAcademicEmployees = async () => {
        try {
            const { data, error } = await supabase
                .from("non_academic_employees")
                .select("*")
                .order("created_at", { ascending: false });

            if (error) throw error;
            setNonAcademicEmployees(data || []);
        } catch (error) {
            console.error("Error fetching non-academic employees:", error);
        } finally {
            setLoading(false);
        }
    };

    const filterEmployees = useCallback(() => {
        const normalize = (value: string) => value.toLowerCase();
        const matchesSearch = (m: BaseEmployee) => {
            const term = searchTerm.toLowerCase();
            return (
                normalize(m.full_name).includes(term) ||
                normalize(m.division).includes(term) ||
                normalize(m.clsu_email).includes(term) ||
                normalize(m.clsu2_email).includes(term) ||
                normalize(m.phone).includes(term)
            );
        };

        if (!searchTerm) {
            setFilteredAcademic(academicEmployees);
            setFilteredNonAcademic(nonAcademicEmployees);
            return;
        }

        setFilteredAcademic(academicEmployees.filter((m) => matchesSearch(m)));
        setFilteredNonAcademic(nonAcademicEmployees.filter((m) => matchesSearch(m)));
    }, [academicEmployees, nonAcademicEmployees, searchTerm]);

    useEffect(() => {
        fetchAcademicEmployees();
        fetchNonAcademicEmployees();
    }, []);

    useEffect(() => {
        filterEmployees();
    }, [filterEmployees]);

    // Check and count duplicates (by CLSU email)
    useEffect(() => {
        const { duplicates: academicDupes } = findDuplicates(academicEmployees, ["clsu_email"]);
        const { duplicates: nonAcademicDupes } = findDuplicates(nonAcademicEmployees, ["clsu_email"]);
        setDuplicateCount(academicDupes.length + nonAcademicDupes.length);
    }, [academicEmployees, nonAcademicEmployees]);

    // Reset to first page when search changes
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm]);

    const activeList = activeTab === "academic" ? filteredAcademic : filteredNonAcademic;

    // Get paginated members
    const getPaginatedMembers = () => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        return activeList.slice(startIndex, endIndex);
    };

    const totalPages = Math.ceil(activeList.length / itemsPerPage);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Validate required fields
        if (!formData.full_name.trim() || !formData.clsu_email.trim() || !formData.clsu2_email.trim() || !formData.division.trim()) {
            showToast("Please fill in all required fields", "error");
            return;
        }

        try {
            // Check if user is authenticated
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                throw new Error("User not authenticated");
            }
            console.log("User authenticated:", user.email);

            // Test database connection
            const tableName = activeTab === "academic" ? "academic_employees" : "non_academic_employees";
            const { error: testError } = await supabase
                .from(tableName)
                .select("id")
                .limit(1);

            if (testError) {
                console.error("Database connection test failed:", testError);
                throw new Error(`Database connection failed: ${testError.message}`);
            }
            console.log("Database connection test passed");

            if (editingMember) {
                const updateData = {
                    full_name: formData.full_name.trim(),
                    clsu_email: formData.clsu_email.trim(),
                    clsu2_email: formData.clsu2_email.trim(),
                    phone: formData.phone.trim(),
                    avatar_url: formData.avatar_url.trim(),
                    division: formData.division.trim(),
                    is_active: formData.is_active,
                    pds_url: formData.pds_url.trim(),
                    cv_url: formData.cv_url.trim(),
                    study_leave_doc_url: formData.study_leave_doc_url.trim(),
                    idp_program: formData.idp_program.trim(),
                    idp_school: formData.idp_school.trim(),
                    idp_start_date: formData.idp_start_date || null,
                    idp_end_date: formData.idp_end_date || null,
                    idp_remarks: formData.idp_remarks.trim(),
                    ...(activeTab === "academic"
                        ? { faculty_workload_url: formData.faculty_workload_url.trim() }
                        : {}),
                };

                console.log("Updating employee with data:", updateData);

                const { error } = await supabase
                    .from(tableName)
                    .update(updateData)
                    .eq("id", editingMember.id);

                if (error) throw error;
            } else {
                const insertData = {
                    full_name: formData.full_name.trim(),
                    clsu_email: formData.clsu_email.trim(),
                    clsu2_email: formData.clsu2_email.trim(),
                    phone: formData.phone.trim(),
                    avatar_url: formData.avatar_url.trim(),
                    division: formData.division.trim(),
                    is_active: formData.is_active,
                    pds_url: formData.pds_url.trim(),
                    cv_url: formData.cv_url.trim(),
                    study_leave_doc_url: formData.study_leave_doc_url.trim(),
                    idp_program: formData.idp_program.trim(),
                    idp_school: formData.idp_school.trim(),
                    idp_start_date: formData.idp_start_date || null,
                    idp_end_date: formData.idp_end_date || null,
                    idp_remarks: formData.idp_remarks.trim(),
                    ...(activeTab === "academic"
                        ? { faculty_workload_url: formData.faculty_workload_url.trim() }
                        : {}),
                };

                console.log("Inserting employee with data:", insertData);

                const { error } = await supabase.from(tableName).insert(insertData);

                if (error) throw error;
            }

            await fetchAcademicEmployees();
            await fetchNonAcademicEmployees();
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
        setMemberToDelete(id);
        setMemberTypeToDelete(type);
        setShowConfirmDialog(true);
    };

    const confirmDelete = async () => {
        if (!memberToDelete || !memberTypeToDelete) return;

        try {
            const tableName = memberTypeToDelete === "academic" ? "academic_employees" : "non_academic_employees";
            const { error } = await supabase.from(tableName).delete().eq("id", memberToDelete);

            if (error) throw error;
            await fetchAcademicEmployees();
            await fetchNonAcademicEmployees();
            showToast("Employee deleted successfully!", "success");
        } catch (error: any) {
            console.error("Error deleting employee:", error);
            const errorMessage = error?.message || error?.error_description || "Unknown error occurred";
            showToast(`Error deleting employee: ${errorMessage}`, "error");
        } finally {
            setShowConfirmDialog(false);
            setMemberToDelete(null);
            setMemberTypeToDelete(null);
        }
    };

    const openModal = (member?: AcademicEmployee | NonAcademicEmployee, type: "academic" | "non-academic" = activeTab) => {
        setActiveTab(type);
        if (member) {
            setEditingMember(member);
            setFormData({
                full_name: member.full_name || "",
                clsu_email: member.clsu_email || "",
                clsu2_email: member.clsu2_email || "",
                phone: member.phone || "",
                avatar_url: member.avatar_url || "",
                division: member.division || "",
                is_active: member.is_active ?? true,
                pds_url: member.pds_url || "",
                cv_url: member.cv_url || "",
                study_leave_doc_url: member.study_leave_doc_url || "",
                idp_program: member.idp_program || "",
                idp_school: member.idp_school || "",
                idp_start_date: member.idp_start_date || "",
                idp_end_date: member.idp_end_date || "",
                idp_remarks: member.idp_remarks || "",
                faculty_workload_url: "faculty_workload_url" in member ? member.faculty_workload_url || "" : "",
            });
        } else {
            setEditingMember(null);
            setFormData({
                full_name: "",
                clsu_email: "",
                clsu2_email: "",
                phone: "",
                avatar_url: "",
                division: "",
                is_active: true,
                pds_url: "",
                cv_url: "",
                study_leave_doc_url: "",
                idp_program: "",
                idp_school: "",
                idp_start_date: "",
                idp_end_date: "",
                idp_remarks: "",
                faculty_workload_url: "",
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
        }));
    };

    const handleExport = (format: "excel" | "pdf") => {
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

    const closeModal = () => {
        setShowModal(false);
        setEditingMember(null);
    };

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-16 w-16 border-4 border-[#1e6508] border-t-transparent mx-auto mb-4"></div>
                    <p className="text-gray-600 font-medium">Loading employees...</p>
                </div>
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
                                Faculties & Staff
                            </h1>
                            <p className="text-gray-600">Manage academic and non-academic employees</p>
                        </div>
                        <div className="flex gap-2">
                            <div className="relative">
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
                            </div>
                            <button
                                onClick={() => openModal()}
                                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] text-white rounded-lg hover:shadow-lg transition-all duration-200 hover:scale-105 group"
                            >
                                <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-200" />
                                Add Member
                            </button>
                        </div>
                    </div>

                    {/* Tabs */}
                    <div className="mb-4 flex gap-2">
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
                    </div>

                    {/* Filters */}
                    <div className="bg-white rounded-xl shadow-sm p-6 mb-6 hover:shadow-md transition-all duration-300 animate-fade-in">
                        {duplicateCount > 0 && (
                            <div className="mb-4 p-3 bg-yellow-100 border border-yellow-400 rounded-lg">
                                <p className="text-sm font-medium text-yellow-800">
                                    ⚠️ Data Quality: {duplicateCount} potential duplicate CLSU email{duplicateCount !== 1 ? "s" : ""} detected.
                                </p>
                            </div>
                        )}
                        {/* Search */}
                        <div className="mb-6">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <input
                                    type="text"
                                    placeholder="Search by name, email, phone, or division..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                />
                            </div>
                        </div>

                        <div className="text-sm text-gray-500">
                            Search by name, CLSU email, CLSU2 email, phone, or division.
                        </div>
                    </div>

                    {/* Employees Grid */}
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
                                                    // Fallback to initials if image fails to load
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
                                            onClick={() => openModal(member, activeTab)}
                                            className="text-blue-600 hover:text-blue-800 transition-colors p-1 hover:bg-blue-50 rounded"
                                        >
                                            <Edit2 className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(member.id, activeTab)}
                                            className="text-red-600 hover:text-red-800 transition-colors p-1 hover:bg-red-50 rounded"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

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
                                        Full Name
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
                                        Division
                                    </label>
                                    <select
                                        required
                                        value={formData.division}
                                        onChange={(e) => setFormData({ ...formData, division: e.target.value })}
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
                                        CLSU Email
                                    </label>
                                    <input
                                        type="email"
                                        required
                                        value={formData.clsu_email}
                                        onChange={(e) => setFormData({ ...formData, clsu_email: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        CLSU2 Email
                                    </label>
                                    <input
                                        type="email"
                                        required
                                        value={formData.clsu2_email}
                                        onChange={(e) => setFormData({ ...formData, clsu2_email: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                    />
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
                                        Avatar URL
                                    </label>
                                    <input
                                        type="url"
                                        value={formData.avatar_url}
                                        onChange={(e) => setFormData({ ...formData, avatar_url: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        PDS URL
                                    </label>
                                    <input
                                        type="url"
                                        value={formData.pds_url}
                                        onChange={(e) => setFormData({ ...formData, pds_url: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Curriculum Vitae URL
                                    </label>
                                    <input
                                        type="url"
                                        value={formData.cv_url}
                                        onChange={(e) => setFormData({ ...formData, cv_url: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Study Leave Document URL
                                    </label>
                                    <input
                                        type="url"
                                        value={formData.study_leave_doc_url}
                                        onChange={(e) => setFormData({ ...formData, study_leave_doc_url: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                    />
                                </div>
                            </div>

                            {activeTab === "academic" && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Faculty Workload PDF URL
                                    </label>
                                    <input
                                        type="url"
                                        value={formData.faculty_workload_url}
                                        onChange={(e) => setFormData({ ...formData, faculty_workload_url: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                    />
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
                                    className="flex-1 py-3 bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] text-white font-semibold rounded-lg hover:shadow-lg transition-all"
                                >
                                    {editingMember ? "Update Member" : "Add Member"}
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
        </div>
    );
}
