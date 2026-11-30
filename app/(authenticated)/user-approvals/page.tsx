"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, Upload, Download, Search, Trash2, Mail, Phone, Building2 } from "lucide-react";

import { useToast } from "@/utils/hooks/use-toast";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import Pagination from "@/components/ui/Pagination";
import { Dialog } from "@/components/ui/Dialog";
import { ui } from "@/components/ui/styles";
import PageHeader from "../components/common/page-header";

type WhitelistEntry = {
  id: string;
  email: string;
  full_name: string | null;
  role: "administrative" | "information_communication";
  employee_type: "academic" | "non_academic";
  division: string | null;
  phone: string | null;
  is_active: boolean;
  created_at: string;
};

type FormData = {
  email: string;
  full_name: string;
  role: "administrative" | "information_communication";
  employee_type: "academic" | "non_academic";
  division: string;
  phone: string;
};

const DIVISIONS = [
  "Crop Management Division",
  "Farm Resources and Post-Harvest Division",
  "Information and Communication Division",
  "Plant Breeding and Genetic Resources Division",
];

const EMPTY_FORM: FormData = {
  email: "",
  full_name: "",
  role: "information_communication",
  employee_type: "non_academic",
  division: "",
  phone: "",
};

const ITEMS_PER_PAGE = 15;

export default function WhitelistPage() {
  const [entries, setEntries] = useState<WhitelistEntry[]>([]);
  const [filtered, setFiltered] = useState<WhitelistEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [currentPage, setCurrentPage] = useState(1);

  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState<FormData>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteName, setDeleteName] = useState<string | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [importing, setImporting] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const { toasts, showToast, removeToast } = useToast();

  const fetchEntries = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/whitelist");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load whitelist.");
      setEntries(data.data || []);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to load whitelist.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  useEffect(() => {
    const term = searchTerm.toLowerCase();
    setFiltered(
      entries.filter((e) => {
        const matchesSearch =
          !term ||
          e.email.toLowerCase().includes(term) ||
          (e.full_name || "").toLowerCase().includes(term) ||
          (e.division || "").toLowerCase().includes(term);
        const matchesStatus =
          statusFilter === "all" ||
          (statusFilter === "active" && e.is_active) ||
          (statusFilter === "inactive" && !e.is_active);
        return matchesSearch && matchesStatus;
      })
    );
    setCurrentPage(1);
  }, [entries, searchTerm, statusFilter]);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const paginatedEntries = filtered.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.email || !formData.email.includes("@")) {
      showToast("A valid email address is required.", "error");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/auth/whitelist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save entry.");
      showToast("Employee added to whitelist.", "success");
      setShowModal(false);
      setFormData(EMPTY_FORM);
      await fetchEntries();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to save.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (entry: WhitelistEntry) => {
    setTogglingId(entry.id);
    try {
      const res = await fetch(`/api/auth/whitelist/${entry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !entry.is_active }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update.");
      showToast(`${entry.email} ${!entry.is_active ? "enabled" : "disabled"}.`, "success");
      await fetchEntries();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to update.", "error");
    } finally {
      setTogglingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      const res = await fetch(`/api/auth/whitelist/${deleteId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete.");
      showToast("Entry removed from whitelist.", "success");
      await fetchEntries();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to delete.", "error");
    } finally {
      setShowConfirm(false);
      setDeleteId(null);
      setDeleteName(null);
    }
  };

  // CSV parsing
  const parseCsvRows = (content: string): string[][] => {
    const rows: string[][] = [];
    let current: string[] = [];
    let buffer = "";
    let inQuotes = false;
    for (let i = 0; i < content.length; i++) {
      const char = content[i];
      const next = content[i + 1];
      if (char === '"') {
        if (inQuotes && next === '"') { buffer += '"'; i++; } else { inQuotes = !inQuotes; }
        continue;
      }
      if (char === "," && !inQuotes) { current.push(buffer); buffer = ""; continue; }
      if ((char === "\n" || char === "\r") && !inQuotes) {
        if (buffer.length > 0 || current.length > 0) {
          current.push(buffer);
          rows.push(current.map((c) => c.trim()));
          current = []; buffer = "";
        }
        continue;
      }
      buffer += char;
    }
    if (buffer.length > 0 || current.length > 0) {
      current.push(buffer);
      rows.push(current.map((c) => c.trim()));
    }
    return rows.filter((r) => r.some((c) => c !== ""));
  };

  const handleImportCsv = async (file: File) => {
    setImporting(true);
    try {
      const content = await file.text();
      const rows = parseCsvRows(content);
      if (rows.length < 2) { showToast("CSV has no data rows.", "error"); return; }

      const headerRow = rows[0].map((h) =>
        h.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "")
      );
      const dataRows = rows.slice(1);

      const colMap: Record<string, string> = {
        email: "email", e_mail: "email",
        full_name: "full_name", name: "full_name",
        role: "role",
        employee_type: "employee_type", type: "employee_type",
        division: "division",
        phone: "phone",
      };

      const importedEntries = dataRows
        .map((row) => {
          const obj: Record<string, string> = {};
          headerRow.forEach((h, i) => { if (colMap[h]) obj[colMap[h]] = row[i] || ""; });
          return obj;
        })
        .filter((r) => r.email && r.email.includes("@"));

      if (importedEntries.length === 0) {
        showToast("No valid rows found. Make sure the CSV has an 'email' column.", "error");
        return;
      }

      const res = await fetch("/api/auth/whitelist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(importedEntries),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Import failed.");
      showToast(`Imported ${data.imported} employee${data.imported !== 1 ? "s" : ""}.`, "success");
      await fetchEntries();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Import failed.", "error");
    } finally {
      setImporting(false);
      if (importInputRef.current) importInputRef.current.value = "";
    }
  };

  const downloadTemplate = () => {
    const headers = "email,full_name,role,employee_type,division,phone";
    const sample = "jsmith@clsu.edu.ph,Juan Smith,administrative,academic,Information and Communication Division,09171234567";
    const blob = new Blob([`${headers}\n${sample}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "whitelist_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const roleLabel = (role: string) =>
    role === "administrative" ? "Administrative" : "Info & Comm";

  const typeLabel = (type: string) =>
    type === "academic" ? "Academic" : "Non-Academic";

  const activeCount = entries.filter((e) => e.is_active).length;
  const statusOptions = [
    { value: "all", label: "All", count: entries.length },
    { value: "active", label: "Active", count: activeCount },
    { value: "inactive", label: "Inactive", count: entries.length - activeCount },
  ] as const;

  const openAdd = () => {
    setFormData(EMPTY_FORM);
    setShowModal(true);
  };
  const askRemove = (entry: WhitelistEntry) => {
    setDeleteId(entry.id);
    setDeleteName(entry.full_name || entry.email);
    setShowConfirm(true);
  };

  const RoleBadge = ({ role }: { role: string }) => (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${role === "administrative" ? "bg-brand-100 text-brand-900" : "bg-sky-100 text-sky-900"}`}>
      {roleLabel(role)}
    </span>
  );
  const TypeBadge = ({ type }: { type: string }) => (
    <span className="inline-flex items-center rounded-full border border-ink/10 px-2.5 py-0.5 text-xs font-medium text-ink-muted">
      {typeLabel(type)}
    </span>
  );
  const StatusSwitch = ({ entry }: { entry: WhitelistEntry }) => (
    <button
      type="button"
      role="switch"
      aria-checked={entry.is_active}
      aria-label={`${entry.is_active ? "Disable" : "Enable"} sign-in for ${entry.full_name || entry.email}`}
      onClick={() => handleToggle(entry)}
      disabled={togglingId === entry.id}
      className="inline-flex items-center gap-2 disabled:opacity-60"
    >
      <span className={`relative h-5 w-9 rounded-full transition-colors ${entry.is_active ? "bg-brand-700" : "bg-line"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${entry.is_active ? "translate-x-4" : "translate-x-0.5"}`} />
      </span>
      <span className={`text-xs font-medium ${entry.is_active ? "text-brand-800" : "text-ink-muted"}`}>
        {entry.is_active ? "Active" : "Inactive"}
      </span>
    </button>
  );

  return (
    <>
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl">
          <PageHeader
            title="Portal Access - Email Whitelist"
            description="Only employees listed here can sign in with Google. Add entries manually or upload a CSV."
            actions={
              <>
                <button type="button" onClick={downloadTemplate} className={ui.btnSecondary}>
                  <Download aria-hidden="true" className="h-4 w-4" />
                  CSV Template
                </button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept=".csv"
                  className="hidden"
                  tabIndex={-1}
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImportCsv(f); }}
                />
                <button type="button" onClick={() => importInputRef.current?.click()} disabled={importing} className={ui.btnSecondary}>
                  <Upload aria-hidden="true" className="h-4 w-4" />
                  {importing ? "Importing..." : "Import CSV"}
                </button>
                <button type="button" onClick={openAdd} className={ui.btnPrimary}>
                  <Plus aria-hidden="true" className="h-4 w-4" />
                  Add Employee
                </button>
              </>
            }
          />

          {/* Filters */}
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <label htmlFor="whitelist-search" className="sr-only">Search the whitelist</label>
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                id="whitelist-search"
                type="search"
                placeholder="Search by email, name, or division..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`${ui.input} pl-9`}
              />
            </div>
            <div role="group" aria-label="Filter by status" className="inline-flex rounded-2xl glass p-1">
              {statusOptions.map((option) => {
                const active = statusFilter === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStatusFilter(option.value)}
                    className={`h-8 rounded-md px-3 text-sm font-medium transition-colors ${active ? "bg-brand-950 text-white shadow-sm" : "text-ink-muted hover:text-brand-800"}`}
                  >
                    {option.label} <span className={active ? "text-white/80" : "text-ink-muted/80"}>({option.count})</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`${ui.card} overflow-hidden`}>
            {loading ? (
              <div aria-busy="true" className="divide-y divide-ink/[0.06]">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-4 px-4 py-4">
                    <div className="h-4 w-1/4 animate-pulse rounded bg-ink/10" />
                    <div className="h-4 w-1/5 animate-pulse rounded bg-ink/[0.07]" />
                    <div className="h-4 w-1/6 animate-pulse rounded bg-ink/[0.07]" />
                  </div>
                ))}
                <span className="sr-only">Loading whitelist…</span>
              </div>
            ) : filtered.length === 0 ? (
              <div className="px-6 py-14 text-center text-ink-muted">
                {entries.length === 0
                  ? "No employees on the whitelist. Add one manually or upload a CSV."
                  : "No results match your search."}
              </div>
            ) : (
              <>
                {/* Desktop table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="min-w-full text-sm">
                    <thead className="border-b border-ink/10 bg-white/55 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted">
                      <tr>
                        <th scope="col" className="px-4 py-3">Email</th>
                        <th scope="col" className="px-4 py-3">Full Name</th>
                        <th scope="col" className="px-4 py-3">Role</th>
                        <th scope="col" className="px-4 py-3">Type</th>
                        <th scope="col" className="px-4 py-3">Division</th>
                        <th scope="col" className="px-4 py-3">Phone</th>
                        <th scope="col" className="px-4 py-3">Status</th>
                        <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ink/[0.06]">
                      {paginatedEntries.map((entry) => (
                        <tr key={entry.id} className="transition-colors hover:bg-brand-50/40">
                          <td className="px-4 py-3 font-medium text-ink">{entry.email}</td>
                          <td className="px-4 py-3 text-ink">{entry.full_name || "-"}</td>
                          <td className="px-4 py-3"><RoleBadge role={entry.role} /></td>
                          <td className="px-4 py-3"><TypeBadge type={entry.employee_type} /></td>
                          <td className="max-w-56 px-4 py-3 text-xs text-ink-muted">{entry.division || "-"}</td>
                          <td className="px-4 py-3 text-ink-muted">{entry.phone || "-"}</td>
                          <td className="px-4 py-3"><StatusSwitch entry={entry} /></td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => askRemove(entry)}
                              className={ui.btnDangerGhost}
                              aria-label={`Remove ${entry.full_name || entry.email} from whitelist`}
                              title="Remove from whitelist"
                            >
                              <Trash2 aria-hidden="true" className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile cards */}
                <ul className="divide-y divide-ink/[0.06] md:hidden">
                  {paginatedEntries.map((entry) => (
                    <li key={entry.id} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink">{entry.full_name || entry.email}</p>
                          <p className="flex items-center gap-1.5 truncate text-sm text-ink-muted">
                            <Mail aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                            {entry.email}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => askRemove(entry)}
                          className={ui.btnDangerGhost}
                          aria-label={`Remove ${entry.full_name || entry.email} from whitelist`}
                        >
                          <Trash2 aria-hidden="true" className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <RoleBadge role={entry.role} />
                        <TypeBadge type={entry.employee_type} />
                      </div>
                      {(entry.division || entry.phone) && (
                        <div className="space-y-1 text-sm text-ink-muted">
                          {entry.division && (
                            <p className="flex items-center gap-1.5"><Building2 aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />{entry.division}</p>
                          )}
                          {entry.phone && (
                            <p className="flex items-center gap-1.5"><Phone aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />{entry.phone}</p>
                          )}
                        </div>
                      )}
                      <StatusSwitch entry={entry} />
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex justify-center">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                itemsPerPage={ITEMS_PER_PAGE}
                totalItems={filtered.length}
              />
            </div>
          )}
        </div>
      </main>

      <Dialog
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Add Employee"
        description="This email will be allowed to sign in with Google."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="wl-email" className={ui.label}>
              Email Address <span className="text-red-700" aria-hidden="true">*</span>
              <span className="sr-only">(required)</span>
            </label>
            <input
              id="wl-email"
              type="email"
              autoComplete="off"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="employee@clsu.edu.ph"
              className={ui.input}
              required
            />
          </div>

          <div>
            <label htmlFor="wl-name" className={ui.label}>Full Name</label>
            <input
              id="wl-name"
              type="text"
              value={formData.full_name}
              onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
              placeholder="Juan Dela Cruz"
              className={ui.input}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="wl-role" className={ui.label}>Role</label>
              <select id="wl-role" value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value as FormData["role"] })} className={ui.input}>
                <option value="administrative">Administrative</option>
                <option value="information_communication">Info & Communication</option>
              </select>
            </div>
            <div>
              <label htmlFor="wl-type" className={ui.label}>Employee Type</label>
              <select id="wl-type" value={formData.employee_type} onChange={(e) => setFormData({ ...formData, employee_type: e.target.value as FormData["employee_type"] })} className={ui.input}>
                <option value="academic">Academic (Faculty)</option>
                <option value="non_academic">Non-Academic (Staff)</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="wl-division" className={ui.label}>Division</label>
            <select id="wl-division" value={formData.division} onChange={(e) => setFormData({ ...formData, division: e.target.value })} className={ui.input}>
              <option value="">Select a division</option>
              {DIVISIONS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="wl-phone" className={ui.label}>Phone</label>
            <input
              id="wl-phone"
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="09171234567"
              className={ui.input}
            />
          </div>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setShowModal(false)} className={ui.btnSecondary}>
              Cancel
            </button>
            <button type="submit" disabled={saving} aria-busy={saving} className={ui.btnPrimary}>
              {saving ? "Saving..." : "Add to Whitelist"}
            </button>
          </div>
        </form>
      </Dialog>

      <ToastContainer toasts={toasts} onClose={removeToast} />

      <ConfirmDialog
        isOpen={showConfirm}
        title="Remove from Whitelist"
        message={`Remove "${deleteName}" from the whitelist? They will no longer be able to sign in.`}
        confirmText="Remove"
        type="danger"
        onConfirm={confirmDelete}
        onCancel={() => { setShowConfirm(false); setDeleteId(null); setDeleteName(null); }}
      />
    </>
  );
}
