import Link from "next/link";
import Header from "../components/common/header";
import Footer from "../components/common/footer";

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
    <main className="min-h-screen flex flex-col bg-gray-50">
      <Header />

      <section className="hero-gradient text-white py-20">
        <div className="container mx-auto px-6 text-center">
          <h1 className="text-4xl md:text-5xl font-extrabold mb-4">Sitemap</h1>
          <p className="text-lg text-white/90 max-w-2xl mx-auto">
            Quick access to core CRRDC public pages and sections.
          </p>
        </div>
      </section>

      <section className="py-14 flex-1">
        <div className="container mx-auto px-6 max-w-4xl">
          <div className="bg-white rounded-2xl shadow-md p-8">
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {siteSections.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="block rounded-xl border border-gray-200 px-4 py-3 text-[#1e6508] font-semibold hover:bg-[#f7f9f7] transition-colors"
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
