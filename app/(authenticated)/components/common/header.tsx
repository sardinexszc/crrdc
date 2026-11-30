"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Archive,
  Bell,
  Folder,
  FileText,
  LogOut,
  Menu,
  Settings,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";
import { supabase } from "@/utils/supabase/client";
import { canAccessRoute } from "@/utils/auth/rbac";
import { useSidebar } from "../../contexts/SidebarContext";
import { usePortalSession } from "../../contexts/PortalSessionContext";
import { findNavItem } from "./nav-config";

type NotificationRow = {
  id: string;
  title: string;
  message: string;
  type: string;
  created_at: string;
  read_at: string | null;
};

const NOTIFICATION_ICONS: Record<string, LucideIcon> = {
  project: Folder,
  staff: Users,
  document: FileText,
  system: Settings,
  backup: Archive,
};

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const session = usePortalSession();
  const { setIsMobileOpen } = useSidebar();
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const canOpenSettings = canAccessRoute(session.role, "/settings", session.email, session.rawRole);
  const pageTitle = findNavItem(pathname)?.name ?? "Staff Portal";
  const displayName = session.fullName || session.email || "Signed in";
  const initial = (session.fullName || session.email || "?").charAt(0).toUpperCase();

  const fetchNotifications = useCallback(async () => {
    try {
      const cutoff = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await supabase
        .from("notifications")
        .select("id, title, message, type, created_at, read_at")
        .gte("created_at", cutoff)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) throw error;

      const rows = (data || []) as Array<{
        id: string;
        title: string;
        message: string;
        type: string;
        created_at: string;
        read_at: string | null;
      }>;
      setNotifications(rows);
      setUnreadCount(rows.filter((n) => !n.read_at).length);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    const channel = supabase
      .channel("notifications")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications" },
        () => {
          fetchNotifications();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchNotifications]);

  // Close popovers on outside click or Escape.
  useEffect(() => {
    if (!showDropdown && !showNotifications) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!notificationsRef.current?.contains(target) && !userMenuRef.current?.contains(target)) {
        setShowDropdown(false);
        setShowNotifications(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowDropdown(false);
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [showDropdown, showNotifications]);

  const markAsRead = async (notificationId: string) => {
    setNotifications(prev =>
      prev.map(notification =>
        notification.id === notificationId
          ? { ...notification, read_at: new Date().toISOString() }
          : notification
      )
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
    await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", notificationId);
  };

  const markAllAsRead = async () => {
    const now = new Date().toISOString();
    setNotifications(prev =>
      prev.map(notification => ({ ...notification, read_at: now }))
    );
    setUnreadCount(0);
    await supabase
      .from("notifications")
      .update({ read_at: now })
      .is("read_at", null);
  };

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const notificationTime = new Date(timestamp);
    const diffInMinutes = Math.floor((now.getTime() - notificationTime.getTime()) / (1000 * 60));

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/loginaccesscrrdc2026");
  };

  const goTo = (href: string) => {
    setShowDropdown(false);
    router.push(href);
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-line bg-white px-4 lg:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={() => setIsMobileOpen(true)}
          aria-label="Open menu"
          aria-controls="portal-sidebar"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink hover:bg-brand-50 lg:hidden"
        >
          <Menu aria-hidden="true" className="h-5 w-5" />
        </button>
        <p className="truncate font-serif text-lg font-semibold text-brand-900 sm:text-xl">{pageTitle}</p>
      </div>

      <div className="flex items-center gap-1 sm:gap-2">
        {/* Notifications */}
        <div className="relative" ref={notificationsRef}>
          <button
            type="button"
            onClick={() => {
              setShowNotifications((open) => !open);
              setShowDropdown(false);
            }}
            aria-expanded={showNotifications}
            aria-haspopup="dialog"
            aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted hover:bg-brand-50 hover:text-brand-800"
          >
            <Bell aria-hidden="true" className="h-5 w-5" />
            {unreadCount > 0 && (
              <span aria-hidden="true" className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[0.625rem] font-bold text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div
              role="dialog"
              aria-label="Notifications"
              className="fixed inset-x-4 top-16 z-40 mt-2 overflow-hidden rounded-xl border border-line bg-white shadow-xl md:absolute md:inset-x-auto md:right-0 md:top-auto md:w-96"
            >
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <h2 className="text-sm font-semibold text-ink">Notifications</h2>
                {unreadCount > 0 && (
                  <button type="button" onClick={markAllAsRead} className="text-xs font-medium text-brand-700 hover:text-brand-900">
                    Mark all as read
                  </button>
                )}
              </div>

              <ul className="max-h-[min(24rem,calc(100vh-8rem))] divide-y divide-line overflow-y-auto">
                {notifications.length > 0 ? (
                  notifications.map((notification) => {
                    const Icon = NOTIFICATION_ICONS[notification.type] ?? Bell;
                    const unread = !notification.read_at;
                    return (
                      <li key={notification.id}>
                        <button
                          type="button"
                          onClick={() => markAsRead(notification.id)}
                          className={`flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-brand-50/60 ${unread ? "bg-brand-50/40" : ""}`}
                        >
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-800">
                            <Icon aria-hidden="true" className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className={`block text-sm ${unread ? "font-semibold text-ink" : "font-medium text-ink-muted"}`}>
                              {notification.title}
                            </span>
                            <span className="mt-0.5 line-clamp-2 block text-xs text-ink-muted">{notification.message}</span>
                            <span className="mt-1 block text-xs text-ink-muted/80">{formatTimeAgo(notification.created_at)}</span>
                          </span>
                          {unread && (
                            <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand-700">
                              <span className="sr-only">Unread</span>
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })
                ) : (
                  <li className="px-4 py-10 text-center">
                    <Bell aria-hidden="true" className="mx-auto mb-2 h-8 w-8 text-ink-muted/60" />
                    <p className="text-sm text-ink-muted">No notifications</p>
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>

        {/* User menu */}
        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => {
              setShowDropdown((open) => !open);
              setShowNotifications(false);
            }}
            aria-expanded={showDropdown}
            aria-haspopup="menu"
            aria-label="Account menu"
            className="flex items-center gap-3 rounded-lg p-1.5 hover:bg-brand-50"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-700 text-sm font-semibold text-white">
              {session.avatarUrl ? <img src={session.avatarUrl} alt="" className="h-full w-full object-cover" /> : initial}
            </span>
            <span className="hidden max-w-48 text-left md:block">
              <span className="block truncate text-sm font-semibold text-ink">{displayName}</span>
              {session.email && <span className="block truncate text-xs text-ink-muted">{session.email}</span>}
            </span>
          </button>

          {showDropdown && (
            <div role="menu" aria-label="Account" className="absolute right-0 z-40 mt-2 w-60 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-xl">
              <div className="border-b border-line px-4 py-3">
                <p className="truncate text-sm font-semibold text-ink">{displayName}</p>
                {session.email && <p className="truncate text-xs text-ink-muted">{session.email}</p>}
              </div>
              {canOpenSettings && (
                <>
              <button type="button" role="menuitem" onClick={() => goTo("/settings")} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-ink hover:bg-brand-50">
                <User aria-hidden="true" className="h-4 w-4 text-ink-muted" />
                Profile Settings
              </button>
              <button type="button" role="menuitem" onClick={() => goTo("/settings")} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-ink hover:bg-brand-50">
                <Settings aria-hidden="true" className="h-4 w-4 text-ink-muted" />
                System Settings
              </button>
                </>
              )}
              <div className="mt-1 border-t border-line pt-1">
                <button type="button" role="menuitem" onClick={handleLogout} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-red-700 hover:bg-red-50">
                  <LogOut aria-hidden="true" className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
