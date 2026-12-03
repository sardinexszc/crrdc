import { getHomeContent } from "@/utils/supabase/public-content";
import Header from "./components/common/header";
import Footer from "./components/common/footer";
import About from "./components/about";
import Activities from "./components/activities";
import Hero from "./components/hero";
import Mission from "./components/mission";
import Impact from "./components/impact";
import CTA from "./components/cta";
import Contact from "./components/contact";

// Rendered on the server so visitors and search engines get the full page in
// the first response. Regenerated at most once a minute, so edits saved in
// Web Content show up within about a minute.
export const revalidate = 60;

export default async function HomePage() {
  const content = await getHomeContent();

  // The hero shows two of the About section's figures (same fallbacks as About).
  const about = content.about || {};
  const heroStats = [
    { value: about.stat1_number || "45+", label: about.stat1_label || "Years of Excellence" },
    { value: about.stat3_number || "150+", label: about.stat3_label || "Projects Completed" },
  ];

  return (
    <main className="flex min-h-screen flex-col bg-canvas">
      <Header />
      <Hero content={content.hero} stats={heroStats} />
      <About content={content.about} />
      <Mission content={content.mission} />
      <Impact content={content.impact} />
      <Activities content={content.activities} />
      <CTA content={content.cta} />
      <Contact content={content.contact} />
      <Footer />
    </main>
  );
}
