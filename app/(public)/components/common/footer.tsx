import Link from "next/link";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";

const QUICK_LINKS = [
  { label: "Home", link: "/" },
  { label: "About Us", link: "/#about" },
  { label: "Our Mission", link: "/#mission" },
  { label: "Extension Activities", link: "/extension-activities" },
  { label: "Products", link: "/products" },
  { label: "Our Impact", link: "/#impact" },
  { label: "Activities", link: "/#activities" },
];

const linkClass = "text-white/60 transition-colors hover:text-white";
const headingClass = "font-mono text-[0.6875rem] font-medium uppercase tracking-[0.18em] text-white/40";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="px-3 pb-3 sm:px-5 sm:pb-5">
      <div className="relative isolate overflow-hidden rounded-[2rem] bg-moss-950 text-white sm:rounded-[2.5rem]">
        <div aria-hidden="true" className="absolute -left-32 -top-40 -z-10 h-96 w-96 rounded-full bg-moss-500/25 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-40 right-0 -z-10 h-96 w-96 rounded-full bg-gold-400/10 blur-3xl" />

        <div className="mx-auto max-w-6xl px-6 pt-14 sm:px-10 lg:px-8 lg:pt-20">
          <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
            <div>
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 backdrop-blur">
                  <img src="/images/crrdc.png" alt="" width={36} height={36} className="h-9 w-9" />
                </span>
                <h2 className="text-base font-medium leading-snug tracking-tight">
                  Crops and Resources Research and Development Center
                </h2>
              </div>
              <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/60">
                Dedicated to sustainable agricultural innovation and community empowerment through science and research.
              </p>

              <ul className="mt-7 space-y-3 text-sm text-white/60">
                <li className="flex gap-3">
                  <MapPin aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                  <span>Central Luzon State University, Science City of Muñoz, Nueva Ecija, 3120</span>
                </li>
                <li className="flex gap-3">
                  <Phone aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                  <a href="tel:+639537267511" className={linkClass}>+63 9537 267 511</a>
                </li>
                <li className="flex gap-3">
                  <Mail aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                  <a href="mailto:researchoffice@clsu.edu.ph" className={linkClass}>researchoffice@clsu.edu.ph</a>
                </li>
              </ul>
            </div>

            <nav aria-labelledby="footer-quick-links">
              <h3 id="footer-quick-links" className={headingClass}>Quick Links</h3>
              <ul className="mt-5 space-y-2.5 text-sm">
                {QUICK_LINKS.map((item) => (
                  <li key={item.label}>
                    <Link href={item.link} className={linkClass}>{item.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-labelledby="footer-resources">
              <h3 id="footer-resources" className={headingClass}>Resources</h3>
              <ul className="mt-5 space-y-2.5 text-sm">
                <li>
                  <a href="https://clsu.edu.ph/" target="_blank" rel="noopener noreferrer" className={linkClass}>
                    Central Luzon State University <ArrowUpRight aria-hidden="true" className="inline h-3.5 w-3.5 align-[-2px]" />
                  </a>
                </li>
                <li>
                  <a href="https://clsu.edu.ph/news/" target="_blank" rel="noopener noreferrer" className={linkClass}>
                    Blog <ArrowUpRight aria-hidden="true" className="inline h-3.5 w-3.5 align-[-2px]" />
                  </a>
                </li>
                <li>
                  <Link href="/#contact" className={linkClass}>FAQs</Link>
                </li>
              </ul>
            </nav>

            <div>
              <h3 className={headingClass}>Partners</h3>
              <p className="mt-5 text-sm leading-relaxed text-white/60">
                Working together with our academic and agricultural partners.
              </p>
              <div className="mt-5 flex items-center gap-3">
                <img src="/images/CLSU.png" alt="CLSU Logo" width={52} height={52} loading="lazy" className="h-13 w-13 rounded-2xl border border-white/10 bg-white/90 p-1.5" />
                <img src="/images/crrdc.png" alt="CRRDC Logo" width={52} height={52} loading="lazy" className="h-13 w-13 rounded-2xl border border-white/10 bg-white/90 p-1.5" />
              </div>
            </div>
          </div>

          {/* Oversized wordmark */}
          <p
            aria-hidden="true"
            className="pointer-events-none mt-14 select-none font-display bg-gradient-to-b from-white/25 to-white/0 bg-clip-text text-center text-[22vw] font-semibold leading-[0.8] tracking-tighter text-transparent lg:text-[15rem]"
          >
            CRRDC
          </p>
        </div>

        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-6 text-xs text-white/50 sm:px-10 md:flex-row lg:px-8">
            <p>&copy; {currentYear} Crops and Resources Research and Development Center. All rights reserved.</p>
            <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2">
              <li><Link href="/privacy" className={linkClass}>Privacy Policy</Link></li>
              <li><Link href="/terms" className={linkClass}>Terms of Service</Link></li>
              <li><Link href="/sitemap" className={linkClass}>Sitemap</Link></li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
