"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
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
import { useNavMenu } from "../../contexts/NavMenuContext";
import { usePortalSession } from "../../contexts/PortalSessionContext";
import { findNavItem, isNavItemActive } from "./nav-config";
import { usePortalNav } from "./use-portal-nav";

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
  const { openMenu } = useNavMenu();
  const { items: navItems } = usePortalNav();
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

  const roundButton =
    "relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-[transform,background-color] active:scale-95";

  return (
    <>
      {/* Soft fade so content scrolling under the floating bar stays readable. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-20 h-24 bg-gradient-to-b from-[#eef2ea] via-[#eef2ea]/90 to-transparent lg:h-28" />

      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 px-3 pt-3 sm:px-5 lg:px-8 lg:pt-4">
        <div className="mx-auto flex max-w-[90rem] items-center justify-between gap-3">
          {/* Brand + mobile menu */}
          <div className="pointer-events-auto flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={openMenu}
              aria-label="Open menu"
              aria-haspopup="dialog"
              className={`${roundButton} glass-bar text-ink lg:hidden`}
            >
              <Menu aria-hidden="true" className="h-5 w-5" />
            </button>
            <Link href="/dashboard" aria-label="CRRDC Portal, go to dashboard" className="flex min-w-0 items-center gap-2.5 rounded-full sm:glass-bar sm:p-1 sm:pr-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-950 shadow-[0_8px_20px_-8px_rgb(11_42_18/0.6)]">
                <img src="/images/crrdc.png" alt="" className="h-7 w-7" />
              </span>
              <span className="hidden min-w-0 leading-tight sm:block">
                <span className="block font-display text-[0.95rem] font-bold tracking-tight text-ink">CRRDC</span>
                <span className="block truncate text-xs text-ink-muted lg:hidden">{pageTitle}</span>
                <span className="hidden text-xs text-ink-muted lg:block">Staff Portal</span>
              </span>
            </Link>
          </div>

          {/* Desktop icon navigation */}
          <nav aria-label="Portal navigation" className="pointer-events-auto glass-bar hidden items-center gap-1 rounded-full p-1.5 lg:flex">
            {navItems.map((item) => {
              const active = isNavItemActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-label={item.name}
                  aria-current={active ? "page" : undefined}
                  className={`group relative flex h-10 items-center justify-center gap-2 rounded-full transition-all ${
                    active
                      ? "bg-brand-950 px-4 text-white shadow-[0_6px_16px_-6px_rgb(11_42_18/0.7)]"
                      : "w-10 text-ink-muted hover:bg-white/80 hover:text-ink"
                  }`}
                >
                  <Icon aria-hidden="true" className={`h-[1.15rem] w-[1.15rem] shrink-0 ${active ? "text-gold-400" : ""}`} />
                  {active && <span className="text-sm font-medium">{item.short}</span>}
                  {!active && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-1/2 top-full mt-2.5 -translate-x-1/2 whitespace-nowrap rounded-full bg-brand-950 px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                    >
                      {item.name}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="pointer-events-auto flex items-center gap-2">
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
                className={`${roundButton} bg-brand-950 text-white shadow-[0_8px_20px_-8px_rgb(11_42_18/0.6)] hover:bg-brand-900`}
              >
                <Bell aria-hidden="true" className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#eef2ea] bg-gold-400 px-1 text-[0.625rem] font-bold text-brand-950">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div
                  role="dialog"
                  aria-label="Notifications"
                  className="glass fixed inset-x-3 top-[4.25rem] z-40 overflow-hidden rounded-3xl md:absolute md:inset-x-auto md:right-0 md:top-full md:mt-3 md:w-96"
                >
                  <div className="flex items-center justify-between border-b border-ink/5 px-5 py-4">
                    <h2 className="text-sm font-semibold text-ink">Notifications</h2>
                    {unreadCount > 0 && (
                      <button type="button" onClick={markAllAsRead} className="rounded-full px-2 py-1 text-xs font-medium text-brand-700 hover:bg-white/70 hover:text-brand-900">
                        Mark all as read
                      </button>
                    )}
                  </div>

                  <ul className="max-h-[min(24rem,calc(100vh-8rem))] space-y-1 overflow-y-auto p-2">
                    {notifications.length > 0 ? (
                      notifications.map((notification) => {
                        const Icon = NOTIFICATION_ICONS[notification.type] ?? Bell;
                        const unread = !notification.read_at;
                        return (
                          <li key={notification.id}>
                            <button
                              type="button"
                              onClick={() => markAsRead(notification.id)}
                              className={`flex w-full items-start gap-3 rounded-2xl px-3 py-3 text-left transition-colors hover:bg-white/80 ${unread ? "bg-white/60" : ""}`}
                            >
                              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-950 text-white">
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
                className={`${roundButton} overflow-visible bg-brand-950 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgb(11_42_18/0.6)]`}
              >
                <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full">
                  {session.avatarUrl ? <img src={session.avatarUrl} alt="" className="h-full w-full object-cover" /> : initial}
                </span>
                <span aria-hidden="true" className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#eef2ea] bg-brand-600" />
              </button>

              {showDropdown && (
                <div role="menu" aria-label="Account" className="glass absolute right-0 z-40 mt-3 w-64 overflow-hidden rounded-3xl p-2">
                  <div className="px-3 pb-3 pt-2">
                    <p className="truncate text-sm font-semibold text-ink">{displayName}</p>
                    {session.email && <p className="truncate text-xs text-ink-muted">{session.email}</p>}
                  </div>
                  {canOpenSettings && (
                    <>
                      <button type="button" role="menuitem" onClick={() => goTo("/settings")} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm text-ink hover:bg-white/80">
                        <User aria-hidden="true" className="h-4 w-4 text-ink-muted" />
                        Profile Settings
                      </button>
                      <button type="button" role="menuitem" onClick={() => goTo("/settings")} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm text-ink hover:bg-white/80">
                        <Settings aria-hidden="true" className="h-4 w-4 text-ink-muted" />
                        System Settings
                      </button>
                    </>
                  )}
                  <div className="mt-1 border-t border-ink/5 pt-1">
                    <button type="button" role="menuitem" onClick={handleLogout} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-medium text-red-700 hover:bg-red-50/80">
                      <LogOut aria-hidden="true" className="h-4 w-4" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
