"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronsLeft, ChevronsRight, X } from "lucide-react";
import { canAccessRoute } from "@/utils/auth/rbac";
import { useSidebar } from "../../contexts/SidebarContext";
import { usePortalSession } from "../../contexts/PortalSessionContext";
import { PORTAL_NAV, isNavItemActive } from "./nav-config";

export default function Sidebar() {
  const pathname = usePathname();
  const session = usePortalSession();
  const { isCollapsed, isMobileOpen, toggleSidebar, closeMobileSidebar } = useSidebar();

  // Only show links this role can open.
  const groups = PORTAL_NAV.map((group) => ({
    ...group,
    items: group.items.filter((item) => canAccessRoute(session.role, item.href, session.email, session.rawRole)),
  })).filter((group) => group.items.length > 0);

  // Close the mobile drawer on navigation and with Escape.
  useEffect(() => {
    closeMobileSidebar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
  useEffect(() => {
    if (!isMobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && closeMobileSidebar();
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isMobileOpen, closeMobileSidebar]);

  // Collapsed rail only applies on desktop; the mobile drawer always shows labels.
  const collapsed = isCollapsed && !isMobileOpen;

  return (
    <>
      {isMobileOpen && (
        <div aria-hidden="true" className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={closeMobileSidebar} />
      )}

      <aside
        id="portal-sidebar"
        aria-label="Portal navigation"
        className={`fixed inset-y-0 left-0 z-50 flex h-screen flex-col bg-brand-950 text-white transition-[width,transform] duration-200 lg:sticky lg:translate-x-0 ${
          collapsed ? "lg:w-[4.5rem]" : "lg:w-64"
        } w-72 ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className={`flex h-16 shrink-0 items-center border-b border-white/10 px-4 ${collapsed ? "justify-center" : "justify-between"}`}>
          <Link href="/dashboard" className="flex min-w-0 items-center gap-3 rounded-md" aria-label="CRRDC Portal, go to dashboard">
            <img src="/images/crrdc.png" alt="" className="h-9 w-9 shrink-0" />
            {!collapsed && (
              <span className="min-w-0">
                <span className="block font-serif text-base font-semibold leading-tight">CRRDC</span>
                <span className="block text-xs text-white/60">Staff Portal</span>
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={closeMobileSidebar}
            aria-label="Close menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 lg:hidden"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {groups.map((group) => (
            <div key={group.label} className="mb-5 last:mb-0">
              {collapsed ? (
                <div aria-hidden="true" className="mx-auto mb-2 h-px w-6 bg-white/10" />
              ) : (
                <p className="mb-1.5 px-3 text-[0.6875rem] font-semibold uppercase tracking-wider text-white/45">{group.label}</p>
              )}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isNavItemActive(pathname, item.href);
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        aria-label={collapsed ? item.name : undefined}
                        title={collapsed ? item.name : undefined}
                        className={`relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                          collapsed ? "justify-center" : ""
                        } ${active ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/5 hover:text-white"}`}
                      >
                        {active && <span aria-hidden="true" className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-gold-400" />}
                        <Icon aria-hidden="true" className={`h-5 w-5 shrink-0 ${active ? "text-gold-400" : ""}`} />
                        {!collapsed && <span className="truncate">{item.name}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="hidden shrink-0 border-t border-white/10 p-3 lg:block">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            aria-controls="portal-sidebar"
            className={`flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm text-white/70 hover:bg-white/5 hover:text-white ${
              collapsed ? "justify-center" : ""
            }`}
          >
            {collapsed ? <ChevronsRight aria-hidden="true" className="h-5 w-5" /> : <ChevronsLeft aria-hidden="true" className="h-5 w-5" />}
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
