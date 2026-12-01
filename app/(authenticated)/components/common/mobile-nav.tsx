"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreHorizontal, X } from "lucide-react";
import { useNavMenu } from "../../contexts/NavMenuContext";
import { MOBILE_TAB_PRIORITY, isNavItemActive } from "./nav-config";
import { usePortalNav } from "./use-portal-nav";

const TAB_SLOTS = 4;

// Small screens: a floating glass tab bar with the first few modules plus "More",
// and a bottom sheet with the full menu.
export default function MobileNav() {
  const pathname = usePathname();
  const { groups, items } = usePortalNav();
  const { isMenuOpen, openMenu, closeMenu } = useNavMenu();
  const sheetRef = useRef<HTMLDivElement>(null);

  const rank = (href: string) => {
    const index = MOBILE_TAB_PRIORITY.indexOf(href);
    return index === -1 ? MOBILE_TAB_PRIORITY.length : index;
  };
  const ordered = [...items].sort((a, b) => rank(a.href) - rank(b.href));
  const needsMore = ordered.length > TAB_SLOTS + 1;
  const tabs = needsMore ? ordered.slice(0, TAB_SLOTS) : ordered;
  const moreActive = needsMore && !tabs.some((item) => isNavItemActive(pathname, item.href));

  // Close the sheet on navigation.
  useEffect(() => {
    closeMenu();
  }, [pathname, closeMenu]);

  // Escape closes; focus moves into the sheet and is restored on close.
  useEffect(() => {
    if (!isMenuOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    sheetRef.current?.querySelector<HTMLElement>("a, button")?.focus();
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && closeMenu();
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [isMenuOpen, closeMenu]);

  return (
    <>
      <nav aria-label="Portal navigation" className="fixed inset-x-3 bottom-3 z-30 lg:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
        <ul className="glass-bar mx-auto flex max-w-md items-stretch gap-1 rounded-[1.75rem] p-1.5">
          {tabs.map((item) => {
            const active = isNavItemActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href} className="min-w-0 flex-1">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-14 flex-col items-center justify-center gap-1 rounded-[1.35rem] text-[0.6875rem] font-medium transition-colors ${
                    active ? "bg-brand-950 text-white shadow-[0_8px_18px_-8px_rgb(11_42_18/0.7)]" : "text-ink-muted hover:text-ink"
                  }`}
                >
                  <Icon aria-hidden="true" className={`h-5 w-5 ${active ? "text-gold-400" : ""}`} />
                  <span className="max-w-full truncate px-1">{item.short}</span>
                </Link>
              </li>
            );
          })}
          {needsMore && (
            <li className="min-w-0 flex-1">
              <button
                type="button"
                onClick={openMenu}
                aria-haspopup="dialog"
                aria-expanded={isMenuOpen}
                className={`flex h-14 w-full flex-col items-center justify-center gap-1 rounded-[1.35rem] text-[0.6875rem] font-medium transition-colors ${
                  moreActive ? "bg-brand-950 text-white" : "text-ink-muted hover:text-ink"
                }`}
              >
                <MoreHorizontal aria-hidden="true" className={`h-5 w-5 ${moreActive ? "text-gold-400" : ""}`} />
                More
              </button>
            </li>
          )}
        </ul>
      </nav>

      {isMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div aria-hidden="true" className="absolute inset-0 bg-brand-950/30 backdrop-blur-[2px]" onClick={closeMenu} />
          <div
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="glass absolute inset-x-3 bottom-3 max-h-[80vh] overflow-y-auto rounded-[2rem] p-4"
            style={{ marginBottom: "env(safe-area-inset-bottom)" }}
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <p className="text-base font-semibold tracking-tight text-ink">Menu</p>
              <button
                type="button"
                onClick={closeMenu}
                aria-label="Close menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/70 text-ink hover:bg-white"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>
            {groups.map((group) => (
              <div key={group.label} className="mb-4 last:mb-0">
                <p className="mb-1.5 px-2 text-[0.6875rem] font-semibold uppercase tracking-wider text-ink-muted">{group.label}</p>
                <ul className="grid grid-cols-2 gap-2">
                  {group.items.map((item) => {
                    const active = isNavItemActive(pathname, item.href);
                    const Icon = item.icon;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          className={`flex h-full min-h-14 items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-colors ${
                            active ? "bg-brand-950 text-white" : "bg-white/60 text-ink hover:bg-white"
                          }`}
                        >
                          <Icon aria-hidden="true" className={`h-5 w-5 shrink-0 ${active ? "text-gold-400" : "text-brand-800"}`} />
                          <span className="min-w-0 leading-snug">{item.name}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
