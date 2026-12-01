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
          <div className="space-y-10 rounded-[1.75rem] glass p-6 sm:p-10">
            <div className="rounded-lg border border-moss-950/10 bg-sage-100 px-4 py-3">
              <p className="text-sm text-moss-700">
                <span className="font-semibold text-moss-900">Last updated:</span> {LEGAL_LAST_UPDATED}
              </p>
            </div>

            <div>
              <h2 className="mb-3 text-2xl font-semibold tracking-tight text-moss-950">Information We Collect</h2>
              <p className="leading-relaxed text-moss-700">
                The Crops and Resources Research and Development Center (CRRDC), under Central Luzon
                State University (CLSU), collects information you provide through contact forms and
                service inquiries, including your name, email address, subject, and message details.
              </p>
            </div>

            <div>
              <h2 className="mb-3 text-2xl font-semibold tracking-tight text-moss-950">How We Use Information</h2>
              <p className="leading-relaxed text-moss-700">
                Submitted information is used by authorized CRRDC/CLSU personnel to respond to your
                inquiries, process service requests, and improve official communication with
                stakeholders and partners.
              </p>
            </div>

            <div>
              <h2 className="mb-3 text-2xl font-semibold tracking-tight text-moss-950">Data Protection</h2>
              <p className="leading-relaxed text-moss-700">
                We apply reasonable administrative and technical safeguards to protect submitted data
                against unauthorized access, disclosure, alteration, or misuse, consistent with public
                institution data handling practices.
              </p>
            </div>

            <div>
              <h2 className="mb-3 text-2xl font-semibold tracking-tight text-moss-950">Legal Basis and Compliance</h2>
              <p className="leading-relaxed text-moss-700">
                CRRDC processes personal information in accordance with applicable Philippine laws,
                including the Data Privacy Act of 2012 (Republic Act No. 10173), and relevant CLSU
                institutional policies.
              </p>
            </div>

            <div>
              <h2 className="mb-3 text-2xl font-semibold tracking-tight text-moss-950">Contact</h2>
              <p className="leading-relaxed text-moss-700">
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
