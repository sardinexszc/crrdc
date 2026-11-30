"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail, Menu, Phone, ShoppingBag, X } from "lucide-react";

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
  const pathname = usePathname();

  // Close the mobile menu on navigation and with Escape.
  useEffect(() => setIsOpen(false), [pathname]);
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && setIsOpen(false);
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : !href.includes("#") && pathname.startsWith(href));

  return (
    <header id="header" className="fixed inset-x-0 top-0 z-50">
      {/* Contact strip */}
      <div className="hidden sm:block bg-brand-950 text-white/80 text-xs">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-5 py-1.5 lg:px-8">
          <a href="mailto:researchoffice@clsu.edu.ph" className="inline-flex items-center gap-2 hover:text-white">
            <Mail aria-hidden="true" className="h-3.5 w-3.5 text-gold-400" />
            researchoffice@clsu.edu.ph
          </a>
          <a href="tel:+639537267511" className="inline-flex items-center gap-2 hover:text-white">
            <Phone aria-hidden="true" className="h-3.5 w-3.5 text-gold-400" />
            +63 9537 267 511
          </a>
        </div>
      </div>

      <nav aria-label="Main" className="bg-brand-900 text-white border-b border-white/10 shadow-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 lg:px-8">
          <Link href="/" className="flex items-center gap-3 rounded-md">
            <img src="/images/crrdc.png" alt="" width={40} height={40} className="h-10 w-10" />
            <span className="font-serif text-xl font-semibold tracking-wide">CRRDC</span>
          </Link>

          <ul className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={isActive(link.href) ? "page" : undefined}
                  className={`rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-white/10 hover:text-white ${
                    isActive(link.href) ? "text-gold-400" : "text-white/85"
                  }`}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="hidden items-center gap-2 lg:flex">
            <Link
              href="/#contact"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-gold-400 px-4 text-sm font-semibold text-brand-950 transition-colors hover:bg-gold-300"
            >
              <Mail aria-hidden="true" className="h-4 w-4" />
              Get In Touch
            </Link>
            <Link
              href="/products"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/30 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              <ShoppingBag aria-hidden="true" className="h-4 w-4" />
              Shop Now
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen((open) => !open)}
            aria-expanded={isOpen}
            aria-controls="site-mobile-menu"
            aria-label={isOpen ? "Close menu" : "Open menu"}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-white hover:bg-white/10 lg:hidden"
          >
            {isOpen ? <X aria-hidden="true" className="h-6 w-6" /> : <Menu aria-hidden="true" className="h-6 w-6" />}
          </button>
        </div>

        {isOpen && (
          <div id="site-mobile-menu" className="border-t border-white/10 bg-brand-900 lg:hidden">
            <ul className="mx-auto max-w-6xl space-y-1 px-5 py-4">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setIsOpen(false)}
                    className="block rounded-lg px-3 py-3 text-base font-medium text-white/90 hover:bg-white/10"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mx-auto grid max-w-6xl grid-cols-2 gap-3 px-5 pb-5">
              <Link
                href="/#contact"
                onClick={() => setIsOpen(false)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-gold-400 font-semibold text-brand-950"
              >
                <Mail aria-hidden="true" className="h-4 w-4" /> Contact
              </Link>
              <Link
                href="/products"
                onClick={() => setIsOpen(false)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-white/30 font-semibold text-white"
              >
                <ShoppingBag aria-hidden="true" className="h-4 w-4" /> Products
              </Link>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
