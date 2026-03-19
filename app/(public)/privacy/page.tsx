import Header from "../components/common/header";
import Footer from "../components/common/footer";
import { LEGAL_LAST_UPDATED } from "../constants/legal";

export default function PrivacyPage() {
  return (
    <main className="min-h-screen flex flex-col bg-gray-50">
      <Header />

      <section className="hero-gradient text-white py-20">
        <div className="container mx-auto px-6 text-center">
          <h1 className="text-4xl md:text-5xl font-extrabold mb-4">Privacy Policy</h1>
          <p className="text-lg text-white/90 max-w-2xl mx-auto">
            How CRRDC collects, uses, and safeguards information submitted through this website.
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
              <h2 className="text-2xl font-bold text-[#1e6508] mb-3">Information We Collect</h2>
              <p className="text-gray-700 leading-relaxed">
                The Crops and Resources Research and Development Center (CRRDC), under Central Luzon
                State University (CLSU), collects information you provide through contact forms and
                service inquiries, including your name, email address, subject, and message details.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-[#1e6508] mb-3">How We Use Information</h2>
              <p className="text-gray-700 leading-relaxed">
                Submitted information is used by authorized CRRDC/CLSU personnel to respond to your
                inquiries, process service requests, and improve official communication with
                stakeholders and partners.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-[#1e6508] mb-3">Data Protection</h2>
              <p className="text-gray-700 leading-relaxed">
                We apply reasonable administrative and technical safeguards to protect submitted data
                against unauthorized access, disclosure, alteration, or misuse, consistent with public
                institution data handling practices.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-[#1e6508] mb-3">Legal Basis and Compliance</h2>
              <p className="text-gray-700 leading-relaxed">
                CRRDC processes personal information in accordance with applicable Philippine laws,
                including the Data Privacy Act of 2012 (Republic Act No. 10173), and relevant CLSU
                institutional policies.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-[#1e6508] mb-3">Contact</h2>
              <p className="text-gray-700 leading-relaxed">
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
