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
    return (
      <div className="fixed inset-0 flex items-center justify-center hero-gradient z-50">
        <img
          src="/images/logo.gif"
          alt="Loading..."
          className="w-32 h-32 sm:w-40 sm:h-40"
        />
      </div>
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
