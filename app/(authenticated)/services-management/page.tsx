"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Search, ExternalLink, Activity, CheckCircle, XCircle, Loader2 } from "lucide-react";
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

interface Service {
  id: string;
  title: string;
  description: string;
  category: string;
  icon_url: string;
  image_url: string;
  form_link: string;
  is_active: boolean;
  display_order: number;
}

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [filteredServices, setFilteredServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [serviceToDelete, setServiceToDelete] = useState<string | null>(null);
  const [checkingLinks, setCheckingLinks] = useState(false);
  const [linkHealth, setLinkHealth] = useState<Record<string, { is_healthy: boolean; http_status: number | null; checked_at: string }>>({});
  const { toasts, showToast, removeToast } = useToast();

  const categories = ["all", "research", "consulting", "training", "analysis", "other"];

  const filterServices = useCallback(() => {
    let filtered = services;

    if (selectedCategory !== "all") {
      filtered = filtered.filter((s) => s.category === selectedCategory);
    }

    if (searchTerm) {
      filtered = filtered.filter(
        (s) =>
          s.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          s.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredServices(filtered);
  }, [searchTerm, selectedCategory, services]);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    icon_url: "",
    image_url: "",
    form_link: "",
    display_order: "0",
  });

  useEffect(() => {
    fetchServices();
  }, []);

  useEffect(() => {
    filterServices();
  }, [filterServices]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory]);

  const fetchServices = async () => {
    try {
      const { data, error } = await supabase
        .from("services")
        .select("*")
        .order("display_order", { ascending: true });

      if (error) throw error;
      setServices(data || []);
    } catch (error) {
      console.error("Error fetching services:", error);
    } finally {
      setLoading(false);
    }
  };

  const getPaginatedServices = () => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredServices.slice(startIndex, endIndex);
  };

  const totalPages = Math.ceil(filteredServices.length / itemsPerPage);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);

    try {
      if (editingService) {
        const { error } = await supabase
          .from("services")
          .update({
            title: formData.title,
            description: formData.description,
            category: formData.category,
            icon_url: formData.icon_url,
            image_url: formData.image_url,
            form_link: formData.form_link,
            display_order: parseInt(formData.display_order),
          })
          .eq("id", editingService.id);

        if (error) throw error;
      } else {
        const { error } = await supabase.from("services").insert({
          title: formData.title,
          description: formData.description,
          category: formData.category,
          icon_url: formData.icon_url,
          image_url: formData.image_url,
          form_link: formData.form_link,
          display_order: parseInt(formData.display_order),
          is_active: true,
        });

        if (error) throw error;
      }

      fetchServices();
      closeModal();
      showToast("Service saved successfully!", "success");
    } catch (error) {
      console.error("Error saving service:", error);
      showToast("Error saving service", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setServiceToDelete(id);
    setShowConfirmDialog(true);
  };

  const confirmDelete = async () => {
    if (!serviceToDelete) return;

    try {
      const { error } = await supabase.from("services").delete().eq("id", serviceToDelete);

      if (error) throw error;
      fetchServices();
      showToast("Service deleted successfully!", "success");
    } catch (error) {
      console.error("Error deleting service:", error);
      showToast("Error deleting service", "error");
    } finally {
      setShowConfirmDialog(false);
      setServiceToDelete(null);
    }
  };

  const toggleActive = async (service: Service) => {
    try {
      const { error } = await supabase
        .from("services")
        .update({ is_active: !service.is_active })
        .eq("id", service.id);

      if (error) throw error;
      fetchServices();
      showToast(`Service ${!service.is_active ? "activated" : "deactivated"} successfully!`, "success");
    } catch (error) {
      console.error("Error toggling service status:", error);
      showToast("Error updating service status", "error");
    }
  };

  const handleCheckLinks = async () => {
    setCheckingLinks(true);
    try {
      const res = await fetch("/api/services/link-health/check", { method: "POST" });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error);
      const map: Record<string, { is_healthy: boolean; http_status: number | null; checked_at: string }> = {};
      for (const r of json.results || []) {
        map[r.service_id] = { is_healthy: r.is_healthy, http_status: r.http_status, checked_at: r.checked_at || new Date().toISOString() };
      }
      setLinkHealth(map);
      const healthy = json.results.filter((r: any) => r.is_healthy).length;
      showToast(`Link check complete: ${healthy}/${json.checked} healthy`, healthy === json.checked ? "success" : "warning");
    } catch (err: any) {
      showToast(err?.message || "Link health check failed", "error");
    } finally {
      setCheckingLinks(false);
    }
  };

  const openModal = (service?: Service) => {
    if (service) {
      setEditingService(service);
      setFormData({
        title: service.title,
        description: service.description || "",
        category: service.category,
        icon_url: service.icon_url || "",
        image_url: service.image_url || "",
        form_link: service.form_link,
        display_order: service.display_order.toString(),
      });
    } else {
      setEditingService(null);
      setFormData({
        title: "",
        description: "",
        category: "",
        icon_url: "",
        image_url: "",
        form_link: "",
        display_order: "0",
      });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingService(null);
  };

  const label = (cat: string) => cat.charAt(0).toUpperCase() + cat.slice(1);

  return (
    <>
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl">
          <PageHeader
            title="Services Management"
            description="Manage services offered by the research center"
            actions={
              <>
                <button type="button" onClick={handleCheckLinks} disabled={checkingLinks} className={ui.btnSecondary} title="Check all form link URLs for reachability">
                  {checkingLinks ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <Activity aria-hidden="true" className="h-4 w-4" />}
                  {checkingLinks ? "Checking..." : "Check Links"}
                </button>
                <button type="button" onClick={() => openModal()} className={ui.btnPrimary}>
                  <Plus aria-hidden="true" className="h-4 w-4" />
                  Add Service
                </button>
              </>
            }
          />

          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <label htmlFor="service-search" className="sr-only">Search services</label>
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input id="service-search" type="search" placeholder="Search services..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className={`${ui.input} pl-9`} />
            </div>
            <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button key={cat} type="button" aria-pressed={selectedCategory === cat} onClick={() => setSelectedCategory(cat)} className={chipClass(selectedCategory === cat)}>
                  {label(cat)} ({services.filter((s) => cat === "all" || s.category === cat).length})
                </button>
              ))}
            </div>
          </div>

          <div className={`${ui.card} overflow-hidden`}>
            {loading ? (
              <TableSkeleton />
            ) : filteredServices.length === 0 ? (
              <EmptyTable>No services found</EmptyTable>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="border-b border-ink/10 bg-white/55">
                    <tr>
                      <th scope="col" className={thClass}>Service</th>
                      <th scope="col" className={`${thClass} hidden md:table-cell`}>Category</th>
                      <th scope="col" className={`${thClass} hidden lg:table-cell`}>Order</th>
                      <th scope="col" className={`${thClass} hidden md:table-cell`}>Form Link / Health</th>
                      <th scope="col" className={thClass}>Status</th>
                      <th scope="col" className={thClass}><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/[0.06]">
                    {getPaginatedServices().map((service) => {
                      const health = linkHealth[service.id];
                      return (
                        <tr key={service.id} className="transition-colors hover:bg-brand-50/40">
                          <td className={tdClass}>
                            <div className="flex items-center gap-3">
                              <Thumb src={service.image_url} label={service.title} />
                              <div className="min-w-0">
                                <p className="font-semibold text-ink">{service.title}</p>
                                <p className="max-w-xs truncate text-ink-muted">{service.description}</p>
                              </div>
                            </div>
                          </td>
                          <td className={`${tdClass} hidden md:table-cell`}>
                            <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-medium text-brand-900">{label(service.category)}</span>
                          </td>
                          <td className={`${tdClass} hidden text-ink-muted lg:table-cell`}>{service.display_order}</td>
                          <td className={`${tdClass} hidden md:table-cell`}>
                            <div className="flex items-center gap-2">
                              <a href={service.form_link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-brand-700 hover:text-brand-900">
                                View Form
                                <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                                <span className="sr-only">(opens in a new tab)</span>
                              </a>
                              {health && (
                                <span title={`HTTP ${health.http_status ?? "timeout"}`} className="inline-flex">
                                  {health.is_healthy ? (
                                    <CheckCircle aria-hidden="true" className="h-4 w-4 text-brand-700" />
                                  ) : (
                                    <XCircle aria-hidden="true" className="h-4 w-4 text-red-700" />
                                  )}
                                  <span className="sr-only">{health.is_healthy ? "Link working" : `Link broken (HTTP ${health.http_status ?? "timeout"})`}</span>
                                </span>
                              )}
                            </div>
                          </td>
                          <td className={tdClass}>
                            <ActiveSwitch active={service.is_active} onToggle={() => toggleActive(service)} label={service.title} />
                          </td>
                          <td className={tdClass}>
                            <RowActions label={service.title} onEdit={() => openModal(service)} onDelete={() => handleDelete(service.id)} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {!loading && filteredServices.length > 0 && (
            <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} itemsPerPage={itemsPerPage} totalItems={filteredServices.length} />
          )}
        </div>
      </main>

      <Dialog open={showModal} onClose={closeModal} title={editingService ? "Edit Service" : "Add New Service"} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField id="svc-title" label="Service Title" required>
            <input id="svc-title" type="text" required value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} className={ui.input} placeholder="e.g., Soil Analysis Service" />
          </FormField>

          <FormField id="svc-description" label="Description">
            <textarea id="svc-description" rows={3} value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className={`${ui.input} h-auto py-2`} placeholder="Brief description of the service..." />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="svc-category" label="Category" required>
              <select id="svc-category" required value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} className={ui.input}>
                <option value="">Select category</option>
                {categories.filter((c) => c !== "all").map((cat) => (
                  <option key={cat} value={cat}>{label(cat)}</option>
                ))}
              </select>
            </FormField>
            <FormField id="svc-order" label="Display Order">
              <input id="svc-order" type="number" value={formData.display_order} onChange={(e) => setFormData({ ...formData, display_order: e.target.value })} className={ui.input} placeholder="0" />
            </FormField>
          </div>

          <FormField id="svc-form-link" label="Google Form Link" required>
            <input id="svc-form-link" type="url" required value={formData.form_link} onChange={(e) => setFormData({ ...formData, form_link: e.target.value })} className={ui.input} placeholder="https://forms.google.com/..." />
          </FormField>

          <FormField id="svc-image" label="Image URL">
            <input id="svc-image" type="url" value={formData.image_url} onChange={(e) => setFormData({ ...formData, image_url: e.target.value })} className={ui.input} placeholder="https://example.com/image.jpg" />
          </FormField>

          <FormField id="svc-icon" label="Icon URL (Optional)">
            <input id="svc-icon" type="url" value={formData.icon_url} onChange={(e) => setFormData({ ...formData, icon_url: e.target.value })} className={ui.input} placeholder="https://example.com/icon.svg" />
          </FormField>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={closeModal} className={ui.btnSecondary}>Cancel</button>
            <button type="submit" disabled={saving} aria-busy={saving} className={ui.btnPrimary}>
              {saving && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
              {editingService ? "Update Service" : "Add Service"}
            </button>
          </div>
        </form>
      </Dialog>

      <ToastContainer toasts={toasts} onClose={removeToast} />

      <ConfirmDialog
        isOpen={showConfirmDialog}
        title="Delete Service"
        message="Are you sure you want to delete this service? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={confirmDelete}
        onCancel={() => {
          setShowConfirmDialog(false);
          setServiceToDelete(null);
        }}
        type="danger"
      />
    </>
  );
}
