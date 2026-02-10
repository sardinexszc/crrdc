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

import { useEffect, useState } from "react";
import { Plus, Edit2, Trash2, Search, Mail, Phone, MapPin, Filter, ChevronDown, Users, Download, GraduationCap } from "lucide-react";
import { supabase } from "@/utils/supabase/client";
import Sidebar from "../components/common/sidebar";
import Header from "../components/common/header";
import Footer from "../components/common/footer";
import Pagination from "@/components/ui/Pagination";
import { useToast } from "@/utils/hooks/use-toast";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { exportToExcel, exportToPDF, findDuplicates } from "@/utils/exportData";

interface TeamMember {
    id: string;
    full_name: string;
    position: string;
    department: string;
    email: string;
    phone: string;
    office_location: string;
    bio: string;
    avatar_url: string;
    status: "active" | "inactive";
    is_on_study_leave: boolean;
    idp_program: string;
    idp_institution: string;
    idp_start_date: string;
    idp_end_date: string;
    idp_notes: string;
    created_at: string;
}

export default function FacultiesStaffPage() {
    const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
    const [filteredMembers, setFilteredMembers] = useState<TeamMember[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedPosition, setSelectedPosition] = useState("all");
    const [selectedDepartment, setSelectedDepartment] = useState("all");
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(6);
    const [showConfirmDialog, setShowConfirmDialog] = useState(false);
    const [memberToDelete, setMemberToDelete] = useState<string | null>(null);
    const [showPositionDropdown, setShowPositionDropdown] = useState(false);
    const [showDepartmentDropdown, setShowDepartmentDropdown] = useState(false);
    const [showExportMenu, setShowExportMenu] = useState(false);
    const [duplicateCount, setDuplicateCount] = useState(0);
    const { toasts, showToast, removeToast } = useToast();

    const positions = ["all", "director", "manager", "researcher", "technician", "assistant", "coordinator"];
    const departments = ["all", "Research", "Administration", "Technical", "Support"];

    const [formData, setFormData] = useState({
        full_name: "",
        position: "",
        department: "",
        email: "",
        phone: "",
        office_location: "",
        bio: "",
        avatar_url: "",
        status: "active" as "active" | "inactive",
        is_on_study_leave: false,
        idp_program: "",
        idp_institution: "",
        idp_start_date: "",
        idp_end_date: "",
        idp_notes: "",
    });

    useEffect(() => {
        fetchTeamMembers();
    }, []);

    // Close dropdowns when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as Element;
            if (!target.closest('.dropdown-container')) {
                setShowPositionDropdown(false);
                setShowDepartmentDropdown(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        filterMembers();
    }, [searchTerm, selectedPosition, selectedDepartment, teamMembers]);

    // Check and count duplicates (by email)
    useEffect(() => {
        const { duplicates } = findDuplicates(teamMembers, ["email"]);
        setDuplicateCount(duplicates.length);
    }, [teamMembers]);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedPosition, selectedDepartment]);

    const fetchTeamMembers = async () => {
        try {
            const { data, error } = await supabase
                .from("team_members")
                .select("*")
                .order("created_at", { ascending: false });

            if (error) throw error;
            setTeamMembers(data || []);
        } catch (error) {
            console.error("Error fetching team members:", error);
        } finally {
            setLoading(false);
        }
    };

    const filterMembers = () => {
        let filtered = teamMembers;

        if (selectedPosition !== "all") {
            filtered = filtered.filter((m) => m.position.toLowerCase().includes(selectedPosition.toLowerCase()));
        }

        if (selectedDepartment !== "all") {
            filtered = filtered.filter((m) => m.department === selectedDepartment);
        }

        if (searchTerm) {
            filtered = filtered.filter(
                (m) =>
                    m.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    m.position.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    m.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    m.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    m.phone.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    m.office_location.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        setFilteredMembers(filtered);
    };

    // Get paginated members
    const getPaginatedMembers = () => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        return filteredMembers.slice(startIndex, endIndex);
    };

    const totalPages = Math.ceil(filteredMembers.length / itemsPerPage);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Validate required fields
        if (!formData.full_name.trim() || !formData.position.trim() || !formData.department.trim() || !formData.email.trim()) {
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
            const { error: testError } = await supabase
                .from("team_members")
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
                    position: formData.position.trim(),
                    department: formData.department.trim(),
                    email: formData.email.trim(),
                    phone: formData.phone.trim(),
                    office_location: formData.office_location.trim(),
                    bio: formData.bio.trim(),
                    avatar_url: formData.avatar_url.trim(),
                    status: formData.status,
                    is_on_study_leave: formData.is_on_study_leave,
                    idp_program: formData.idp_program.trim(),
                    idp_institution: formData.idp_institution.trim(),
                    idp_start_date: formData.idp_start_date || null,
                    idp_end_date: formData.idp_end_date || null,
                    idp_notes: formData.idp_notes.trim(),
                };

                console.log("Updating team member with data:", updateData);

                const { error } = await supabase
                    .from("team_members")
                    .update(updateData)
                    .eq("id", editingMember.id);

                if (error) throw error;
            } else {
                const insertData = {
                    full_name: formData.full_name.trim(),
                    position: formData.position.trim(),
                    department: formData.department.trim(),
                    email: formData.email.trim(),
                    phone: formData.phone.trim(),
                    office_location: formData.office_location.trim(),
                    bio: formData.bio.trim(),
                    avatar_url: formData.avatar_url.trim(),
                    status: formData.status,
                    is_on_study_leave: formData.is_on_study_leave,
                    idp_program: formData.idp_program.trim(),
                    idp_institution: formData.idp_institution.trim(),
                    idp_start_date: formData.idp_start_date || null,
                    idp_end_date: formData.idp_end_date || null,
                    idp_notes: formData.idp_notes.trim(),
                };

                console.log("Inserting team member with data:", insertData);

                const { error } = await supabase.from("team_members").insert(insertData);

                if (error) throw error;
            }

            fetchTeamMembers();
            closeModal();
            showToast("Team member saved successfully!", "success");
        } catch (error: any) {
            console.error("Error saving team member:", error);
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

            showToast(`Error saving team member: ${errorMessage}`, "error");
        }
    };

    const handleDelete = async (id: string) => {
        setMemberToDelete(id);
        setShowConfirmDialog(true);
    };

    const confirmDelete = async () => {
        if (!memberToDelete) return;

        try {
            const { error } = await supabase.from("team_members").delete().eq("id", memberToDelete);

            if (error) throw error;
            fetchTeamMembers();
            showToast("Team member deleted successfully!", "success");
        } catch (error: any) {
            console.error("Error deleting team member:", error);
            const errorMessage = error?.message || error?.error_description || "Unknown error occurred";
            showToast(`Error deleting team member: ${errorMessage}`, "error");
        } finally {
            setShowConfirmDialog(false);
            setMemberToDelete(null);
        }
    };

    const openModal = (member?: TeamMember) => {
        if (member) {
            setEditingMember(member);
            setFormData({
                full_name: member.full_name || "",
                position: member.position || "",
                department: member.department || "",
                email: member.email || "",
                phone: member.phone || "",
                office_location: member.office_location || "",
                bio: member.bio || "",
                avatar_url: member.avatar_url || "",
                status: member.status || "active",
                is_on_study_leave: member.is_on_study_leave || false,
                idp_program: member.idp_program || "",
                idp_institution: member.idp_institution || "",
                idp_start_date: member.idp_start_date || "",
                idp_end_date: member.idp_end_date || "",
                idp_notes: member.idp_notes || "",
            });
        } else {
            setEditingMember(null);
            setFormData({
                full_name: "",
                position: "",
                department: "",
                email: "",
                phone: "",
                office_location: "",
                bio: "",
                avatar_url: "",
                status: "active",
                is_on_study_leave: false,
                idp_program: "",
                idp_institution: "",
                idp_start_date: "",
                idp_end_date: "",
                idp_notes: "",
            });
        }
        setShowModal(true);
    };

    const prepareExportData = (dataToExport: TeamMember[]) => {
        return dataToExport.map((member) => ({
            "Full Name": member.full_name,
            "Position": member.position,
            "Department": member.department,
            "Email": member.email,
            "Phone": member.phone,
            "Office Location": member.office_location,
            "Status": member.status,
            "On Study Leave": member.is_on_study_leave ? "Yes" : "No",
            "IDP Program": member.idp_program || "N/A",
            "IDP Institution": member.idp_institution || "N/A",
            "IDP Start Date": member.idp_start_date || "N/A",
            "IDP End Date": member.idp_end_date || "N/A",
            "IDP Notes": member.idp_notes || "N/A",
            "Bio": member.bio || "N/A",
        }));
    };

    const handleExport = (format: "excel" | "pdf") => {
        const dataToExport = filteredMembers.length > 0 ? filteredMembers : teamMembers;
        const exportCount = dataToExport.length;

        if (exportCount === 0) {
            showToast("No team members to export", "error");
            return;
        }

        const exportData = prepareExportData(dataToExport);
        const timestamp = new Date().toISOString().split("T")[0];
        const fileName = `team_members_${timestamp}`;

        try {
            if (format === "excel") {
                exportToExcel(exportData, { fileName, sheetName: "Team Members" });
                showToast(`Exported ${exportCount} team member${exportCount !== 1 ? "s" : ""} to Excel`, "success");
            } else {
                exportToPDF(exportData, { fileName: `Team Members Export - ${timestamp}` });
                showToast(`Exported ${exportCount} team member${exportCount !== 1 ? "s" : ""} to PDF`, "success");
            }
            setShowExportMenu(false);
        } catch (error) {
            console.error("Export error:", error);
            showToast("Error exporting team members", "error");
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
                    <p className="text-gray-600 font-medium">Loading team members...</p>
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
                            <p className="text-gray-600">Manage your team members and faculty</p>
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

                    {/* Filters */}
                    <div className="bg-white rounded-xl shadow-sm p-6 mb-6 hover:shadow-md transition-all duration-300 animate-fade-in">
                        {duplicateCount > 0 && (
                            <div className="mb-4 p-3 bg-yellow-100 border border-yellow-400 rounded-lg">
                                <p className="text-sm font-medium text-yellow-800">
                                    ⚠️ Data Quality: {duplicateCount} potential duplicate email{duplicateCount !== 1 ? "s" : ""} detected.
                                </p>
                            </div>
                        )}
                        {/* Search */}
                        <div className="mb-6">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <input
                                    type="text"
                                    placeholder="Search team members..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                />
                            </div>
                        </div>

                        {/* Filter Dropdowns */}
                        <div className="flex gap-4">
                            {/* Position Filter Dropdown */}
                            <div className="relative dropdown-container">
                                <button
                                    onClick={() => setShowPositionDropdown(!showPositionDropdown)}
                                    className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-all"
                                >
                                    <Users className="w-4 h-4" />
                                    <span>{selectedPosition === 'all' ? 'All Positions' : selectedPosition.charAt(0).toUpperCase() + selectedPosition.slice(1)}</span>
                                    <ChevronDown className={`w-4 h-4 transition-transform ${showPositionDropdown ? 'rotate-180' : ''}`} />
                                </button>

                                {showPositionDropdown && (
                                    <div className="absolute top-full left-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg z-10 min-w-[200px]">
                                        {positions.map((pos) => (
                                            <button
                                                key={pos}
                                                onClick={() => {
                                                    setSelectedPosition(pos);
                                                    setShowPositionDropdown(false);
                                                }}
                                                className={`w-full text-left px-4 py-2 hover:bg-gray-50 transition-all first:rounded-t-lg last:rounded-b-lg ${selectedPosition === pos ? 'bg-[#1e6508] text-white hover:bg-[#154a06]' : 'text-gray-700'
                                                    }`}
                                            >
                                                <div className="flex items-center justify-between">
                                                    <span>{pos === 'all' ? 'All Positions' : pos.charAt(0).toUpperCase() + pos.slice(1)}</span>
                                                    <span className="text-xs opacity-75">
                                                        ({teamMembers.filter(m => pos === 'all' || m.position.toLowerCase().includes(pos.toLowerCase())).length})
                                                    </span>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Department Filter Dropdown */}
                            <div className="relative dropdown-container">
                                <button
                                    onClick={() => setShowDepartmentDropdown(!showDepartmentDropdown)}
                                    className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-all"
                                >
                                    <Filter className="w-4 h-4" />
                                    <span>{selectedDepartment === 'all' ? 'All Departments' : selectedDepartment}</span>
                                    <ChevronDown className={`w-4 h-4 transition-transform ${showDepartmentDropdown ? 'rotate-180' : ''}`} />
                                </button>

                                {showDepartmentDropdown && (
                                    <div className="absolute top-full left-0 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg z-10 min-w-[200px]">
                                        {departments.map((dept) => (
                                            <button
                                                key={dept}
                                                onClick={() => {
                                                    setSelectedDepartment(dept);
                                                    setShowDepartmentDropdown(false);
                                                }}
                                                className={`w-full text-left px-4 py-2 hover:bg-gray-50 transition-all first:rounded-t-lg last:rounded-b-lg ${selectedDepartment === dept ? 'bg-blue-600 text-white hover:bg-blue-700' : 'text-gray-700'
                                                    }`}
                                            >
                                                <div className="flex items-center justify-between">
                                                    <span>{dept}</span>
                                                    <span className="text-xs opacity-75">
                                                        ({teamMembers.filter(m => dept === 'all' || m.department === dept).length})
                                                    </span>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Team Members Grid */}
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
                                        <p className="text-sm text-gray-600">{member.position}</p>
                                        <div className="flex flex-wrap gap-2 mt-1">
                                            <span className="inline-block px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                                                {member.department}
                                            </span>
                                            {member.is_on_study_leave && (
                                                <span className="inline-flex items-center gap-1 px-2 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">
                                                    <GraduationCap className="w-3 h-3" />
                                                    Study Leave
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-2 mb-4">
                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                        <Mail className="w-4 h-4" />
                                        <span className="truncate">{member.email}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                        <Phone className="w-4 h-4" />
                                        <span>{member.phone}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                        <MapPin className="w-4 h-4" />
                                        <span className="truncate">{member.office_location}</span>
                                    </div>
                                </div>

                                {member.bio && (
                                    <p className="text-sm text-gray-600 mb-4 line-clamp-2">{member.bio}</p>
                                )}

                                <div className="flex items-center justify-between">
                                    <span
                                        className={`px-3 py-1 rounded-full text-xs font-medium ${member.status === "active"
                                            ? "bg-green-100 text-green-700"
                                            : "bg-gray-100 text-gray-700"
                                            }`}
                                    >
                                        {member.status}
                                    </span>
                                    {member.is_on_study_leave && (
                                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-700">
                                            IDP: {member.idp_program || "In Progress"}
                                        </span>
                                    )}
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => openModal(member)}
                                            className="text-blue-600 hover:text-blue-800 transition-colors p-1 hover:bg-blue-50 rounded"
                                        >
                                            <Edit2 className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(member.id)}
                                            className="text-red-600 hover:text-red-800 transition-colors p-1 hover:bg-red-50 rounded"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {filteredMembers.length === 0 && (
                        <div className="col-span-full text-center py-12 text-gray-500">
                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Search className="w-8 h-8 text-gray-400" />
                            </div>
                            <p className="text-lg font-medium">No team members found</p>
                            <p className="text-sm">Try adjusting your search or filters</p>
                        </div>
                    )}

                    {/* Pagination */}
                    {filteredMembers.length > 0 && (
                        <div className="col-span-full">
                            <Pagination
                                currentPage={currentPage}
                                totalPages={totalPages}
                                onPageChange={setCurrentPage}
                                itemsPerPage={itemsPerPage}
                                totalItems={filteredMembers.length}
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
                                {editingMember ? "Edit Team Member" : "Add New Team Member"}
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
                                        Position
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={formData.position}
                                        onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Status
                                    </label>
                                    <select
                                        value={formData.status}
                                        onChange={(e) => setFormData({ ...formData, status: e.target.value as "active" | "inactive" })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                    >
                                        <option value="active">Active</option>
                                        <option value="inactive">Inactive</option>
                                    </select>
                                </div>

                                <div className="flex items-center gap-3 mt-7">
                                    <input
                                        id="study_leave"
                                        type="checkbox"
                                        checked={formData.is_on_study_leave}
                                        onChange={(e) => setFormData({ ...formData, is_on_study_leave: e.target.checked })}
                                        className="h-4 w-4 text-[#1e6508] border-gray-300 rounded"
                                    />
                                    <label htmlFor="study_leave" className="text-sm font-medium text-gray-700">
                                        On Study Leave
                                    </label>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Department
                                    </label>
                                    <select
                                        required
                                        value={formData.department}
                                        onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                    >
                                        <option value="">Select department</option>
                                        {departments.filter(d => d !== 'all').map((dept) => (
                                            <option key={dept} value={dept}>
                                                {dept.charAt(0).toUpperCase() + dept.slice(1)}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Email
                                    </label>
                                    <input
                                        type="email"
                                        required
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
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
                                        Office Location
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.office_location}
                                        onChange={(e) => setFormData({ ...formData, office_location: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Bio
                                </label>
                                <textarea
                                    rows={3}
                                    value={formData.bio}
                                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                />
                            </div>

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
                                            placeholder="e.g., MSc in Data Science"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Institution
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.idp_institution}
                                            onChange={(e) => setFormData({ ...formData, idp_institution: e.target.value })}
                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                                            placeholder="e.g., UP Diliman"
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
                                        Notes
                                    </label>
                                    <textarea
                                        rows={3}
                                        value={formData.idp_notes}
                                        onChange={(e) => setFormData({ ...formData, idp_notes: e.target.value })}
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
                title="Delete Team Member"
                message="Are you sure you want to delete this team member? This action cannot be undone."
                confirmText="Delete"
                cancelText="Cancel"
                onConfirm={confirmDelete}
                onCancel={() => {
                    setShowConfirmDialog(false);
                    setMemberToDelete(null);
                }}
                type="danger"
            />
        </div>
    );
}
