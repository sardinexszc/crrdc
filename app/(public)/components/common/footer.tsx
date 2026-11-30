import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";

const QUICK_LINKS = [
  { label: "Home", link: "/" },
  { label: "About Us", link: "/#about" },
  { label: "Our Mission", link: "/#mission" },
  { label: "Extension Activities", link: "/extension-activities" },
  { label: "Products", link: "/products" },
  { label: "Our Impact", link: "/#impact" },
  { label: "Activities", link: "/#activities" },
];

const linkClass = "text-white/75 transition-colors hover:text-gold-400";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-brand-950 text-white">
      <div className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-3">
              <img src="/images/crrdc.png" alt="" width={44} height={44} className="h-11 w-11" />
              <h2 className="font-serif text-lg font-semibold leading-snug">
                Crops and Resources Research and Development Center
              </h2>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-white/75">
              Dedicated to sustainable agricultural innovation and community empowerment through science and research.
            </p>

            <ul className="mt-6 space-y-3 text-sm text-white/75">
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
            <h3 id="footer-quick-links" className="text-sm font-semibold uppercase tracking-wider text-gold-400">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {QUICK_LINKS.map((item) => (
                <li key={item.label}>
                  <Link href={item.link} className={linkClass}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-labelledby="footer-resources">
            <h3 id="footer-resources" className="text-sm font-semibold uppercase tracking-wider text-gold-400">
              Resources
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a href="https://clsu.edu.ph/" target="_blank" rel="noopener noreferrer" className={linkClass}>
                  Central Luzon State University
                </a>
              </li>
              <li>
                <a href="https://clsu.edu.ph/news/" target="_blank" rel="noopener noreferrer" className={linkClass}>
                  Blog
                </a>
              </li>
              <li>
                <Link href="/#contact" className={linkClass}>FAQs</Link>
              </li>
            </ul>
          </nav>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-gold-400">Partners</h3>
            <p className="mt-4 text-sm leading-relaxed text-white/75">
              Working together with our academic and agricultural partners.
            </p>
            <div className="mt-4 flex items-center gap-3">
              <img src="/images/CLSU.png" alt="CLSU Logo" width={48} height={48} loading="lazy" className="h-12 w-12 rounded-lg bg-white p-1" />
              <img src="/images/crrdc.png" alt="CRRDC Logo" width={48} height={48} loading="lazy" className="h-12 w-12 rounded-lg bg-white p-1" />
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-6 text-sm text-white/70 md:flex-row lg:px-8">
          <p>&copy; {currentYear} Crops and Resources Research and Development Center. All rights reserved.</p>
          <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            <li><Link href="/privacy" className={linkClass}>Privacy Policy</Link></li>
            <li><Link href="/terms" className={linkClass}>Terms of Service</Link></li>
            <li><Link href="/sitemap" className={linkClass}>Sitemap</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
