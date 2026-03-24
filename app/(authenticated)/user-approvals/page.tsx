"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, Upload, Download, Search, Trash2, ToggleLeft, ToggleRight, X } from "lucide-react";
import Sidebar from "../components/common/sidebar";
import Header from "../components/common/header";
import Footer from "../components/common/footer";
import { useToast } from "@/utils/hooks/use-toast";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useUserRole } from "@/utils/hooks/use-user-role";
import { isSuperUser } from "@/utils/auth/rbac";
import { useRouter } from "next/navigation";
import Pagination from "@/components/ui/Pagination";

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
const forceSelectTextStyle = {
  color: "#111827",
  WebkitTextFillColor: "#111827",
  opacity: 1,
} as const;

export default function WhitelistPage() {
  const router = useRouter();
  const { email: roleEmail, rawRole, isLoading: roleLoading } = useUserRole();
  const hasSuperAccess = isSuperUser(roleEmail, rawRole);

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

  // Redirect non-super-admins
  useEffect(() => {
    if (!roleLoading && !hasSuperAccess) {
      router.replace("/dashboard");
    }
  }, [roleLoading, hasSuperAccess, router]);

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
    if (!roleLoading && hasSuperAccess) {
      fetchEntries();
    }
  }, [roleLoading, hasSuperAccess, fetchEntries]);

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

  if (roleLoading || loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#1e6508] border-t-transparent" />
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
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Portal Access - Email Whitelist</h1>
              <p className="text-gray-600 text-sm mt-1">
                Only employees listed here can sign in with Google. Add entries manually or upload a CSV.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={downloadTemplate}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-all"
              >
                <Download className="w-4 h-4" />
                CSV Template
              </button>
              <div>
                <input
                  ref={importInputRef}
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) handleImportCsv(f); }}
                />
                <button
                  onClick={() => importInputRef.current?.click()}
                  disabled={importing}
                  className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-all disabled:opacity-60"
                >
                  <Upload className="w-4 h-4" />
                  {importing ? "Importing..." : "Import CSV"}
                </button>
              </div>
              <button
                onClick={() => { setFormData(EMPTY_FORM); setShowModal(true); }}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] text-white rounded-lg hover:shadow-lg transition-all hover:scale-105"
              >
                <Plus className="w-5 h-5" />
                Add Employee
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="bg-white rounded-xl shadow-sm p-4 mb-4 border border-gray-100 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by email, name, or division..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-[#1e6508] focus:border-transparent outline-none"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | "active" | "inactive")}
              className="px-3 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-900 bg-white focus:ring-2 focus:ring-[#1e6508] outline-none opacity-100"
              style={forceSelectTextStyle}
            >
              <option value="all">All ({entries.length})</option>
              <option value="active">Active ({entries.filter((e) => e.is_active).length})</option>
              <option value="inactive">Inactive ({entries.filter((e) => !e.is_active).length})</option>
            </select>
          </div>

          {/* Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            {filtered.length === 0 ? (
              <div className="p-12 text-center text-gray-500">
                {entries.length === 0
                  ? "No employees on the whitelist. Add one manually or upload a CSV."
                  : "No results match your search."}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-4 py-3 font-semibold text-gray-700">Email</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-700">Full Name</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-700">Role</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-700">Type</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-700">Division</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-700">Phone</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-700">Status</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedEntries.map((entry) => (
                      <tr key={entry.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3 font-medium text-gray-900">{entry.email}</td>
                        <td className="px-4 py-3 text-gray-700">{entry.full_name || "-"}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                              entry.role === "administrative"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-purple-100 text-purple-800"
                            }`}
                          >
                            {roleLabel(entry.role)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                              entry.employee_type === "academic"
                                ? "bg-green-100 text-green-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {typeLabel(entry.employee_type)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-600 text-xs">{entry.division || "-"}</td>
                        <td className="px-4 py-3 text-gray-600">{entry.phone || "-"}</td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => handleToggle(entry)}
                            disabled={togglingId === entry.id}
                            title={entry.is_active ? "Click to disable" : "Click to enable"}
                            className="flex items-center gap-1 disabled:opacity-60"
                          >
                            {entry.is_active ? (
                              <ToggleRight className="w-6 h-6 text-[#1e6508]" />
                            ) : (
                              <ToggleLeft className="w-6 h-6 text-gray-400" />
                            )}
                            <span className={`text-xs font-medium ${entry.is_active ? "text-[#1e6508]" : "text-gray-400"}`}>
                              {entry.is_active ? "Active" : "Inactive"}
                            </span>
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => {
                              setDeleteId(entry.id);
                              setDeleteName(entry.full_name || entry.email);
                              setShowConfirm(true);
                            }}
                            className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                            title="Remove from whitelist"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-4 flex justify-center">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                itemsPerPage={ITEMS_PER_PAGE}
                totalItems={filtered.length}
              />
            </div>
          )}
        </main>
        <Footer />
      </div>

      {/* Add Employee Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Add Employee</h2>
                <p className="text-sm text-gray-500 mt-0.5">This email will be allowed to sign in with Google.</p>
              </div>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="employee@clsu.edu.ph"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#1e6508] focus:border-transparent outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  placeholder="Juan Dela Cruz"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#1e6508] focus:border-transparent outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value as FormData["role"] })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-900 focus:ring-2 focus:ring-[#1e6508] outline-none bg-white opacity-100"
                    style={forceSelectTextStyle}
                  >
                    <option value="administrative">Administrative</option>
                    <option value="information_communication">Info & Communication</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Employee Type</label>
                  <select
                    value={formData.employee_type}
                    onChange={(e) => setFormData({ ...formData, employee_type: e.target.value as FormData["employee_type"] })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-900 focus:ring-2 focus:ring-[#1e6508] outline-none bg-white opacity-100"
                    style={forceSelectTextStyle}
                  >
                    <option value="academic">Academic (Faculty)</option>
                    <option value="non_academic">Non-Academic (Staff)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Division</label>
                <select
                  value={formData.division}
                  onChange={(e) => setFormData({ ...formData, division: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-900 focus:ring-2 focus:ring-[#1e6508] outline-none bg-white opacity-100"
                  style={forceSelectTextStyle}
                >
                  <option value="">Select a division</option>
                  {DIVISIONS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="09171234567"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[#1e6508] focus:border-transparent outline-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] text-white font-semibold rounded-lg hover:shadow-md transition-all disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Add to Whitelist"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 border-2 border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-all"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ToastContainer toasts={toasts} onClose={removeToast} />

      <ConfirmDialog
        isOpen={showConfirm}
        title="Remove from Whitelist"
        message={`Remove "${deleteName}" from the whitelist? They will no longer be able to sign in.`}
        confirmText="Remove"
        onConfirm={confirmDelete}
        onCancel={() => { setShowConfirm(false); setDeleteId(null); setDeleteName(null); }}
      />
    </div>
  );
}
