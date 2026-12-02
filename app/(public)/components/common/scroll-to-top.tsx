"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

export default function ScrollToTop() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsVisible(window.scrollY > 300);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (!isVisible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Scroll to top"
      className="fixed bottom-6 right-6 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-moss-950 text-white shadow-[0_12px_24px_-12px_rgb(18_24_18/0.7)] ring-1 ring-white/20 transition-colors hover:bg-moss-900 sm:bottom-8 sm:right-8"
    >
      <ArrowUp aria-hidden="true" className="h-5 w-5" />
    </button>
  );
}
