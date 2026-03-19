import Header from "../components/common/header";
import Footer from "../components/common/footer";
import { LEGAL_LAST_UPDATED } from "../constants/legal";

export default function TermsPage() {
  return (
    <main className="min-h-screen flex flex-col bg-gray-50">
      <Header />

      <section className="hero-gradient text-white py-20">
        <div className="container mx-auto px-6 text-center">
          <h1 className="text-4xl md:text-5xl font-extrabold mb-4">Terms of Service</h1>
          <p className="text-lg text-white/90 max-w-2xl mx-auto">
            Terms governing the use of CRRDC public website pages, forms, and content.
          </p>
        </div>
      </section>

      <section className="py-14 flex-1">
        <div className="container mx-auto px-6 max-w-4xl">
          <div className="bg-white rounded-2xl shadow-md p-8 space-y-8">
            <div className="rounded-xl bg-[#f7f9f7] border border-[#1e6508]/10 px-4 py-3">
              <p className="text-sm text-gray-700">
                <span className="font-semibold text-[#1e6508]">Last updated:</span> {LEGAL_LAST_UPDATED}
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-[#1e6508] mb-3">Acceptable Use</h2>
              <p className="text-gray-700 leading-relaxed">
                You agree to use this website lawfully and not attempt to disrupt, compromise, or
                misuse CRRDC online services, forms, records, or public content.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-[#1e6508] mb-3">Content and Accuracy</h2>
              <p className="text-gray-700 leading-relaxed">
                CRRDC, under CLSU, strives to keep information accurate and up to date, but website
                content may be updated, revised, archived, or removed without prior notice.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-[#1e6508] mb-3">External Links</h2>
              <p className="text-gray-700 leading-relaxed">
                This site may include links to external websites. CRRDC is not responsible for the
                availability, content, or policies of third-party resources.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-[#1e6508] mb-3">Governing Law</h2>
              <p className="text-gray-700 leading-relaxed">
                These terms are governed by the laws and regulations of the Republic of the Philippines,
                together with applicable policies of Central Luzon State University.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-[#1e6508] mb-3">Updates to Terms</h2>
              <p className="text-gray-700 leading-relaxed">
                These terms may be updated as operational, legal, or policy requirements evolve.
                Continued use of this website indicates acceptance of the latest published version.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
