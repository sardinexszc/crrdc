import Link from "next/link";
import Header from "../components/common/header";
import Footer from "../components/common/footer";
import PageHero from "../components/common/page-hero";

const siteSections = [
  { label: "Home", href: "/" },
  { label: "About", href: "/#about" },
  { label: "Mission", href: "/#mission" },
  { label: "Impact", href: "/#impact" },
  { label: "Activities", href: "/#activities" },
  { label: "Services", href: "/services" },
  { label: "Extension Activities", href: "/extension-activities" },
  { label: "Products", href: "/products" },
  { label: "Contact", href: "/#contact" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms of Service", href: "/terms" },
];

export default function SitemapPage() {
  return (
    <main className="flex min-h-screen flex-col bg-canvas">
      <Header />

      <PageHero
        title="Sitemap"
        description="Quick access to core CRRDC public pages and sections."
      />

      <section className="flex-1 py-12 md:py-16">
        <div className="mx-auto max-w-3xl px-5 lg:px-8">
          <div className="rounded-[1.75rem] glass p-6 sm:p-8">
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {siteSections.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="flex items-center justify-between rounded-lg border border-moss-950/10 px-4 py-3 font-semibold text-moss-900 transition-colors hover:border-moss-950/30 hover:bg-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
