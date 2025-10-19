"use client";

export default function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200 py-4 px-6">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <p className="text-sm text-gray-600">
          © {new Date().getFullYear()} Crops and Resources Research and Development Center. All rights reserved.
        </p>
        <div className="flex items-center gap-6 text-sm text-gray-600">
          <a href="#" className="hover:text-[#1e6508] transition-colors">
            Privacy Policy
          </a>
          <a href="#" className="hover:text-[#1e6508] transition-colors">
            Terms of Service
          </a>
          <a href="#" className="hover:text-[#1e6508] transition-colors">
            Support
          </a>
        </div>
      </div>
    </footer>
  );
}