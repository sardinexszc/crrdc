import Link from "next/link";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative bg-[#1e6508] text-white py-16 overflow-hidden">
      {/* Subtle background image overlay */}
      <div className="absolute inset-0 opacity-15">
        <img
          src="https://clsu.edu.ph/storage/img/home/why-choose/wc5.jpg"
          alt="CRRDC Background"
          className="object-cover w-full h-full"
        />
      </div>

      <div className="relative z-10 container mx-auto px-6 lg:px-12">
        {/* Main grid */}
        <div className="grid gap-10 md:grid-cols-4">
          {/* Organization Info + Address */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <h3 className="text-xl font-bold leading-tight">
                Crops and Resources Research and Development Center
              </h3>
            </div>


            <p className="text-gray-300 text-sm leading-relaxed mb-6">
              Dedicated to sustainable agricultural innovation and community
              empowerment through science and research.
            </p>

            {/* Contact Info */}
            <div className="space-y-3 text-gray-300 text-sm">
              <div className="flex items-start gap-3">
                <i className="fas fa-map-marker-alt text-[#fbd502] mt-1"></i>
                <p>Central Luzon State University, Science City of Muñoz, Nueva Ecija, 3120
                </p>
              </div>
              <div className="flex items-center gap-3">
                <i className="fas fa-phone-alt text-[#fbd502]"></i>
                <p>+63 9537 267 511</p>
              </div>

              <div className="flex items-center gap-3">
                <i className="fas fa-envelope text-[#fbd502]"></i>
                <p>researchoffice@clsu.edu.ph</p>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-lg font-semibold mb-4 border-b border-[#fbd502]/40 pb-2 inline-block">
              Quick Links
            </h4>
            <ul className="space-y-2 text-sm">
              {[
                { label: "Home", link: "/" },
                { label: "About Us", link: "/#about" },
                { label: "Our Mission", link: "/#mission" },
                { label: "Extension Activities", link: "/extension-activities" },
                { label: "Products", link: "/products" },
                { label: "Our Impact", link: "/#impact" },
                { label: "Activities", link: "/#activities" },
              ].map((item, index) => (
                <li key={index}>
                  <Link
                    href={item.link}
                    className="text-gray-300 hover:text-[#fbd502] transition duration-300"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h4 className="text-lg font-semibold mb-4 border-b border-[#fbd502]/40 pb-2 inline-block">
              Resources
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  href="https://clsu.edu.ph/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-300 hover:text-[#fbd502] transition duration-300"
                >
                  Central Luzon State University
                </a>
              </li>
              <li>
                <a
                  href="https://clsu.edu.ph/news/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-300 hover:text-[#fbd502] transition duration-300"
                >
                  Blog
                </a>
              </li>
              <li>
                <Link
                  href="/#contact"
                  className="text-gray-300 hover:text-[#fbd502] transition duration-300"
                >
                  FAQs
                </Link>
              </li>
            </ul>
          </div>

          {/* Partners */}
          <div>
            <h4 className="text-lg font-semibold mb-4 border-b border-[#fbd502]/40 pb-2 inline-block">
              Partners
            </h4>
            <p className="text-gray-300 text-sm mb-4 leading-relaxed">
              Working together with our academic and agricultural partners.
            </p>
            <div className="flex items-center gap-4">
              <img
                src="/images/CLSU.png"
                alt="CLSU Logo"
                width={44}
                height={44}
                className="h-11 w-auto rounded-md bg-white p-1"
              />
              <img
                src="/images/crrdc.png"
                alt="CRRDC Logo"
                width={44}
                height={44}
                className="h-11 w-auto rounded-md bg-white p-1"
              />
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-gray-700 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center text-center md:text-left">
          <p className="text-gray-300 text-sm mb-4 md:mb-0">
            &copy; {currentYear} Crops and Resources Research and Development
            Center. All rights reserved.
          </p>
          <div className="flex flex-wrap justify-center space-x-6 text-sm">
            <Link
              href="/privacy"
              className="text-gray-300 hover:text-[#fbd502] transition duration-300"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="text-gray-300 hover:text-[#fbd502] transition duration-300"
            >
              Terms of Service
            </Link>
            <Link
              href="/sitemap"
              className="text-gray-300 hover:text-[#fbd502] transition duration-300"
            >
              Sitemap
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
