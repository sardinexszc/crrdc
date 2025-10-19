"use client";

import { useEffect, useState } from "react";

export default function ScrollToTop() {
  const [isVisible, setIsVisible] = useState(false);
  const [ripple, setRipple] = useState(false);

  // Show button after scrolling down
  useEffect(() => {
    const handleScroll = () => setIsVisible(window.scrollY > 300);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleClick = () => {
    setRipple(true);
    setTimeout(() => setRipple(false), 400);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      {isVisible && (
        <button
          onClick={handleClick}
          aria-label="Scroll to top"
          className={`fixed bottom-6 right-6 sm:bottom-8 sm:right-8 z-50
                     w-12 h-12 sm:w-14 sm:h-14 rounded-full
                     bg-gradient-to-tr from-[#1e6508] to-[#2a8f0c]
                     text-white shadow-lg hover:shadow-2xl
                     flex items-center justify-center
                     transform hover:-translate-y-1 hover:scale-110
                     transition-all duration-300 focus:outline-none overflow-hidden`}
        >
          <i className="fas fa-arrow-up text-lg sm:text-xl"></i>
          {/* Ripple effect */}
          {ripple && (
            <span className="absolute w-6 h-6 sm:w-8 sm:h-8 bg-white/30 rounded-full animate-ping"></span>
          )}
        </button>
      )}
    </>
  );
}
