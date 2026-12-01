import Header from "../components/common/header";
import Footer from "../components/common/footer";
import PageHero from "../components/common/page-hero";
import { LEGAL_LAST_UPDATED } from "../constants/legal";

export default function PrivacyPage() {
  return (
    <main className="flex min-h-screen flex-col bg-canvas">
      <Header />

      <PageHero
        title="Privacy Policy"
        description="How CRRDC collects, uses, and safeguards information submitted through this website."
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
              <h2 className="mb-3 font-serif text-2xl font-semibold text-brand-900">Information We Collect</h2>
              <p className="leading-relaxed text-ink-muted">
                The Crops and Resources Research and Development Center (CRRDC), under Central Luzon
                State University (CLSU), collects information you provide through contact forms and
                service inquiries, including your name, email address, subject, and message details.
              </p>
            </div>

            <div>
              <h2 className="mb-3 font-serif text-2xl font-semibold text-brand-900">How We Use Information</h2>
              <p className="leading-relaxed text-ink-muted">
                Submitted information is used by authorized CRRDC/CLSU personnel to respond to your
                inquiries, process service requests, and improve official communication with
                stakeholders and partners.
              </p>
            </div>

            <div>
              <h2 className="mb-3 font-serif text-2xl font-semibold text-brand-900">Data Protection</h2>
              <p className="leading-relaxed text-ink-muted">
                We apply reasonable administrative and technical safeguards to protect submitted data
                against unauthorized access, disclosure, alteration, or misuse, consistent with public
                institution data handling practices.
              </p>
            </div>

            <div>
              <h2 className="mb-3 font-serif text-2xl font-semibold text-brand-900">Legal Basis and Compliance</h2>
              <p className="leading-relaxed text-ink-muted">
                CRRDC processes personal information in accordance with applicable Philippine laws,
                including the Data Privacy Act of 2012 (Republic Act No. 10173), and relevant CLSU
                institutional policies.
              </p>
            </div>

            <div>
              <h2 className="mb-3 font-serif text-2xl font-semibold text-brand-900">Contact</h2>
              <p className="leading-relaxed text-ink-muted">
                For privacy-related concerns, requests, or clarifications, please contact CRRDC through
                the website contact section or official CLSU communication channels.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
