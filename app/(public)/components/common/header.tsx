"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Mail, Menu, Phone, ShoppingBag, X } from "lucide-react";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/#about", label: "About" },
  { href: "/#mission", label: "Mission" },
  { href: "/#impact", label: "Impact" },
  { href: "/#activities", label: "Activities" },
  { href: "/services", label: "Services" },
  { href: "/extension-activities", label: "Extension" },
];

export default function Header() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  // Close the mobile menu on navigation and with Escape.
  useEffect(() => setIsOpen(false), [pathname]);
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && setIsOpen(false);
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  // Firmer glass once the page has scrolled under the bar.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : !href.includes("#") && pathname.startsWith(href));

  return (
    <header id="header" className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
      <nav
        aria-label="Main"
        className={`mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 rounded-full border pl-2 pr-2 transition-[background-color,box-shadow,border-color] duration-300 sm:h-16 ${
          scrolled
            ? "border-white/80 bg-white/70 shadow-[0_12px_32px_-16px_rgb(18_24_18/0.35)] backdrop-blur-xl"
            : "border-white/60 bg-white/45 backdrop-blur-md"
        }`}
      >
        <Link href="/" className="flex min-w-0 items-center gap-2.5 rounded-full pr-2">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-moss-950 sm:h-11 sm:w-11">
            <img src="/images/crrdc.png" alt="" width={32} height={32} className="h-7 w-7 sm:h-8 sm:w-8" />
          </span>
          <span className="leading-none">
            <span className="block font-display text-[0.95rem] font-bold tracking-tight text-moss-950">CRRDC</span>
            <span className="mt-0.5 hidden text-[0.6875rem] text-moss-700 sm:block">Central Luzon State University</span>
          </span>
        </Link>

        <ul className="hidden items-center gap-0.5 lg:flex">
          {NAV_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                    active ? "bg-moss-950 text-white" : "text-moss-900/75 hover:bg-white/80 hover:text-moss-950"
                  }`}
                >
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-1.5">
          <Link
            href="/products"
            className="hidden h-11 items-center gap-2 rounded-full px-4 text-sm font-medium text-moss-900 transition-colors hover:bg-white/80 sm:inline-flex"
          >
            <ShoppingBag aria-hidden="true" className="h-4 w-4" />
            Shop
          </Link>
          <Link
            href="/#contact"
            className="group hidden h-11 items-center gap-2 rounded-full bg-moss-950 pl-5 pr-1.5 text-sm font-medium text-white transition-colors hover:bg-moss-900 sm:inline-flex"
          >
            Get in touch
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold-400 text-moss-950 transition-transform group-hover:rotate-45">
              <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setIsOpen((open) => !open)}
            aria-expanded={isOpen}
            aria-controls="site-mobile-menu"
            aria-label={isOpen ? "Close menu" : "Open menu"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-moss-950 text-white sm:h-11 sm:w-11 lg:hidden"
          >
            {isOpen ? <X aria-hidden="true" className="h-5 w-5" /> : <Menu aria-hidden="true" className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {isOpen && (
        <div
          id="site-mobile-menu"
          className="fixed inset-x-3 bottom-3 top-[4.75rem] overflow-y-auto rounded-[2rem] border border-white/70 bg-canvas/85 p-6 shadow-[0_30px_60px_-24px_rgb(18_24_18/0.45)] backdrop-blur-2xl sm:inset-x-5 sm:top-[5.5rem] lg:hidden"
        >
          <ul className="space-y-1">
            {NAV_LINKS.map((link, index) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => setIsOpen(false)}
                  aria-current={isActive(link.href) ? "page" : undefined}
                  className="flex items-baseline gap-4 rounded-2xl px-3 py-3 font-display text-3xl font-semibold tracking-tight text-moss-950 hover:bg-white/70"
                >
                  <span className="w-6 font-mono text-xs font-medium tabular-nums text-moss-500">{String(index + 1).padStart(2, "0")}</span>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-8 grid grid-cols-2 gap-3">
            <Link
              href="/#contact"
              onClick={() => setIsOpen(false)}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-moss-950 font-medium text-white"
            >
              <Mail aria-hidden="true" className="h-4 w-4 text-gold-400" /> Contact
            </Link>
            <Link
              href="/products"
              onClick={() => setIsOpen(false)}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-moss-950/15 bg-white/70 font-medium text-moss-950"
            >
              <ShoppingBag aria-hidden="true" className="h-4 w-4" /> Products
            </Link>
          </div>
          <div className="mt-8 space-y-2 border-t border-moss-950/10 pt-6 text-sm text-moss-700">
            <a href="mailto:researchoffice@clsu.edu.ph" className="flex items-center gap-2">
              <Mail aria-hidden="true" className="h-4 w-4" /> researchoffice@clsu.edu.ph
            </a>
            <a href="tel:+639537267511" className="flex items-center gap-2">
              <Phone aria-hidden="true" className="h-4 w-4" /> +63 9537 267 511
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
