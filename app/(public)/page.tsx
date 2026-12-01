"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/utils/supabase/client";
import Header from "./components/common/header";
import Footer from "./components/common/footer";
import About from "./components/about";
import Activities from "./components/activities";
import Hero from "./components/hero";
import Mission from "./components/mission";
import Impact from "./components/impact";
import CTA from "./components/cta";
import Contact from "./components/contact";

interface ContentData {
  hero: any;
  about: any;
  mission: any;
  impact: any;
  activities: any;
  cta: any;
  contact: any;
}

export default function HomePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [contentData, setContentData] = useState<ContentData>({
    hero: null,
    about: null,
    mission: null,
    impact: null,
    activities: null,
    cta: null,
    contact: null,
  });

  useEffect(() => {
    const currentSearch = typeof window !== "undefined" ? window.location.search : "";
    const params = new URLSearchParams(currentSearch);

    if (params.get("code")) {
      const query = params.toString();
      const separator = query ? "?" : "";
      router.replace(`/auth/callback${separator}${query}`);
      return;
    }

    fetchAllContent();
  }, [router]);

  const fetchAllContent = async () => {
    try {
      setLoading(true);

      // Fetch all content sections in parallel
      const [
        { data: heroData },
        { data: aboutData },
        { data: missionData },
        { data: impactData },
        { data: activitiesData },
        { data: ctaData },
        { data: contactData }
      ] = await Promise.all([
        supabase.from("hero_section").select("*").eq("is_active", true).single(),
        supabase.from("about_section").select("*").eq("is_active", true).single(),
        supabase.from("mission_vision").select("*").eq("is_active", true).single(),
        supabase.from("impact_section").select("*").eq("is_active", true).single(),
        supabase.from("activities").select("*").eq("is_active", true).order("display_order"),
        supabase.from("cta_section").select("*").eq("is_active", true).single(),
        supabase.from("contact_section").select("*").eq("is_active", true).single(),
      ]);

      setContentData({
        hero: heroData,
        about: aboutData,
        mission: missionData,
        impact: impactData,
        activities: activitiesData,
        cta: ctaData,
        contact: contactData,
      });
    } catch (error) {
      console.error("Error fetching content:", error);
      setContentData({
        hero: null,
        about: null,
        mission: null,
        impact: null,
        activities: null,
        cta: null,
        contact: null,
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    // Lightweight skeleton instead of the full-screen 5.8 MB GIF.
    return (
      <main className="flex min-h-screen flex-col bg-canvas" aria-busy="true">
        <Header />
        <div className="studio-backdrop">
          <div className="mx-auto grid max-w-6xl animate-pulse gap-12 px-5 pb-24 pt-16 lg:grid-cols-[1.25fr_1fr] lg:px-8 lg:pt-20">
            <div>
              <div className="h-7 w-72 rounded-full bg-white/70" />
              <div className="mt-8 h-14 w-full max-w-xl rounded-2xl bg-moss-950/10" />
              <div className="mt-3 h-14 w-2/3 max-w-md rounded-2xl bg-moss-950/10" />
              <div className="mt-8 h-5 w-full max-w-lg rounded-full bg-moss-950/[0.07]" />
              <div className="mt-10 h-14 w-48 rounded-full bg-moss-950/15" />
            </div>
            <div className="glass h-80 rounded-[2rem]" />
          </div>
        </div>
        <span className="sr-only">Loading content…</span>
      </main>
    );
  }

  // The hero shows two of the About section's figures (same fallbacks as About).
  const about = contentData.about || {};
  const heroStats = [
    { value: about.stat1_number || "45+", label: about.stat1_label || "Years of Excellence" },
    { value: about.stat3_number || "150+", label: about.stat3_label || "Projects Completed" },
  ];

  return (
    <main className="flex min-h-screen flex-col bg-canvas">
      <Header />
      <Hero content={contentData.hero} stats={heroStats} />
      <About content={contentData.about} />
      <Mission content={contentData.mission} />
      <Impact content={contentData.impact} />
      <Activities content={contentData.activities} />
      <CTA content={contentData.cta} />
      <Contact content={contentData.contact} />
      <Footer />
    </main>
  );
}
