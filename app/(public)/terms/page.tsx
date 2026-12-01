import Header from "../components/common/header";
import Footer from "../components/common/footer";
import PageHero from "../components/common/page-hero";
import { LEGAL_LAST_UPDATED } from "../constants/legal";

export default function TermsPage() {
  return (
    <main className="flex min-h-screen flex-col bg-canvas">
      <Header />

      <PageHero
        title="Terms of Service"
        description="Terms governing the use of CRRDC public website pages, forms, and content."
      />

      <section className="flex-1 py-12 md:py-16">
        <div className="mx-auto max-w-3xl px-5 lg:px-8">
          <div className="space-y-10 rounded-2xl border border-line bg-white p-6 sm:p-10">
            <div className="rounded-lg border border-line bg-brand-50 px-4 py-3">
              <p className="text-sm text-ink-muted">
                <span className="font-semibold text-brand-800">Last updated:</span> {LEGAL_LAST_UPDATED}
              </p>
            </div>

            <div>
              <h2 className="mb-3 font-serif text-2xl font-semibold text-brand-900">Acceptable Use</h2>
              <p className="leading-relaxed text-ink-muted">
                You agree to use this website lawfully and not attempt to disrupt, compromise, or
                misuse CRRDC online services, forms, records, or public content.
              </p>
            </div>

            <div>
              <h2 className="mb-3 font-serif text-2xl font-semibold text-brand-900">Content and Accuracy</h2>
              <p className="leading-relaxed text-ink-muted">
                CRRDC, under CLSU, strives to keep information accurate and up to date, but website
                content may be updated, revised, archived, or removed without prior notice.
              </p>
            </div>

            <div>
              <h2 className="mb-3 font-serif text-2xl font-semibold text-brand-900">External Links</h2>
              <p className="leading-relaxed text-ink-muted">
                This site may include links to external websites. CRRDC is not responsible for the
                availability, content, or policies of third-party resources.
              </p>
            </div>

            <div>
              <h2 className="mb-3 font-serif text-2xl font-semibold text-brand-900">Governing Law</h2>
              <p className="leading-relaxed text-ink-muted">
                These terms are governed by the laws and regulations of the Republic of the Philippines,
                together with applicable policies of Central Luzon State University.
              </p>
            </div>

            <div>
              <h2 className="mb-3 font-serif text-2xl font-semibold text-brand-900">Updates to Terms</h2>
              <p className="leading-relaxed text-ink-muted">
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
