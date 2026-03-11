"use client";

export const dynamic = "force-dynamic";

import { useCallback, useEffect, useState } from "react";
import { Plus, Edit2, Trash2, Search, ExternalLink } from "lucide-react";
import { supabase } from "@/utils/supabase/client";
import Sidebar from "../components/common/sidebar";
import Header from "../components/common/header";
import Footer from "../components/common/footer";
import Pagination from "@/components/ui/Pagination";
import { useToast } from "@/utils/hooks/use-toast";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

interface ExtensionActivity {
  id: string;
  title: string;
  summary: string;
  image_url: string;
  activity_date: string;
  location: string;
  partner: string;
  category: string;
  cta_link: string;
  tags?: string[];
  is_featured?: boolean;
  editorial_status: "draft" | "in_review" | "approved" | "published";
  is_active: boolean;
  created_at: string;
}

const categories = [
  "all",
  "training",
  "community outreach",
  "technology transfer",
  "livelihood",
  "other",
];

const editorialStatuses = ["draft", "in_review", "approved", "published"] as const;

export default function ExtensionActivitiesManagementPage() {
  const [activities, setActivities] = useState<ExtensionActivity[]>([]);
  const [filteredActivities, setFilteredActivities] = useState<ExtensionActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<ExtensionActivity | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);
  const { toasts, showToast, removeToast } = useToast();

  const [formData, setFormData] = useState({
    title: "",
    summary: "",
    image_url: "",
    activity_date: new Date().toISOString().split("T")[0],
    location: "",
    partner: "",
    category: "community outreach",
    cta_link: "",
    tags: "",
    is_featured: false,
    editorial_status: "draft" as ExtensionActivity["editorial_status"],
  });

  const filterData = useCallback(() => {
    let filtered = activities;

    if (selectedCategory !== "all") {
      filtered = filtered.filter((item) => item.category === selectedCategory);
    }

    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q) ||
          item.location?.toLowerCase().includes(q) ||
          item.partner?.toLowerCase().includes(q)
      );
    }

    setFilteredActivities(filtered);
  }, [activities, searchTerm, selectedCategory]);

  const fetchData = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("extension_activities")
        .select("*")
        .order("activity_date", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) throw error;
      setActivities(data || []);
    } catch (error) {
      console.error("Error fetching extension activities:", error);
      showToast("Failed to fetch extension activities", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    filterData();
  }, [filterData]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory]);

  const getPaginated = () => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredActivities.slice(startIndex, startIndex + itemsPerPage);
  };

  const totalPages = Math.ceil(filteredActivities.length / itemsPerPage);

  const closeModal = () => {
    setShowModal(false);
    setEditingItem(null);
    setFormData({
      title: "",
      summary: "",
      image_url: "",
      activity_date: new Date().toISOString().split("T")[0],
      location: "",
      partner: "",
      category: "community outreach",
      cta_link: "",
      tags: "",
      is_featured: false,
      editorial_status: "draft",
    });
  };

  const openModal = (item?: ExtensionActivity) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        title: item.title,
        summary: item.summary,
        image_url: item.image_url || "",
        activity_date: item.activity_date,
        location: item.location || "",
        partner: item.partner || "",
        category: item.category,
        cta_link: item.cta_link || "",
        tags: (item.tags || []).join(", "),
        is_featured: !!item.is_featured,
        editorial_status: item.editorial_status,
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title.trim() || !formData.summary.trim()) {
      showToast("Title and summary are required.", "error");
      return;
    }

    try {
      const parsedTags = formData.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);

      const payload = {
        title: formData.title,
        summary: formData.summary,
        image_url: formData.image_url || null,
        activity_date: formData.activity_date,
        location: formData.location || null,
        partner: formData.partner || null,
        category: formData.category,
        cta_link: formData.cta_link || null,
        tags: parsedTags,
        is_featured: formData.is_featured,
        editorial_status: formData.editorial_status,
        updated_at: new Date().toISOString(),
      };

      if (editingItem) {
        const { error } = await supabase
          .from("extension_activities")
          .update(payload)
          .eq("id", editingItem.id);

        if (error) throw error;
      } else {
        const { error } = await supabase.from("extension_activities").insert({
          ...payload,
          is_active: true,
        });

        if (error) throw error;
      }

      showToast("Extension activity saved successfully!", "success");
      closeModal();
      fetchData();
    } catch (error) {
      console.error("Error saving extension activity:", error);
      showToast("Failed to save extension activity", "error");
    }
  };

  const handleDelete = async (id: string) => {
    setItemToDelete(id);
    setShowConfirmDialog(true);
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;

    try {
      const { error } = await supabase.from("extension_activities").delete().eq("id", itemToDelete);
      if (error) throw error;

      showToast("Extension activity deleted successfully!", "success");
      fetchData();
    } catch (error) {
      console.error("Error deleting extension activity:", error);
      showToast("Failed to delete extension activity", "error");
    } finally {
      setShowConfirmDialog(false);
      setItemToDelete(null);
    }
  };

  const toggleActive = async (item: ExtensionActivity) => {
    try {
      const { error } = await supabase
        .from("extension_activities")
        .update({ is_active: !item.is_active })
        .eq("id", item.id);

      if (error) throw error;
      showToast(`Extension activity ${!item.is_active ? "activated" : "deactivated"} successfully!`, "success");
      fetchData();
    } catch (error) {
      console.error("Error toggling extension activity:", error);
      showToast("Failed to update activity status", "error");
    }
  };

  const handleQuickStatus = async (id: string, newStatus: ExtensionActivity["editorial_status"]) => {
    try {
      const res = await fetch(`/api/extension-activities/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editorial_status: newStatus }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error);
      showToast(`Status updated to "${newStatus.replace("_", " ")}"`, "success");
      fetchData();
    } catch (err: any) {
      showToast(err?.message || "Failed to update status", "error");
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-[#1e6508] border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading extension activities...</p>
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
          <div className="flex items-center justify-between mb-6 animate-fade-in">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Extension Activities</h1>
              <p className="text-gray-600">Manage extension activities shown on public pages</p>
            </div>
            <button
              onClick={() => openModal()}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] text-white rounded-lg hover:shadow-lg transition-all"
            >
              <Plus className="w-5 h-5" />
              Add Activity
            </button>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search extension activities..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                />
              </div>

              <div className="flex gap-2 flex-wrap">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 rounded-lg font-medium transition-all ${
                      selectedCategory === cat
                        ? "bg-[#1e6508] text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Activity</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Date</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Category</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Editorial</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {getPaginated().map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50 transition-all">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-100">
                          {item.image_url ? (
                            <img src={item.image_url} alt={item.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-[#1e6508] to-[#fbd502]" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-gray-900">{item.title}</p>
                            {item.is_featured && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-yellow-100 text-yellow-800">
                                Featured
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-600 line-clamp-1">{item.summary}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">{new Date(item.activity_date).toLocaleDateString()}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{item.category}</td>
                    <td className="px-6 py-4">
                      <select
                        value={item.editorial_status}
                        onChange={(e) => handleQuickStatus(item.id, e.target.value as ExtensionActivity["editorial_status"])}
                        className={`text-xs font-medium px-2 py-1 rounded-full border-0 cursor-pointer focus:ring-2 focus:ring-offset-1 focus:ring-[#1e6508] ${
                          item.editorial_status === "published"
                            ? "bg-green-100 text-green-700"
                            : item.editorial_status === "approved"
                            ? "bg-blue-100 text-blue-700"
                            : item.editorial_status === "in_review"
                            ? "bg-yellow-100 text-yellow-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {editorialStatuses.map((s) => (
                          <option key={s} value={s}>
                            {s.replace("_", " ")}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => toggleActive(item)}
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          item.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {item.is_active ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => openModal(item)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        {item.cta_link && (
                          <a
                            href={item.cta_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 text-[#1e6508] hover:bg-[#1e6508]/10 rounded-lg"
                            title="Open Link"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredActivities.length === 0 && (
              <div className="text-center py-12">
                <p className="text-gray-500">No extension activities found.</p>
              </div>
            )}
          </div>

          {filteredActivities.length > itemsPerPage && (
            <div className="mt-6">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={filteredActivities.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
              />
            </div>
          )}
        </main>

        <Footer />
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">
                {editingItem ? "Edit Extension Activity" : "Add Extension Activity"}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Title *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Summary *</label>
                <textarea
                  value={formData.summary}
                  onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Activity Date *</label>
                  <input
                    type="date"
                    value={formData.activity_date}
                    onChange={(e) => setFormData({ ...formData, activity_date: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
                    required
                  >
                    {categories.filter((c) => c !== "all").map((category) => (
                      <option key={category} value={category}>
                        {category.charAt(0).toUpperCase() + category.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Location</label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Partner / Community</label>
                  <input
                    type="text"
                    value={formData.partner}
                    onChange={(e) => setFormData({ ...formData, partner: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Image URL</label>
                <input
                  type="url"
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Tags (comma-separated)</label>
                <input
                  type="text"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
                  placeholder="training, farmers, youth"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">CTA Link</label>
                  <input
                    type="text"
                    value={formData.cta_link}
                    onChange={(e) => setFormData({ ...formData, cta_link: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
                    placeholder="/contact or https://..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Editorial Status *</label>
                  <select
                    value={formData.editorial_status}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        editorial_status: e.target.value as ExtensionActivity["editorial_status"],
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
                    required
                  >
                    {editorialStatuses.map((status) => (
                      <option key={status} value={status}>
                        {status.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <input
                  id="is_featured"
                  type="checkbox"
                  checked={formData.is_featured}
                  onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
                  className="w-4 h-4 text-[#1e6508] border-gray-300 rounded"
                />
                <label htmlFor="is_featured" className="text-sm font-medium text-gray-700">
                  Mark as featured activity
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] text-white rounded-lg hover:shadow-lg"
                >
                  {editingItem ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={showConfirmDialog}
        title="Delete Extension Activity"
        message="Are you sure you want to delete this extension activity? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        type="danger"
        onConfirm={confirmDelete}
        onCancel={() => {
          setShowConfirmDialog(false);
          setItemToDelete(null);
        }}
      />

      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  );
}
