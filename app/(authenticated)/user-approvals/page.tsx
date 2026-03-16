"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "../components/common/sidebar";
import Header from "../components/common/header";
import Footer from "../components/common/footer";
import { supabase } from "@/utils/supabase/client";
import { isSuperUser } from "@/utils/auth/rbac";
import { useToast } from "@/utils/hooks/use-toast";
import { ToastContainer } from "@/components/ui/ToastContainer";

type AppUser = {
  id: string;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string | null;
};

export default function UserApprovalsPage() {
  const router = useRouter();
  const { toasts, showToast, removeToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [isSuper, setIsSuper] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [repairingUsers, setRepairingUsers] = useState(false);
  const [roleSelections, setRoleSelections] = useState<
    Record<string, "administrative" | "information_communication" | "super_admin">
  >({});
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "active" | "inactive">("all");
  const [roleFilter, setRoleFilter] = useState<
    "all" | "pending" | "administrative" | "information_communication" | "super_admin"
  >("all");

  const fetchUsers = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("users")
        .select("id, full_name, email, role, is_active, created_at, updated_at")
        .order("created_at", { ascending: false });

      if (error) throw error;

      const mappedUsers = (data || []) as AppUser[];
      setUsers(mappedUsers);

      const nextSelections: Record<string, "administrative" | "information_communication" | "super_admin"> = {};
      mappedUsers.forEach((user) => {
        const normalized = String(user.role || "").toLowerCase();
        if (["super", "super_admin", "superaccount", "owner", "root"].includes(normalized)) {
          nextSelections[user.id] = "super_admin";
          return;
        }
        nextSelections[user.id] = normalized === "administrative" ? "administrative" : "information_communication";
      });
      setRoleSelections(nextSelections);
    } catch (error: any) {
      showToast(error?.message || "Failed to load users.", "error");
    }
  }, [showToast]);

  useEffect(() => {
    const init = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        const { data: profile } = user
          ? await supabase
              .from("users")
              .select("role")
              .eq("id", user.id)
              .maybeSingle()
          : { data: null };

        if (!user || !isSuperUser(user.email, profile?.role)) {
          router.replace("/dashboard");
          return;
        }

        setCurrentUserId(user.id);
        setIsSuper(true);
        await fetchUsers();
      } finally {
        setLoading(false);
      }
    };

    init();
  }, [fetchUsers, router]);

  const updateUserRoleAndStatus = async (userId: string, isActive: boolean) => {
    const selectedRole = roleSelections[userId] || "information_communication";
    setWorkingId(userId);
    try {
      const { error } = await supabase
        .from("users")
        .update({
          role: selectedRole,
          is_active: isActive,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId);

      if (error) throw error;

      showToast(isActive ? "User updated successfully." : "User deactivated.", "success");
      await fetchUsers();
    } catch (error: any) {
      showToast(error?.message || "User update failed.", "error");
    } finally {
      setWorkingId(null);
    }
  };

  const approvePendingUser = async (userId: string) => {
    await updateUserRoleAndStatus(userId, true);
  };

  const setActiveStatus = async (user: AppUser, nextActive: boolean) => {
    if (user.id === currentUserId && !nextActive) {
      showToast("You cannot deactivate your own account.", "warning");
      return;
    }

    if (isSuperUser(user.email, user.role) && !nextActive) {
      showToast("Super account cannot be deactivated.", "warning");
      return;
    }

    setWorkingId(user.id);
    try {
      const { error } = await supabase
        .from("users")
        .update({
          is_active: nextActive,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (error) throw error;

      showToast(nextActive ? "User activated." : "User deactivated.", "success");
      await fetchUsers();
    } catch (error: any) {
      showToast(error?.message || "Failed to change status.", "error");
    } finally {
      setWorkingId(null);
    }
  };

  const saveRoleOnly = async (user: AppUser) => {
    const selectedRole = roleSelections[user.id] || "information_communication";
    if (isSuperUser(user.email, user.role)) {
      showToast("Super account role cannot be changed.", "warning");
      return;
    }

    setWorkingId(user.id);
    try {
      const { error } = await supabase
        .from("users")
        .update({
          role: selectedRole,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (error) throw error;

      showToast("Role updated successfully.", "success");
      await fetchUsers();
    } catch (error: any) {
      showToast(error?.message || "Failed to update role.", "error");
    } finally {
      setWorkingId(null);
    }
  };

  const deleteUser = async (user: AppUser) => {
    if (user.id === currentUserId) {
      showToast("You cannot delete your own account.", "warning");
      return;
    }

    if (isSuperUser(user.email, user.role)) {
      showToast("Super account cannot be deleted.", "warning");
      return;
    }

    const confirmed = window.confirm(`Delete account for ${user.email}? This removes auth access and user profile.`);
    if (!confirmed) return;

    setWorkingId(user.id);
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

      showToast("User account deleted.", "success");
      await fetchUsers();
    } catch (error: any) {
      showToast(error?.message || "Delete failed.", "error");
    } finally {
      setWorkingId(null);
    }
  };

  const repairMissingUsers = async () => {
    setRepairingUsers(true);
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

      await fetchUsers();
    } catch (error: any) {
      showToast(error?.message || "Failed to repair missing users.", "error");
    } finally {
      setRepairingUsers(false);
    }
  };

  const filteredUsers = users.filter((user) => {
    const query = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !query ||
      user.full_name?.toLowerCase().includes(query) ||
      user.email?.toLowerCase().includes(query);

    const effectiveStatus = user.role === "pending" ? "pending" : user.is_active ? "active" : "inactive";
    const matchesStatus = statusFilter === "all" || effectiveStatus === statusFilter;
    const normalizedRole = String(user.role || "").toLowerCase();
    const effectiveRole = ["super", "super_admin", "superaccount", "owner", "root"].includes(normalizedRole)
      ? "super_admin"
      : (normalizedRole as "pending" | "administrative" | "information_communication");
    const matchesRole = roleFilter === "all" || effectiveRole === roleFilter;
    return matchesSearch && matchesStatus && matchesRole;
  });

  const pendingCount = users.filter((u) => String(u.role).toLowerCase() === "pending").length;
  const activeCount = users.filter((u) => u.role !== "pending" && u.is_active).length;
  const inactiveCount = users.filter((u) => u.role !== "pending" && !u.is_active).length;

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-[#1e6508] border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading approvals...</p>
        </div>
      </div>
    );
  }

  if (!isSuper) {
    return null;
  }

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />

      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />

        <main className="flex-1 overflow-y-auto p-6">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
            <p className="text-gray-600">Super-account controls: approve, activate/deactivate, role assignment, delete.</p>
          </div>

          <div className="mb-6 flex flex-wrap items-center gap-3">
            <button
              onClick={repairMissingUsers}
              disabled={repairingUsers}
              className="bg-[#1e6508] text-white px-4 py-2 rounded-lg hover:bg-[#154a06] disabled:opacity-60"
            >
              {repairingUsers ? "Repairing..." : "Repair Missing Pending Users"}
            </button>
            <p className="text-sm text-gray-600">
              Sync existing Supabase Auth accounts into public.users so they reappear for approval.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white border border-gray-200 rounded-xl p-4">
              <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">Total Users</p>
              <p className="mt-2 text-2xl font-bold text-gray-900">{users.length}</p>
            </div>
            <div className="bg-white border border-gray-200 rounded-xl p-4">
              <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">Pending</p>
              <p className="mt-2 text-2xl font-bold text-amber-600">{pendingCount}</p>
            </div>
            <div className="bg-white border border-gray-200 rounded-xl p-4">
              <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">Active</p>
              <p className="mt-2 text-2xl font-bold text-green-600">{activeCount}</p>
            </div>
            <div className="bg-white border border-gray-200 rounded-xl p-4">
              <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">Inactive</p>
              <p className="mt-2 text-2xl font-bold text-gray-600">{inactiveCount}</p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-4 mb-6 grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="Search name or email..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as "all" | "pending" | "active" | "inactive")}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <select
              value={roleFilter}
              onChange={(event) =>
                setRoleFilter(
                  event.target.value as
                    | "all"
                    | "pending"
                    | "administrative"
                    | "information_communication"
                    | "super_admin"
                )
              }
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
            >
              <option value="all">All Roles</option>
              <option value="pending">Pending</option>
              <option value="administrative">Administrative</option>
              <option value="information_communication">Information & Communication</option>
              <option value="super_admin">Super Admin</option>
            </select>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            {filteredUsers.length === 0 ? (
              <div className="p-8 text-center text-gray-600">No users found for current filters.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-4 py-3 font-semibold text-gray-700">Name</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-700">Email</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-700">Status</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-700">Role</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-700">Created</th>
                      <th className="text-left px-4 py-3 font-semibold text-gray-700">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((user) => (
                      <tr key={user.id} className="border-b border-gray-100">
                        <td className="px-4 py-3 text-gray-900 font-medium">{user.full_name}</td>
                        <td className="px-4 py-3 text-gray-700">{user.email}</td>
                        <td className="px-4 py-3">
                          {String(user.role).toLowerCase() === "pending" ? (
                            <span className="px-2 py-1 text-xs font-medium rounded-full bg-amber-100 text-amber-800">Pending</span>
                          ) : user.is_active ? (
                            <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">Active</span>
                          ) : (
                            <span className="px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-700">Inactive</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
                            value={roleSelections[user.id] || "information_communication"}
                            disabled={isSuperUser(user.email, user.role)}
                            onChange={(event) =>
                              setRoleSelections((prev) => ({
                                ...prev,
                                [user.id]: event.target.value as
                                  | "administrative"
                                  | "information_communication"
                                  | "super_admin",
                              }))
                            }
                          >
                            <option value="super_admin">Super Admin</option>
                            <option value="administrative">Administrative</option>
                            <option value="information_communication">Information & Communication</option>
                          </select>
                        </td>
                        <td className="px-4 py-3 text-gray-600">{new Date(user.created_at).toLocaleString()}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            {String(user.role).toLowerCase() === "pending" ? (
                              <button
                                onClick={() => approvePendingUser(user.id)}
                                disabled={workingId === user.id}
                                className="bg-[#1e6508] text-white px-3 py-2 rounded-lg hover:bg-[#154a06] disabled:opacity-60"
                              >
                                {workingId === user.id ? "Saving..." : "Approve"}
                              </button>
                            ) : (
                              <>
                                <button
                                  onClick={() => saveRoleOnly(user)}
                                  disabled={workingId === user.id || isSuperUser(user.email, user.role)}
                                  className="bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-60"
                                >
                                  Save Role
                                </button>
                                <button
                                  onClick={() => setActiveStatus(user, !user.is_active)}
                                  disabled={workingId === user.id}
                                  className="bg-gray-700 text-white px-3 py-2 rounded-lg hover:bg-gray-800 disabled:opacity-60"
                                >
                                  {user.is_active ? "Deactivate" : "Activate"}
                                </button>
                              </>
                            )}
                            <button
                              onClick={() => deleteUser(user)}
                              disabled={workingId === user.id || isSuperUser(user.email, user.role) || user.id === currentUserId}
                              className="bg-red-600 text-white px-3 py-2 rounded-lg hover:bg-red-700 disabled:opacity-60"
                            >
                              Delete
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
        </main>

        <Footer />
      </div>

      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  );
}
