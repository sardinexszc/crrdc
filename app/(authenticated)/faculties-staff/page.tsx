"use client";

import { useEffect, useState } from "react";
import { Plus, Edit2, Trash2, Search, Mail, Phone, MapPin, Filter, ChevronDown, Users } from "lucide-react";
import { supabase } from "@/utils/supabase/client";
import Sidebar from "../components/common/sidebar";
import Header from "../components/common/header";
import Footer from "../components/common/footer";
import Pagination from "@/components/ui/Pagination";
import { useToast } from "@/utils/hooks/use-toast";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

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
                    m.email.toLowerCase().includes(searchTerm.toLowerCase())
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
            const { data: testData, error: testError } = await supabase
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
                    status: "active",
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
            });
        }
        setShowModal(true);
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
                        <button
                            onClick={() => openModal()}
                            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] text-white rounded-lg hover:shadow-lg transition-all duration-200 hover:scale-105 group"
                        >
                            <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-200" />
                            Add Member
                        </button>
                    </div>

                    {/* Filters */}
                    <div className="bg-white rounded-xl shadow-sm p-6 mb-6 hover:shadow-md transition-all duration-300 animate-fade-in">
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
                                        <span className="inline-block px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium mt-1">
                                            {member.department}
                                        </span>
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
