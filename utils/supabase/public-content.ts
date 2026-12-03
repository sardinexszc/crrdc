import { createClient } from "@supabase/supabase-js";

// Server-side reader for published website content. Uses the public (anon)
// key with no session, so it only ever sees what row-level security allows
// visitors to read (active sections and activities).
function publicClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export type HomeContent = {
  hero: any;
  about: any;
  mission: any;
  impact: any;
  activities: any;
  cta: any;
  contact: any;
};

// Loads every home page section. A failed section comes back as null so the
// section falls back to its built-in placeholder instead of breaking the page.
export async function getHomeContent(): Promise<HomeContent> {
  const supabase = publicClient();
  const single = (table: string) => supabase.from(table).select("*").eq("is_active", true).limit(1).maybeSingle();

  const [hero, about, mission, impact, activities, cta, contact] = await Promise.all([
    single("hero_section"),
    single("about_section"),
    single("mission_vision"),
    single("impact_section"),
    supabase.from("activities").select("*").eq("is_active", true).order("display_order"),
    single("cta_section"),
    single("contact_section"),
  ]);

  const results = { hero, about, mission, impact, activities, cta, contact };
  for (const [name, result] of Object.entries(results)) {
    if (result.error) console.error(`Home content: failed to load ${name}`, result.error.message);
  }

  return {
    hero: hero.data ?? null,
    about: about.data ?? null,
    mission: mission.data ?? null,
    impact: impact.data ?? null,
    activities: activities.data ?? null,
    cta: cta.data ?? null,
    contact: contact.data ?? null,
  };
}
