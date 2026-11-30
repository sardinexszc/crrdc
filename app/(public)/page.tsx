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
      <main className="min-h-screen flex flex-col" aria-busy="true">
        <Header />
        <div className="bg-brand-900">
          <div className="mx-auto max-w-6xl px-5 py-24 md:py-32 lg:px-8 lg:py-40 animate-pulse">
            <div className="h-1 w-14 rounded-full bg-gold-400/60 mb-6" />
            <div className="h-12 w-3/4 max-w-2xl rounded-lg bg-white/15" />
            <div className="mt-4 h-12 w-1/2 max-w-md rounded-lg bg-white/15" />
            <div className="mt-8 h-5 w-full max-w-xl rounded bg-white/10" />
            <div className="mt-3 h-5 w-2/3 max-w-lg rounded bg-white/10" />
          </div>
        </div>
        <span className="sr-only">Loading content…</span>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col">
      <Header />
      <Hero content={contentData.hero} />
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
