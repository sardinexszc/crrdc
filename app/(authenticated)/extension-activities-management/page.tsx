"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Search, ExternalLink, Loader2, Star } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { FormField } from "@/components/ui/FormField";
import { ui } from "@/components/ui/styles";
import PageHeader from "../components/common/page-header";
import { ActiveSwitch, EmptyTable, RowActions, TableSkeleton, Thumb, chipClass, tdClass, thClass } from "../components/common/list-parts";
import { supabase } from "@/utils/supabase/client";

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
  const [saving, setSaving] = useState(false);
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
    if (saving) return;
    setSaving(true);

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
    } finally {
      setSaving(false);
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

  const label = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);
  const editorialTone: Record<ExtensionActivity["editorial_status"], string> = {
    published: "bg-brand-100 text-brand-900 border-brand-100",
    approved: "bg-sky-100 text-sky-900 border-sky-100",
    in_review: "bg-amber-100 text-amber-900 border-amber-100",
    draft: "bg-ink/10 text-ink-muted border-ink/10",
  };

  return (
    <>
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl">
          <PageHeader
            title="Extension Activities"
            description="Manage extension activities shown on public pages"
            actions={
              <button type="button" onClick={() => openModal()} className={ui.btnPrimary}>
                <Plus aria-hidden="true" className="h-4 w-4" />
                Add Activity
              </button>
            }
          />

          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <label htmlFor="activity-admin-search" className="sr-only">Search extension activities</label>
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input id="activity-admin-search" type="search" placeholder="Search extension activities..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className={`${ui.input} pl-9`} />
            </div>
            <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button key={cat} type="button" aria-pressed={selectedCategory === cat} onClick={() => setSelectedCategory(cat)} className={chipClass(selectedCategory === cat)}>
                  {label(cat)}
                </button>
              ))}
            </div>
          </div>

          <div className={`${ui.card} overflow-hidden`}>
            {loading ? (
              <TableSkeleton />
            ) : filteredActivities.length === 0 ? (
              <EmptyTable>No extension activities found.</EmptyTable>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="border-b border-ink/10 bg-white/55">
                    <tr>
                      <th scope="col" className={thClass}>Activity</th>
                      <th scope="col" className={`${thClass} hidden lg:table-cell`}>Date</th>
                      <th scope="col" className={`${thClass} hidden lg:table-cell`}>Category</th>
                      <th scope="col" className={`${thClass} hidden md:table-cell`}>Editorial</th>
                      <th scope="col" className={`${thClass} hidden sm:table-cell`}>Status</th>
                      <th scope="col" className={thClass}><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/[0.06]">
                    {getPaginated().map((item) => (
                      <tr key={item.id} className="transition-colors hover:bg-brand-50/40">
                        <td className={tdClass}>
                          <div className="flex items-center gap-3">
                            <Thumb src={item.image_url} label={item.title} />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-semibold text-ink">{item.title}</p>
                                {item.is_featured && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-gold-400 px-2 py-0.5 text-[0.6875rem] font-bold text-brand-950">
                                    <Star aria-hidden="true" className="h-3 w-3 fill-current" />
                                    Featured
                                  </span>
                                )}
                              </div>
                              <p className="max-w-sm truncate text-ink-muted">{item.summary}</p>
                              <p className="mt-0.5 text-xs text-ink-muted lg:hidden">
                                {new Date(item.activity_date).toLocaleDateString()} · {item.category}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className={`${tdClass} hidden whitespace-nowrap text-ink-muted lg:table-cell`}>{new Date(item.activity_date).toLocaleDateString()}</td>
                        <td className={`${tdClass} hidden text-ink-muted lg:table-cell`}>{label(item.category)}</td>
                        <td className={`${tdClass} hidden md:table-cell`}>
                          <label className="sr-only" htmlFor={`editorial-${item.id}`}>Editorial status for {item.title}</label>
                          <select
                            id={`editorial-${item.id}`}
                            value={item.editorial_status}
                            onChange={(e) => handleQuickStatus(item.id, e.target.value as ExtensionActivity["editorial_status"])}
                            className={`h-8 rounded-full border px-3 text-xs font-semibold capitalize focus:outline-none focus:ring-2 focus:ring-brand-700/30 ${editorialTone[item.editorial_status]}`}
                          >
                            {editorialStatuses.map((status) => (
                              <option key={status} value={status}>{status.replace("_", " ")}</option>
                            ))}
                          </select>
                        </td>
                        <td className={`${tdClass} hidden sm:table-cell`}>
                          <ActiveSwitch active={item.is_active} onToggle={() => toggleActive(item)} label={item.title} />
                        </td>
                        <td className={tdClass}>
                          <div className="flex items-center justify-end gap-1">
                            {item.cta_link && (
                              <a
                                href={item.cta_link}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Open Link"
                                aria-label={`Open link for ${item.title} (new tab)`}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-white/70 hover:text-brand-800"
                              >
                                <ExternalLink aria-hidden="true" className="h-4 w-4" />
                              </a>
                            )}
                            <RowActions label={item.title} onEdit={() => openModal(item)} onDelete={() => handleDelete(item.id)} />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {!loading && filteredActivities.length > itemsPerPage && (
            <Pagination currentPage={currentPage} totalPages={totalPages} totalItems={filteredActivities.length} itemsPerPage={itemsPerPage} onPageChange={setCurrentPage} />
          )}
        </div>
      </main>

      <Dialog open={showModal} onClose={closeModal} title={editingItem ? "Edit Extension Activity" : "Add Extension Activity"} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField id="ext-title" label="Title" required>
            <input id="ext-title" type="text" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className={ui.input} required />
          </FormField>

          <FormField id="ext-summary" label="Summary" required>
            <textarea id="ext-summary" value={formData.summary} onChange={(e) => setFormData({ ...formData, summary: e.target.value })} rows={3} className={`${ui.input} h-auto py-2`} required />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="ext-date" label="Activity Date" required>
              <input id="ext-date" type="date" value={formData.activity_date} onChange={(e) => setFormData({ ...formData, activity_date: e.target.value })} className={ui.input} required />
            </FormField>
            <FormField id="ext-category" label="Category" required>
              <select id="ext-category" value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} className={ui.input} required>
                {categories.filter((c) => c !== "all").map((category) => (
                  <option key={category} value={category}>{label(category)}</option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="ext-location" label="Location">
              <input id="ext-location" type="text" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} className={ui.input} />
            </FormField>
            <FormField id="ext-partner" label="Partner / Community">
              <input id="ext-partner" type="text" value={formData.partner} onChange={(e) => setFormData({ ...formData, partner: e.target.value })} className={ui.input} />
            </FormField>
          </div>

          <FormField id="ext-image" label="Image URL">
            <input id="ext-image" type="url" value={formData.image_url} onChange={(e) => setFormData({ ...formData, image_url: e.target.value })} className={ui.input} />
          </FormField>

          <FormField id="ext-tags" label="Tags (comma-separated)">
            <input id="ext-tags" type="text" value={formData.tags} onChange={(e) => setFormData({ ...formData, tags: e.target.value })} placeholder="training, farmers, youth" className={ui.input} />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="ext-cta" label="CTA Link">
              <input id="ext-cta" type="text" value={formData.cta_link} onChange={(e) => setFormData({ ...formData, cta_link: e.target.value })} placeholder="/contact or https://..." className={ui.input} />
            </FormField>
            <FormField id="ext-editorial" label="Editorial Status" required>
              <select
                id="ext-editorial"
                value={formData.editorial_status}
                onChange={(e) => setFormData({ ...formData, editorial_status: e.target.value as ExtensionActivity["editorial_status"] })}
                className={`${ui.input} capitalize`}
                required
              >
                {editorialStatuses.map((status) => (
                  <option key={status} value={status}>{status.replace("_", " ")}</option>
                ))}
              </select>
            </FormField>
          </div>

          <label htmlFor="is_featured" className="flex cursor-pointer items-center gap-3 rounded-lg border border-ink/10 p-3 text-sm text-ink hover:bg-brand-50/50">
            <input
              id="is_featured"
              type="checkbox"
              checked={formData.is_featured}
              onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
              className="h-4 w-4 rounded border-ink/10 accent-brand-700"
            />
            Mark as featured activity
          </label>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={closeModal} className={ui.btnSecondary}>Cancel</button>
            <button type="submit" disabled={saving} aria-busy={saving} className={ui.btnPrimary}>
              {saving && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
              {editingItem ? "Update" : "Create"}
            </button>
          </div>
        </form>
      </Dialog>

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
    </>
  );
}
