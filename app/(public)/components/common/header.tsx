"use client";

import { useState } from "react";
import Link from "next/link";

export default function Header() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header id="header" className="fixed top-0 left-0 right-0 z-50 w-full shadow-md">
      {/* 🔹 Top Bar */}
      <div className="bg-[#145006] text-white text-sm py-1 px-6 flex justify-between items-center">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-2">
            <i className="fas fa-envelope text-yellow-400"></i>
            researchoffice@clsu.edu.ph
          </span>
          <span className="flex items-center gap-2">
            <i className="fas fa-phone-alt text-yellow-400"></i>
            +63 9537 267 511
          </span>
        </div>
      </div>

      {/* 🔹 Main Navigation */}
      <nav className="bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] text-white py-4 md:py-5">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex justify-between items-center">
          
          {/* Left: Logo */}
          <Link href="/" className="flex items-center gap-2 sm:gap-3">
            <img
              src="/images/crrdc.png"
              alt="CRRDC Logo"
              width={48}
              height={48}
              className="h-10 sm:h-12 w-auto"
            />
            <span className="text-xl sm:text-2xl font-extrabold tracking-wide">
              CRRDC
            </span>
          </Link>

          {/* Middle: Navigation */}
          <div className="hidden md:flex items-center space-x-6 lg:space-x-8">
            <Link href="/" className="nav-link">Home</Link>
            <Link href="/#about" className="nav-link">About</Link>
            <Link href="/#mission" className="nav-link">Mission</Link>
            <Link href="/#impact" className="nav-link">Impact</Link>
            <Link href="/#activities" className="nav-link">Activities</Link>
            <Link href="/services" className="nav-link">Services</Link>
            <Link href="/extension-activities" className="nav-link">Extension</Link>
          </div>

          {/* Right: Icon */}
          <div className="hidden md:flex items-center gap-4">
            {/* Contact Button */}
            <Link
              href="/#contact"
              className="flex items-center gap-2 px-4 py-2 rounded-full
                        border border-yellow-400 text-yellow-400
                        font-semibold hover:bg-yellow-400 hover:text-[#1e6508]
                        transition-colors duration-300"
            >
              <i className="fas fa-envelope"></i>
              <span>Get In Touch</span>
            </Link>

            {/* Products Button */}
            <Link
              href="/products"
              className="flex items-center gap-2 px-4 py-2 rounded-full
                        border border-green-400 text-green-400
                        font-semibold hover:bg-green-400 hover:text-[#1e6508]
                        transition-colors duration-300"
            >
              <i className="fas fa-shopping-bag"></i>
              <span>Shop Now</span>
            </Link>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="md:hidden text-white focus:outline-none"
          >
            <i className={`fas ${isOpen ? "fa-times" : "fa-bars"} text-2xl`}></i>
          </button>
        </div>

        {/* Mobile Dropdown */}
        {isOpen && (
          <div className="md:hidden bg-[#1e6508]/95 flex flex-col items-start px-6 py-4 space-y-3 border-t border-yellow-400/30 animate-slideDown">
            <Link href="/" className="mobile-link" onClick={() => setIsOpen(false)}>Home</Link>
            <Link href="/#about" className="mobile-link" onClick={() => setIsOpen(false)}>About</Link>
            <Link href="/#mission" className="mobile-link" onClick={() => setIsOpen(false)}>Mission</Link>
            <Link href="/#impact" className="mobile-link" onClick={() => setIsOpen(false)}>Impact</Link>
            <Link href="/#activities" className="mobile-link" onClick={() => setIsOpen(false)}>Activities</Link>
            <Link href="/services" className="mobile-link" onClick={() => setIsOpen(false)}>Services</Link>
            <Link href="/extension-activities" className="mobile-link" onClick={() => setIsOpen(false)}>Extension</Link>
            <Link href="/#contact" className="btn-highlight-alt w-full justify-center flex items-center gap-2" onClick={() => setIsOpen(false)}>
              <i className="fas fa-envelope"></i> Contact
            </Link>
            <Link href="/products" className="btn-highlight w-full justify-center flex items-center gap-2" onClick={() => setIsOpen(false)}>
              <i className="fas fa-shopping-bag"></i> Products
            </Link>
          </div>
        )}
      </nav>
    </header>
  );
}
