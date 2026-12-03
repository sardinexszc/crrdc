"use client";

import { useCallback, useEffect, useState } from "react";
import { Save, History, RotateCcw, Info, Home, ClipboardList, Mail, Target, Megaphone, BarChart3, X } from "lucide-react";
import PageHeader from "../components/common/page-header";
import { supabase } from "@/utils/supabase/client";

import { useToast } from "@/utils/hooks/use-toast";
import { ToastContainer } from "@/components/ui/ToastContainer";

type Section = "hero" | "about" | "activities" | "contact" | "mission" | "cta" | "impact";
type EditorialStatus = "draft" | "in_review" | "approved" | "published";

const DEFAULT_EDITORIAL_STATUSES: Record<Section, EditorialStatus> = {
  hero: "draft",
  about: "draft",
  activities: "draft",
  contact: "draft",
  mission: "draft",
  cta: "draft",
  impact: "draft",
};

const DEFAULT_EDITORIAL_NOTES: Record<Section, string> = {
  hero: "",
  about: "",
  activities: "",
  contact: "",
  mission: "",
  cta: "",
  impact: "",
};

const EDITORIAL_STATUS_LABELS: Record<EditorialStatus, string> = {
  draft: "Draft",
  in_review: "In Review",
  approved: "Approved",
  published: "Published",
};

export default function ContentManagementPage() {
  const [activeSection, setActiveSection] = useState<Section>("hero");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const { toasts, showToast, removeToast } = useToast();
  const [editorialStatuses, setEditorialStatuses] = useState<Record<Section, EditorialStatus>>(DEFAULT_EDITORIAL_STATUSES);
  const [editorialNotes, setEditorialNotes] = useState<Record<Section, string>>(DEFAULT_EDITORIAL_NOTES);

  // Version history
  const [versionPanelOpen, setVersionPanelOpen] = useState(false);
  const [versions, setVersions] = useState<any[]>([]);
  const [versionsLoading, setVersionsLoading] = useState(false);
  const [saveVersionLoading, setSaveVersionLoading] = useState(false);
  const [rollbackLoadingId, setRollbackLoadingId] = useState<string | null>(null);
  const [versionsError, setVersionsError] = useState<string | null>(null);

  const fetchVersions = useCallback(async (section: Section) => {
    setVersionsLoading(true);
    setVersionsError(null);
    try {
      const res = await fetch(`/api/content/${section}/versions`);
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || "Failed to load versions");
      setVersions(json.versions || []);
    } catch (error: any) {
      setVersions([]);
      setVersionsError(error?.message || "Failed to load versions");
    } finally { setVersionsLoading(false); }
  }, []);

  const handleSaveVersion = async () => {
    const snapshot: Record<string, any> = {
      hero: heroData,
      about: aboutData,
      mission: missionData,
      impact: impactData,
      activities: activitiesData,
      cta: ctaData,
      contact: contactData,
    };
    setSaveVersionLoading(true);
    try {
      const res = await fetch(`/api/content/${activeSection}/versions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ snapshot: snapshot[activeSection] }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || "Failed to save version");
      showToast("Version snapshot saved", "success");
      if (versionPanelOpen) fetchVersions(activeSection);
    } catch { showToast("Failed to save version", "error"); }
    finally { setSaveVersionLoading(false); }
  };

  const handleRollback = async (versionId: string) => {
    if (!confirm("Rollback to this version? Current content will be overwritten.")) return;
    setRollbackLoadingId(versionId);
    try {
      const res = await fetch(`/api/content/${activeSection}/rollback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ versionId }),
      });
      const json = await res.json();
      if (json.ok) {
        showToast("Rolled back successfully — reload to see changes", "success");
        setVersionPanelOpen(false);
      } else {
        showToast(json.error || "Rollback failed", "error");
      }
    } catch { showToast("Rollback request failed", "error"); }
    finally { setRollbackLoadingId(null); }
  };

  const [heroData, setHeroData] = useState({
    main_heading: "",
    subtitle: "",
    primary_button_text: "",
    primary_button_link: "",
    secondary_button_text: "",
    secondary_button_link: "",
  });

  const [aboutData, setAboutData] = useState({
    section_title: "",
    first_paragraph: "",
    second_paragraph: "",
    stat1_number: "",
    stat1_label: "",
    stat2_number: "",
    stat2_label: "",
    stat3_number: "",
    stat3_label: "",
    logo_image_url: "",
  });

  const [missionData, setMissionData] = useState({
    section_title: "",
    mission_statement: "",
    vision_statement: "",
    divisions: [""],
    rd_facilities: [""],
  });

  const [impactData, setImpactData] = useState({
    section_title: "",
    section_description: "",
    impact_cards: [
      {
        icon: "",
        title: "",
        description: "",
        highlight: "",
        stat: "",
      }
    ],
    stats_section: {
      title: "",
      description: "",
      button_text: "",
      button_link: "",
      stats: [
        {
          value: "",
          label: "",
        }
      ],
    },
  });

  const [activitiesData, setActivitiesData] = useState({
    activities: [
      {
        id: Date.now(),
        category_tag: "",
        card_title: "",
        description: "",
        image_url: "",
        learn_more_link: "",
        display_order: 0,
      }
    ],
  });

  const [ctaData, setCtaData] = useState({
    main_heading: "",
    description: "",
    button1_text: "",
    button1_link: "",
    button2_text: "",
    button2_link: "",
    button3_text: "",
    button3_link: "",
    background_image_url: "",
  });

  const [contactData, setContactData] = useState({
    section_title: "",
    description: "",
    address_title: "",
    full_address: "",
    phone_label: "",
    phone_number: "",
    email_address: "",
    facebook_url: "",
    twitter_url: "",
    instagram_url: "",
    linkedin_url: "",
    youtube_url: "",
    map_embed_url: "",
  });

  const fetchSectionData = useCallback(async () => {
    try {
      setLoading(true);

      switch (activeSection) {
        case "hero":
          const { data: heroSection, error: heroError } = await supabase
            .from("hero_section")
            .select("*")
            .eq("is_active", true)
            .single();

          if (heroError && heroError.code !== 'PGRST116') {
            console.error("Error fetching hero section:", heroError);
            throw heroError;
          }

          if (heroSection) {
            setHeroData({
              main_heading: heroSection.main_heading || "",
              subtitle: heroSection.subtitle || "",
              primary_button_text: heroSection.primary_button_text || "",
              primary_button_link: heroSection.primary_button_link || "",
              secondary_button_text: heroSection.secondary_button_text || "",
              secondary_button_link: heroSection.secondary_button_link || "",
            });
          } else {
            setHeroData({
              main_heading: "",
              subtitle: "",
              primary_button_text: "",
              primary_button_link: "",
              secondary_button_text: "",
              secondary_button_link: "",
            });
          }
          break;

        case "about":
          const { data: aboutSection } = await supabase
            .from("about_section")
            .select("*")
            .eq("is_active", true)
            .single();

          if (aboutSection) {
            setAboutData({
              section_title: aboutSection.section_title || "",
              first_paragraph: aboutSection.first_paragraph || "",
              second_paragraph: aboutSection.second_paragraph || "",
              stat1_number: aboutSection.stat1_number || "",
              stat1_label: aboutSection.stat1_label || "",
              stat2_number: aboutSection.stat2_number || "",
              stat2_label: aboutSection.stat2_label || "",
              stat3_number: aboutSection.stat3_number || "",
              stat3_label: aboutSection.stat3_label || "",
              logo_image_url: aboutSection.logo_image_url || "",
            });
          }
          break;

        case "mission":
          const { data: missionSection } = await supabase
            .from("mission_vision")
            .select("*")
            .eq("is_active", true)
            .single();

          if (missionSection) {
            setMissionData({
              section_title: missionSection.section_title || "",
              mission_statement: missionSection.mission_statement || "",
              vision_statement: missionSection.vision_statement || "",
              divisions: Array.isArray(missionSection.divisions) ? missionSection.divisions : [""],
              rd_facilities: Array.isArray(missionSection.rd_facilities) ? missionSection.rd_facilities : [""],
            });
          }
          break;

        case "impact":
          const { data: impactSection } = await supabase
            .from("impact_section")
            .select("*")
            .eq("is_active", true)
            .single();

          if (impactSection) {
            setImpactData({
              section_title: impactSection.section_title || "",
              section_description: impactSection.section_description || "",
              impact_cards: Array.isArray(impactSection.impact_cards) ? impactSection.impact_cards : [
                {
                  icon: "",
                  title: "",
                  description: "",
                  highlight: "",
                  stat: "",
                }
              ],
              stats_section: impactSection.stats_section || {
                title: "",
                description: "",
                button_text: "",
                button_link: "",
                stats: [
                  {
                    value: "",
                    label: "",
                  }
                ],
              },
            });
          }
          break;

        case "activities":
          const { data: activitiesList } = await supabase
            .from("activities")
            .select("*")
            .eq("is_active", true)
            .order("display_order");

          if (activitiesList && activitiesList.length > 0) {
            setActivitiesData({
              activities: activitiesList.map((activity: {
                id?: number;
                category_tag?: string | null;
                card_title?: string | null;
                description?: string | null;
                image_url?: string | null;
                learn_more_link?: string | null;
                display_order?: number | null;
              }) => ({
                id: activity.id,
                category_tag: activity.category_tag || "",
                card_title: activity.card_title || "",
                description: activity.description || "",
                image_url: activity.image_url || "",
                learn_more_link: activity.learn_more_link || "",
                display_order: activity.display_order || 0,
              })),
            });
          }
          break;

        case "cta":
          const { data: ctaSection } = await supabase
            .from("cta_section")
            .select("*")
            .eq("is_active", true)
            .single();

          if (ctaSection) {
            setCtaData({
              main_heading: ctaSection.main_heading || "",
              description: ctaSection.description || "",
              button1_text: ctaSection.button1_text || "",
              button1_link: ctaSection.button1_link || "",
              button2_text: ctaSection.button2_text || "",
              button2_link: ctaSection.button2_link || "",
              button3_text: ctaSection.button3_text || "",
              button3_link: ctaSection.button3_link || "",
              background_image_url: ctaSection.background_image_url || "",
            });
          }
          break;

        case "contact":
          const { data: contactSection } = await supabase
            .from("contact_section")
            .select("*")
            .eq("is_active", true)
            .single();

          if (contactSection) {
            setContactData({
              section_title: contactSection.section_title || "",
              description: contactSection.description || "",
              address_title: contactSection.address_title || "",
              full_address: contactSection.full_address || "",
              phone_label: contactSection.phone_label || "",
              phone_number: contactSection.phone_number || "",
              email_address: contactSection.email_address || "",
              facebook_url: contactSection.facebook_url || "",
              twitter_url: contactSection.twitter_url || "",
              instagram_url: contactSection.instagram_url || "",
              linkedin_url: contactSection.linkedin_url || "",
              youtube_url: contactSection.youtube_url || "",
              map_embed_url: contactSection.map_embed_url || "",
            });
          }
          break;
      }

      const { data: editorialData, error: editorialError } = await supabase
        .from("content_editorial_status")
        .select("status, notes")
        .eq("section_key", activeSection)
        .maybeSingle();

      if (editorialError) {
        const isMissingTable = editorialError.code === "42P01";
        if (!isMissingTable) {
          console.error("Error fetching editorial status:", editorialError);
        }
      } else if (editorialData?.status) {
        const status = editorialData.status as EditorialStatus;
        if (status in EDITORIAL_STATUS_LABELS) {
          setEditorialStatuses((prev) => ({ ...prev, [activeSection]: status }));
          setEditorialNotes((prev) => ({ ...prev, [activeSection]: editorialData.notes || "" }));
        }
      }
    } catch (error) {
      console.error("Error fetching section data:", error);
    } finally {
      setLoading(false);
    }
  }, [activeSection]);

  useEffect(() => {
    // Test database connection
    const testConnection = async () => {
      try {
        const { error } = await supabase.from("hero_section").select("count").limit(1);
        if (error) {
          console.error("Database connection test failed:", error);
          showToast(`Database connection error: ${error.message}`, "error");
        } else {
        }
      } catch (err) {
        console.error("Database connection test error:", err);
        showToast("Failed to connect to database", "error");
      }
    };

    testConnection();
    fetchSectionData();
  }, [activeSection, fetchSectionData, showToast]);

  useEffect(() => {
    if (versionPanelOpen) {
      fetchVersions(activeSection);
    }
  }, [activeSection, versionPanelOpen, fetchVersions]);

  const isValidLink = (value: string) => {
    if (!value || !value.trim()) return true;
    return /^(\/|#|https?:\/\/)/.test(value.trim());
  };

  const validateActiveSection = () => {
    switch (activeSection) {
      case "hero":
        if (!heroData.main_heading.trim()) return "Hero main heading is required.";
        if (!heroData.subtitle.trim()) return "Hero subtitle is required.";
        if (!isValidLink(heroData.primary_button_link) || !isValidLink(heroData.secondary_button_link)) {
          return "Hero button links must start with /, #, or http(s)://.";
        }
        return null;
      case "about":
        if (!aboutData.section_title.trim()) return "About section title is required.";
        if (!aboutData.first_paragraph.trim()) return "About first paragraph is required.";
        return null;
      case "mission":
        if (!missionData.section_title.trim()) return "Mission section title is required.";
        if (!missionData.mission_statement.trim()) return "Mission statement is required.";
        if (!missionData.vision_statement.trim()) return "Vision statement is required.";
        return null;
      case "impact":
        if (!impactData.section_title.trim()) return "Impact section title is required.";
        if (!impactData.section_description.trim()) return "Impact section description is required.";
        if (!isValidLink(impactData.stats_section.button_link)) {
          return "Impact button link must start with /, #, or http(s)://.";
        }
        return null;
      case "activities": {
        const validActivities = activitiesData.activities.filter((activity) => activity.card_title.trim() && activity.description.trim());
        if (validActivities.length === 0) return "Add at least one activity with title and description.";
        const hasInvalidLink = validActivities.some((activity) => !isValidLink(activity.learn_more_link));
        if (hasInvalidLink) return "Activities links must start with /, #, or http(s)://.";
        return null;
      }
      case "cta":
        if (!ctaData.main_heading.trim()) return "CTA heading is required.";
        if (!ctaData.description.trim()) return "CTA description is required.";
        if (!isValidLink(ctaData.button1_link) || !isValidLink(ctaData.button2_link) || !isValidLink(ctaData.button3_link)) {
          return "CTA button links must start with /, #, or http(s)://.";
        }
        return null;
      case "contact":
        if (!contactData.section_title.trim()) return "Contact section title is required.";
        if (!contactData.email_address.trim()) return "Contact email is required.";
        return null;
      default:
        return null;
    }
  };

  const handleSave = async () => {
    const validationError = validateActiveSection();
    if (validationError) {
      showToast(validationError, "error");
      return;
    }

    setSaving(true);
    try {

      switch (activeSection) {
        case "hero":

          // First, try to update existing record
          const { data: existingHero, error: selectError } = await supabase
            .from("hero_section")
            .select("id")
            .eq("is_active", true)
            .single();

          if (selectError && selectError.code !== 'PGRST116') {
            console.error("Error checking existing hero:", selectError);
            throw selectError;
          }

          if (existingHero) {
            // Update existing record
            const { error: heroError } = await supabase
              .from("hero_section")
              .update({
                main_heading: heroData.main_heading,
                subtitle: heroData.subtitle,
                primary_button_text: heroData.primary_button_text,
                primary_button_link: heroData.primary_button_link,
                secondary_button_text: heroData.secondary_button_text,
                secondary_button_link: heroData.secondary_button_link,
                updated_at: new Date().toISOString(),
              })
              .eq("id", existingHero.id);

            if (heroError) throw heroError;
          } else {
            // Insert new record
            const { error: heroError } = await supabase
              .from("hero_section")
              .insert({
                main_heading: heroData.main_heading,
                subtitle: heroData.subtitle,
                primary_button_text: heroData.primary_button_text,
                primary_button_link: heroData.primary_button_link,
                secondary_button_text: heroData.secondary_button_text,
                secondary_button_link: heroData.secondary_button_link,
                is_active: true,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              });

            if (heroError) throw heroError;
          }
          break;

        case "about":
          const { error: aboutError } = await supabase
            .from("about_section")
            .update({
              section_title: aboutData.section_title,
              first_paragraph: aboutData.first_paragraph,
              second_paragraph: aboutData.second_paragraph,
              stat1_number: aboutData.stat1_number,
              stat1_label: aboutData.stat1_label,
              stat2_number: aboutData.stat2_number,
              stat2_label: aboutData.stat2_label,
              stat3_number: aboutData.stat3_number,
              stat3_label: aboutData.stat3_label,
              logo_image_url: aboutData.logo_image_url,
              updated_at: new Date().toISOString(),
            })
            .eq("is_active", true);

          if (aboutError) throw aboutError;
          break;

        case "mission":
          const { error: missionError } = await supabase
            .from("mission_vision")
            .update({
              section_title: missionData.section_title,
              mission_statement: missionData.mission_statement,
              vision_statement: missionData.vision_statement,
              divisions: missionData.divisions.filter(item => item.trim() !== ""),
              rd_facilities: missionData.rd_facilities.filter(item => item.trim() !== ""),
              updated_at: new Date().toISOString(),
            })
            .eq("is_active", true);

          if (missionError) throw missionError;
          break;

        case "impact":
          const { error: impactError } = await supabase
            .from("impact_section")
            .update({
              section_title: impactData.section_title,
              section_description: impactData.section_description,
              impact_cards: impactData.impact_cards,
              stats_section: impactData.stats_section,
              updated_at: new Date().toISOString(),
            })
            .eq("is_active", true);

          if (impactError) throw impactError;
          break;

        case "activities":
          // First, deactivate all existing activities
          await supabase
            .from("activities")
            .update({ is_active: false })
            .eq("is_active", true);

          // Then insert/update all activities from the form
          for (const activity of activitiesData.activities) {
            if (activity.card_title.trim()) { // Only save activities with titles
              const { error: activityError } = await supabase
                .from("activities")
                .upsert({
                  id: activity.id || undefined,
                  category_tag: activity.category_tag,
                  card_title: activity.card_title,
                  description: activity.description,
                  image_url: activity.image_url,
                  learn_more_link: activity.learn_more_link,
                  display_order: activity.display_order,
                  is_active: true,
                  updated_at: new Date().toISOString(),
                });

              if (activityError) throw activityError;
            }
          }
          break;

        case "cta":
          const { error: ctaError } = await supabase
            .from("cta_section")
            .update({
              main_heading: ctaData.main_heading,
              description: ctaData.description,
              button1_text: ctaData.button1_text,
              button1_link: ctaData.button1_link,
              button2_text: ctaData.button2_text,
              button2_link: ctaData.button2_link,
              button3_text: ctaData.button3_text,
              button3_link: ctaData.button3_link,
              background_image_url: ctaData.background_image_url,
              updated_at: new Date().toISOString(),
            })
            .eq("is_active", true);

          if (ctaError) throw ctaError;
          break;

        case "contact":
          const { error: contactError } = await supabase
            .from("contact_section")
            .update({
              section_title: contactData.section_title,
              description: contactData.description,
              address_title: contactData.address_title,
              full_address: contactData.full_address,
              phone_label: contactData.phone_label,
              phone_number: contactData.phone_number,
              email_address: contactData.email_address,
              facebook_url: contactData.facebook_url,
              twitter_url: contactData.twitter_url,
              instagram_url: contactData.instagram_url,
              linkedin_url: contactData.linkedin_url,
              youtube_url: contactData.youtube_url,
              map_embed_url: contactData.map_embed_url,
              updated_at: new Date().toISOString(),
            })
            .eq("is_active", true);

          if (contactError) throw contactError;
          break;
      }

      const { error: editorialSaveError } = await supabase
        .from("content_editorial_status")
        .upsert(
          {
            section_key: activeSection,
            status: editorialStatuses[activeSection],
            notes: editorialNotes[activeSection] || null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "section_key" }
        );

      if (editorialSaveError && editorialSaveError.code !== "42P01") {
        throw editorialSaveError;
      }

      showToast("Content updated successfully!", "success");
    } catch (error: any) {
      console.error("Error saving content:", error);
      const errorMessage = error?.message || error?.error_description || "Unknown error occurred";
      console.error("Detailed error:", errorMessage);
      showToast(`Error saving content: ${errorMessage}`, "error");
    } finally {
      setSaving(false);
    }
  };

  const sections = [
    { id: "hero" as Section, name: "Banner", icon: Home },
    { id: "about" as Section, name: "About", icon: Info },
    { id: "activities" as Section, name: "Activities", icon: ClipboardList },
    { id: "contact" as Section, name: "Contact", icon: Mail },
    { id: "mission" as Section, name: "Mission & Vision", icon: Target },
    { id: "cta" as Section, name: "Call-to-Action", icon: Megaphone },
    { id: "impact" as Section, name: "Impact", icon: BarChart3 },
  ];

  return (
    <>
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl">
          <PageHeader title="Content Management" description="Edit and update website content sections dynamically" />
          <div role="note" className="mb-6 flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 p-4 text-sky-900">
            <Info aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
            <p className="text-sm">
              <span className="font-medium">Tip:</span> Changes are saved to the database and will appear on your public website immediately.
            </p>
          </div>

          {/* Content Sections */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Section Navigation */}
            <div className="lg:col-span-1">
              <div className="rounded-[1.75rem] glass p-4">
                <nav aria-label="Website sections" className="flex gap-1 overflow-x-auto lg:block lg:space-y-1">
                  {sections.map((section) => (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => setActiveSection(section.id)}
                      aria-current={activeSection === section.id ? "page" : undefined}
                      className={`flex shrink-0 items-center gap-3 rounded-lg px-4 py-2.5 text-sm transition-colors lg:w-full ${activeSection === section.id
                        ? "bg-brand-950 text-white shadow-sm"
                        : "text-ink hover:bg-white/70 hover:text-brand-800"
                        }`}
                    >
                      <section.icon aria-hidden="true" className="h-5 w-5 shrink-0" />
                      <span className="font-medium">{section.name}</span>
                    </button>
                  ))}
                </nav>
              </div>
            </div>

            {/* Section Editor */}
            <div className="lg:col-span-3">
              {loading ? (
                <div aria-busy="true" className="space-y-4 rounded-[1.75rem] glass p-6">
                  <div className="h-6 w-48 animate-pulse rounded bg-ink/10" />
                  <div className="h-10 w-full animate-pulse rounded-lg bg-ink/[0.07]" />
                  <div className="h-24 w-full animate-pulse rounded-lg bg-ink/[0.07]" />
                  <div className="h-10 w-2/3 animate-pulse rounded-lg bg-ink/[0.07]" />
                  <span className="sr-only">Loading section…</span>
                </div>
              ) : (
                <div className="rounded-[1.75rem] glass">
                  {/* Section Header */}
                  <div className="border-b border-ink/10 p-6">
                    <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                      <div>
                        <h2 className="text-xl font-semibold text-ink">
                          {sections.find(s => s.id === activeSection)?.name} Section
                        </h2>
                        <p className="text-sm text-ink-muted mt-1">
                          {activeSection === "hero" && "Manage the main hero banner content and call-to-action buttons"}
                          {activeSection === "about" && "Manage the About section content and statistics"}
                          {activeSection === "mission" && "Manage mission statement, vision, divisions, and R&D facilities"}
                          {activeSection === "impact" && "Manage impact cards, statistics, and achievements"}
                          {activeSection === "activities" && "Manage core activities, programs, and initiatives"}
                          {activeSection === "cta" && "Manage call-to-action section content and buttons"}
                          {activeSection === "contact" && "Manage contact information and form settings"}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <label htmlFor="editorial-status" className="sr-only">Editorial status</label>
                          <select
                            id="editorial-status"
                            value={editorialStatuses[activeSection]}
                            onChange={(e) =>
                              setEditorialStatuses((prev) => ({
                                ...prev,
                                [activeSection]: e.target.value as EditorialStatus,
                              }))
                            }
                            className="h-10 rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                          >
                            {(Object.keys(EDITORIAL_STATUS_LABELS) as EditorialStatus[]).map((status) => (
                              <option key={status} value={status}>
                                {EDITORIAL_STATUS_LABELS[status]}
                              </option>
                            ))}
                          </select>

                          <label htmlFor="editorial-note" className="sr-only">Editorial note</label>
                          <input
                            id="editorial-note"
                            type="text"
                            value={editorialNotes[activeSection] || ""}
                            onChange={(e) =>
                              setEditorialNotes((prev) => ({
                                ...prev,
                                [activeSection]: e.target.value,
                              }))
                            }
                            className="h-10 rounded-xl border border-ink/10 bg-white/75 px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                            placeholder="Editorial note (optional)"
                          />
                        </div>

                        <button
                          onClick={handleSave}
                          disabled={loading || saving}
                          aria-busy={saving}
                          className="h-10 flex items-center gap-2 px-4 bg-brand-950 text-white text-sm font-semibold rounded-full hover:bg-brand-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Save aria-hidden="true" className="w-4 h-4" />
                          {saving ? "Saving..." : "Save Changes"}
                        </button>

                        <button
                          onClick={handleSaveVersion}
                          disabled={loading || saving || saveVersionLoading}
                          title="Save a snapshot of the current section content"
                          className="h-10 flex items-center gap-2 px-3 border border-brand-700 text-brand-700 text-sm font-semibold rounded-lg hover:bg-white/70 transition-all disabled:opacity-50"
                        >
                          <History className={`w-4 h-4 ${saveVersionLoading ? "animate-spin" : ""}`} />
                          {saveVersionLoading ? "Saving..." : "Save Version"}
                        </button>

                        <button
                          type="button"
                          aria-expanded={versionPanelOpen}
                          onClick={() => {
                            const next = !versionPanelOpen;
                            setVersionPanelOpen(next);
                            if (next) fetchVersions(activeSection);
                          }}
                          className="h-10 flex items-center gap-2 px-3 border border-ink/10 text-ink-muted text-sm font-semibold rounded-lg hover:bg-white/70 transition-all"
                        >
                          <RotateCcw className="w-4 h-4" />
                          History
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Section Content */}
                  <div className="p-6 max-h-[calc(100vh-200px)] overflow-y-auto">
                    <>
                      {/* Hero Section */}
                      {activeSection === "hero" && (
                        <div>

                          <div className="space-y-8">
                            {/* Main Content Section */}
                            <div className="bg-white/55 rounded-lg p-6">
                              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                                <span className="w-2 h-2 bg-brand-700 rounded-full"></span>
                                Main Content
                              </h3>
                              <div className="space-y-4">
                                <div>
                                  <label htmlFor="cms-main-heading" className="block text-sm font-medium text-ink mb-2">
                                    Main Heading
                                  </label>
                                  <input id="cms-main-heading"
                                    type="text"
                                    value={heroData.main_heading}
                                    onChange={(e) =>
                                      setHeroData({ ...heroData, main_heading: e.target.value })
                                    }
                                    className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                    placeholder="e.g., Building a Sustainable Future Together"
                                  />
                                  <p className="text-xs text-ink-muted mt-1">
                                    The last word will be highlighted in gold
                                  </p>
                                </div>

                                <div>
                                  <label htmlFor="cms-subtitle" className="block text-sm font-medium text-ink mb-2">
                                    Subtitle
                                  </label>
                                  <textarea id="cms-subtitle"
                                    rows={3}
                                    value={heroData.subtitle}
                                    onChange={(e) =>
                                      setHeroData({ ...heroData, subtitle: e.target.value })
                                    }
                                    className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink resize-vertical"
                                    placeholder="e.g., Dedicated to environmental conservation, community empowerment, and lasting positive change."
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Primary Button Section */}
                            <div className="bg-white/55 rounded-lg p-6">
                              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                                <span className="w-2 h-2 bg-brand-700 rounded-full"></span>
                                Primary Button
                              </h3>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                  <label htmlFor="cms-button-text" className="block text-sm font-medium text-ink mb-2">
                                    Button Text
                                  </label>
                                  <input id="cms-button-text"
                                    type="text"
                                    value={heroData.primary_button_text}
                                    onChange={(e) =>
                                      setHeroData({ ...heroData, primary_button_text: e.target.value })
                                    }
                                    className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                    placeholder="e.g., Our Mission"
                                  />
                                </div>
                                <div>
                                  <label htmlFor="cms-button-link" className="block text-sm font-medium text-ink mb-2">
                                    Button Link
                                  </label>
                                  <input id="cms-button-link"
                                    type="text"
                                    value={heroData.primary_button_link}
                                    onChange={(e) =>
                                      setHeroData({ ...heroData, primary_button_link: e.target.value })
                                    }
                                    className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                    placeholder="e.g., #mission"
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Secondary Button Section */}
                            <div className="bg-white/55 rounded-lg p-6">
                              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                                <span className="w-2 h-2 bg-brand-700 rounded-full"></span>
                                Secondary Button
                              </h3>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                  <label htmlFor="cms-button-text-2" className="block text-sm font-medium text-ink mb-2">
                                    Button Text
                                  </label>
                                  <input id="cms-button-text-2"
                                    type="text"
                                    value={heroData.secondary_button_text}
                                    onChange={(e) =>
                                      setHeroData({ ...heroData, secondary_button_text: e.target.value })
                                    }
                                    className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                    placeholder="e.g., Get Involved"
                                  />
                                </div>
                                <div>
                                  <label htmlFor="cms-button-link-2" className="block text-sm font-medium text-ink mb-2">
                                    Button Link
                                  </label>
                                  <input id="cms-button-link-2"
                                    type="text"
                                    value={heroData.secondary_button_link}
                                    onChange={(e) =>
                                      setHeroData({ ...heroData, secondary_button_link: e.target.value })
                                    }
                                    className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                    placeholder="e.g., #contact"
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Preview Section */}
                            <div className="bg-white/55 rounded-lg p-6">
                              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                                <span className="w-2 h-2 bg-brand-700 rounded-full"></span>
                                Preview
                              </h3>
                              <div className="bg-brand-900 rounded-lg p-6 text-white">
                                <div className="text-center">
                                  <h1 className="text-2xl md:text-3xl font-extrabold mb-4 leading-tight">
                                    {heroData.main_heading ? (
                                      <>
                                        {heroData.main_heading.split(' ').slice(0, -1).join(' ')} <br />
                                        <span className="text-gold-400">
                                          {heroData.main_heading.split(' ').slice(-1)[0]}
                                        </span>
                                      </>
                                    ) : (
                                      <span className="text-gray-300">Enter a main heading...</span>
                                    )}
                                  </h1>

                                  <p className="text-lg text-gray-100 mb-6 max-w-2xl mx-auto">
                                    {heroData.subtitle || "Enter a subtitle..."}
                                  </p>

                                  <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
                                    <button className="bg-gold-400 text-brand-950 font-semibold py-2 px-6 rounded-full shadow-lg">
                                      {heroData.primary_button_text || "Primary Button"}
                                    </button>
                                    <button className="border-2 border-white text-white hover:bg-white/10 font-semibold py-2 px-6 rounded-full transition-all duration-300">
                                      {heroData.secondary_button_text || "Secondary Button"}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* About Section */}
                      {activeSection === "about" && (
                        <div>

                          <div className="space-y-8">
                            {/* Header Section */}
                            <div className="bg-white/55 rounded-lg p-6">
                              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                                <span className="w-2 h-2 bg-brand-700 rounded-full"></span>
                                Section Header
                              </h3>
                              <div className="space-y-4">
                                <div>
                                  <label htmlFor="cms-section-title" className="block text-sm font-medium text-ink mb-2">
                                    Section Title
                                  </label>
                                  <input id="cms-section-title"
                                    type="text"
                                    value={aboutData.section_title}
                                    onChange={(e) =>
                                      setAboutData({ ...aboutData, section_title: e.target.value })
                                    }
                                    className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                    placeholder="e.g., Who We Are"
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Content Section */}
                            <div className="bg-white/55 rounded-lg p-6">
                              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                                <span className="w-2 h-2 bg-brand-700 rounded-full"></span>
                                Content
                              </h3>
                              <div className="space-y-4">
                                <div>
                                  <label htmlFor="cms-first-paragraph" className="block text-sm font-medium text-ink mb-2">
                                    First Paragraph
                                  </label>
                                  <textarea id="cms-first-paragraph"
                                    rows={4}
                                    value={aboutData.first_paragraph}
                                    onChange={(e) =>
                                      setAboutData({ ...aboutData, first_paragraph: e.target.value })
                                    }
                                    className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink resize-vertical"
                                    placeholder="Enter the first paragraph of your about section..."
                                  />
                                </div>

                                <div>
                                  <label htmlFor="cms-second-paragraph" className="block text-sm font-medium text-ink mb-2">
                                    Second Paragraph
                                  </label>
                                  <textarea id="cms-second-paragraph"
                                    rows={4}
                                    value={aboutData.second_paragraph}
                                    onChange={(e) =>
                                      setAboutData({ ...aboutData, second_paragraph: e.target.value })
                                    }
                                    className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink resize-vertical"
                                    placeholder="Enter the second paragraph of your about section..."
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Statistics Section */}
                            <div className="bg-white/55 rounded-lg p-6">
                              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                                <span className="w-2 h-2 bg-brand-700 rounded-full"></span>
                                Statistics
                              </h3>
                              <div className="space-y-6">
                                {/* Statistic 1 */}
                                <div className="glass rounded-2xl p-4">
                                  <h4 className="text-md font-medium text-ink mb-3">Statistic 1</h4>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                      <label htmlFor="cms-number" className="block text-sm font-medium text-ink mb-2">
                                        Number
                                      </label>
                                      <input id="cms-number"
                                        type="text"
                                        value={aboutData.stat1_number}
                                        onChange={(e) =>
                                          setAboutData({ ...aboutData, stat1_number: e.target.value })
                                        }
                                        className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                        placeholder="e.g., 25+"
                                      />
                                    </div>
                                    <div>
                                      <label htmlFor="cms-label" className="block text-sm font-medium text-ink mb-2">
                                        Label
                                      </label>
                                      <input id="cms-label"
                                        type="text"
                                        value={aboutData.stat1_label}
                                        onChange={(e) =>
                                          setAboutData({ ...aboutData, stat1_label: e.target.value })
                                        }
                                        className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                        placeholder="e.g., Years of Excellence"
                                      />
                                    </div>
                                  </div>
                                </div>

                                {/* Statistic 2 */}
                                <div className="glass rounded-2xl p-4">
                                  <h4 className="text-md font-medium text-ink mb-3">Statistic 2</h4>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                      <label htmlFor="cms-number-2" className="block text-sm font-medium text-ink mb-2">
                                        Number
                                      </label>
                                      <input id="cms-number-2"
                                        type="text"
                                        value={aboutData.stat2_number}
                                        onChange={(e) =>
                                          setAboutData({ ...aboutData, stat2_number: e.target.value })
                                        }
                                        className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                        placeholder="e.g., 150+"
                                      />
                                    </div>
                                    <div>
                                      <label htmlFor="cms-label-2" className="block text-sm font-medium text-ink mb-2">
                                        Label
                                      </label>
                                      <input id="cms-label-2"
                                        type="text"
                                        value={aboutData.stat2_label}
                                        onChange={(e) =>
                                          setAboutData({ ...aboutData, stat2_label: e.target.value })
                                        }
                                        className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                        placeholder="e.g., Dedicated Staff"
                                      />
                                    </div>
                                  </div>
                                </div>

                                {/* Statistic 3 */}
                                <div className="glass rounded-2xl p-4">
                                  <h4 className="text-md font-medium text-ink mb-3">Statistic 3</h4>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                      <label htmlFor="cms-number-3" className="block text-sm font-medium text-ink mb-2">
                                        Number
                                      </label>
                                      <input id="cms-number-3"
                                        type="text"
                                        value={aboutData.stat3_number}
                                        onChange={(e) =>
                                          setAboutData({ ...aboutData, stat3_number: e.target.value })
                                        }
                                        className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                        placeholder="e.g., 500+"
                                      />
                                    </div>
                                    <div>
                                      <label htmlFor="cms-label-3" className="block text-sm font-medium text-ink mb-2">
                                        Label
                                      </label>
                                      <input id="cms-label-3"
                                        type="text"
                                        value={aboutData.stat3_label}
                                        onChange={(e) =>
                                          setAboutData({ ...aboutData, stat3_label: e.target.value })
                                        }
                                        className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                        placeholder="e.g., Projects Completed"
                                      />
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Logo Section */}
                            <div className="bg-white/55 rounded-lg p-6">
                              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                                <span className="w-2 h-2 bg-brand-700 rounded-full"></span>
                                Logo
                              </h3>
                              <div>
                                <label htmlFor="cms-logo-image-url" className="block text-sm font-medium text-ink mb-2">
                                  Logo Image URL
                                </label>
                                <input id="cms-logo-image-url"
                                  type="url"
                                  value={aboutData.logo_image_url}
                                  onChange={(e) =>
                                    setAboutData({ ...aboutData, logo_image_url: e.target.value })
                                  }
                                  className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                  placeholder="Leave empty to show the animated CRRDC logo, or paste an image URL"
                                />
                                {aboutData.logo_image_url && (
                                  <div className="mt-3">
                                    <label htmlFor="cms-preview-preview-alt-logo-preview-classna" className="block text-sm font-medium text-ink mb-2">
                                      Preview
                                    </label>
                                    <div className="rounded-2xl p-4 glass">
                                      <img
                                        src={aboutData.logo_image_url}
                                        alt="Logo Preview"
                                        className="max-w-full h-auto max-h-32 mx-auto"
                                        onError={(e) => {
                                          const target = e.target as HTMLImageElement;
                                          target.style.display = 'none';
                                        }}
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Preview Section */}
                            <div className="bg-white/55 rounded-lg p-6">
                              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                                <span className="w-2 h-2 bg-brand-700 rounded-full"></span>
                                Preview
                              </h3>
                              <div className="bg-white/55 rounded-lg border border-ink/10 p-8">
                                <div className="flex flex-col md:flex-row items-center gap-8 lg:gap-12">
                                  {/* Text Column */}
                                  <div className="md:w-1/2 space-y-6">
                                    <h2 className="text-3xl md:text-4xl font-extrabold text-brand-700 leading-tight">
                                      {aboutData.section_title || "Section Title"}
                                    </h2>
                                    <div className="w-24 h-1 bg-gold-400 rounded-full"></div>

                                    {aboutData.first_paragraph && (
                                      <p className="text-base text-ink leading-relaxed text-justify">
                                        {aboutData.first_paragraph}
                                      </p>
                                    )}

                                    {aboutData.second_paragraph && (
                                      <p className="text-base text-ink leading-relaxed text-justify">
                                        {aboutData.second_paragraph}
                                      </p>
                                    )}

                                    {/* Stats Section */}
                                    <div className="grid grid-cols-3 gap-3 sm:gap-4 pt-4">
                                      <div className="bg-white rounded-lg p-3 text-center shadow-md hover:shadow-lg transition-all duration-300">
                                        <h3 className="text-xl md:text-2xl font-semibold text-brand-800">
                                          {aboutData.stat1_number || "0"}
                                        </h3>
                                        <p className="text-ink-muted text-xs mt-1">{aboutData.stat1_label || "Label"}</p>
                                      </div>
                                      <div className="bg-white rounded-lg p-3 text-center shadow-md hover:shadow-lg transition-all duration-300">
                                        <h3 className="text-xl md:text-2xl font-semibold text-brand-800">
                                          {aboutData.stat2_number || "0"}
                                        </h3>
                                        <p className="text-ink-muted text-xs mt-1">{aboutData.stat2_label || "Label"}</p>
                                      </div>
                                      <div className="bg-white rounded-lg p-3 text-center shadow-md hover:shadow-lg transition-all duration-300">
                                        <h3 className="text-xl md:text-2xl font-semibold text-brand-800">
                                          {aboutData.stat3_number || "0"}
                                        </h3>
                                        <p className="text-ink-muted text-xs mt-1">{aboutData.stat3_label || "Label"}</p>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Logo Column */}
                                  <div className="md:w-1/2 flex justify-center">
                                    {aboutData.logo_image_url ? (
                                      <img
                                        src={aboutData.logo_image_url}
                                        alt="Logo Preview"
                                        className="w-full max-w-md h-auto"
                                        onError={(e) => {
                                          const target = e.target as HTMLImageElement;
                                          target.style.display = 'none';
                                        }}
                                      />
                                    ) : (
                                      <div className="w-full max-w-md h-64 bg-ink/10 rounded-lg flex items-center justify-center">
                                        <p className="text-ink-muted text-sm">Logo preview will appear here</p>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Mission Section */}
                      {activeSection === "mission" && (
                        <div>

                          <div className="space-y-8">
                            {/* Section Header */}
                            <div className="bg-white/55 rounded-lg p-6">
                              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                                <span className="w-2 h-2 bg-brand-700 rounded-full"></span>
                                Section Header
                              </h3>
                              <div className="space-y-4">
                                <div>
                                  <label className="block text-sm font-medium text-ink mb-2">
                                    Section Title
                                  </label>
                                  <input id="cms-preview-preview-alt-logo-preview-classna"
                                    type="text"
                                    value={missionData.section_title}
                                    onChange={(e) =>
                                      setMissionData({ ...missionData, section_title: e.target.value })
                                    }
                                    className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                    placeholder="e.g., Program Components"
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Mission & Vision */}
                            <div className="bg-white/55 rounded-lg p-6">
                              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                                <span className="w-2 h-2 bg-brand-700 rounded-full"></span>
                                Mission & Vision
                              </h3>
                              <div className="space-y-4">
                                <div>
                                  <label htmlFor="cms-mission-statement" className="block text-sm font-medium text-ink mb-2">
                                    Mission Statement
                                  </label>
                                  <textarea id="cms-mission-statement"
                                    rows={4}
                                    value={missionData.mission_statement}
                                    onChange={(e) =>
                                      setMissionData({ ...missionData, mission_statement: e.target.value })
                                    }
                                    className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                    placeholder="Enter the mission statement..."
                                  />
                                </div>

                                <div>
                                  <label htmlFor="cms-vision-statement" className="block text-sm font-medium text-ink mb-2">
                                    Vision Statement
                                  </label>
                                  <textarea id="cms-vision-statement"
                                    rows={4}
                                    value={missionData.vision_statement}
                                    onChange={(e) =>
                                      setMissionData({ ...missionData, vision_statement: e.target.value })
                                    }
                                    className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                    placeholder="Enter the vision statement..."
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Divisions */}
                            <div className="bg-white/55 rounded-lg p-6">
                              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                                <span className="w-2 h-2 bg-brand-700 rounded-full"></span>
                                CRRDC Divisions
                              </h3>
                              <div className="space-y-2">
                                {missionData.divisions.map((division, index) => (
                                  <div key={index} className="flex gap-2">
                                    <input
                                      type="text"
                                      value={division}
                                      onChange={(e) => {
                                        const newDivisions = [...missionData.divisions];
                                        newDivisions[index] = e.target.value;
                                        setMissionData({ ...missionData, divisions: newDivisions });
                                      }}
                                      className="flex-1 px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                      placeholder={`Division ${index + 1}`}
                                    />
                                    {missionData.divisions.length > 1 && (
                                      <button
                                        onClick={() => {
                                          const newDivisions = missionData.divisions.filter((_, i) => i !== index);
                                          setMissionData({ ...missionData, divisions: newDivisions });
                                        }}
                                        className="px-3 py-3 text-red-500 hover:text-red-700 transition-colors"
                                      >
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                      </button>
                                    )}
                                  </div>
                                ))}
                                <button
                                  onClick={() => setMissionData({ ...missionData, divisions: [...missionData.divisions, ""] })}
                                  className="flex items-center gap-2 px-4 py-2 text-brand-700 hover:text-brand-900 transition-colors"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                  </svg>
                                  Add Division
                                </button>
                              </div>
                            </div>

                            {/* R&D Facilities */}
                            <div className="bg-white/55 rounded-lg p-6">
                              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                                <span className="w-2 h-2 bg-brand-700 rounded-full"></span>
                                R&D Facilities
                              </h3>
                              <div className="space-y-2">
                                {missionData.rd_facilities.map((facility, index) => (
                                  <div key={index} className="flex gap-2">
                                    <input
                                      type="text"
                                      value={facility}
                                      onChange={(e) => {
                                        const newFacilities = [...missionData.rd_facilities];
                                        newFacilities[index] = e.target.value;
                                        setMissionData({ ...missionData, rd_facilities: newFacilities });
                                      }}
                                      className="flex-1 px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                      placeholder={`Facility ${index + 1}`}
                                    />
                                    {missionData.rd_facilities.length > 1 && (
                                      <button
                                        onClick={() => {
                                          const newFacilities = missionData.rd_facilities.filter((_, i) => i !== index);
                                          setMissionData({ ...missionData, rd_facilities: newFacilities });
                                        }}
                                        className="px-3 py-3 text-red-500 hover:text-red-700 transition-colors"
                                      >
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                      </button>
                                    )}
                                  </div>
                                ))}
                                <button
                                  onClick={() => setMissionData({ ...missionData, rd_facilities: [...missionData.rd_facilities, ""] })}
                                  className="flex items-center gap-2 px-4 py-2 text-brand-700 hover:text-brand-900 transition-colors"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                  </svg>
                                  Add Facility
                                </button>
                              </div>
                            </div>


                            {/* Preview Section */}
                            <div className="bg-white/55 rounded-lg p-6">
                              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                                <span className="w-2 h-2 bg-brand-700 rounded-full"></span>
                                Preview
                              </h3>
                              <div className="bg-white rounded-lg p-6">
                                <div className="text-center mb-8">
                                  <h2 className="text-2xl font-extrabold text-brand-700 mb-2">
                                    {missionData.section_title || "Program Components"}
                                  </h2>
                                  <div className="w-16 h-1 bg-gold-400 mx-auto rounded-full"></div>
                                </div>

                                <div className="grid md:grid-cols-2 gap-6">
                                  {/* Mission Card */}
                                  <div className="bg-brand-50 border border-ink/10 p-6 rounded-xl">
                                    <div className="flex items-center mb-4">
                                      <div className="w-10 h-10 flex items-center justify-center bg-brand-950 text-white rounded-full shadow-md">
                                        <i className="fas fa-bullseye text-lg"></i>
                                      </div>
                                      <h3 className="ml-3 text-lg font-bold text-brand-700">
                                        Our Mission
                                      </h3>
                                    </div>
                                    <p className="text-ink text-sm leading-relaxed">
                                      {missionData.mission_statement || "To develop packages of appropriate technologies, processes, and systems adaptive to sustainable agro-industrial production."}
                                    </p>
                                  </div>

                                  {/* Vision Card */}
                                  <div className="bg-brand-900 text-white p-6 rounded-xl">
                                    <div className="flex items-center mb-4">
                                      <div className="w-10 h-10 flex items-center justify-center bg-gold-400 text-brand-950 rounded-full shadow-md">
                                        <i className="fas fa-eye text-lg"></i>
                                      </div>
                                      <h3 className="ml-3 text-lg font-bold">Our Goal</h3>
                                    </div>
                                    <p className="text-gray-100 text-sm leading-relaxed">
                                      {missionData.vision_statement || "To serve as a continuing source of appropriate technologies, knowledge, information systems, management schemes, and services highlighting the University's uniqueness in agriculture, fisheries, and environment that meet the needs of agro-industrializing communities."}
                                    </p>
                                  </div>

                                  {/* Divisions Card */}
                                  <div className="glass p-6 rounded-[1.75rem]">
                                    <div className="flex items-center mb-4">
                                      <div className="w-10 h-10 flex items-center justify-center bg-brand-100 text-brand-800 rounded-xl">
                                        <i className="fas fa-hand-holding-heart text-lg"></i>
                                      </div>
                                      <h3 className="ml-3 text-lg font-bold text-brand-700">
                                        CRRDC Divisions
                                      </h3>
                                    </div>
                                    <ul className="space-y-2 text-ink">
                                      {missionData.divisions?.filter(div => div.trim()).map((division, index) => (
                                        <li key={index} className="text-sm">
                                          <i className="fas fa-check text-brand-700 mr-2"></i>{division}
                                        </li>
                                      ))}
                                      {(!missionData.divisions || missionData.divisions.filter(div => div.trim()).length === 0) && (
                                        <li className="text-sm text-ink-muted">No divisions added yet</li>
                                      )}
                                    </ul>
                                  </div>

                                  {/* R&D Facilities Card */}
                                  <div className="glass p-6 rounded-[1.75rem]">
                                    <div className="flex items-center mb-4">
                                      <div className="w-10 h-10 flex items-center justify-center bg-brand-100 text-brand-800 rounded-xl">
                                        <i className="fas fa-flask text-lg"></i>
                                      </div>
                                      <h3 className="ml-3 text-lg font-bold text-brand-700">
                                        R&D Facilities
                                      </h3>
                                    </div>
                                    <ul className="space-y-2 text-ink">
                                      {missionData.rd_facilities?.filter(facility => facility.trim()).map((facility, index) => (
                                        <li key={index} className="text-sm">{facility}</li>
                                      ))}
                                      {(!missionData.rd_facilities || missionData.rd_facilities.filter(facility => facility.trim()).length === 0) && (
                                        <li className="text-sm text-ink-muted">No facilities added yet</li>
                                      )}
                                    </ul>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Impact Section */}
                      {activeSection === "impact" && (
                        <div>

                          <div className="space-y-8">
                            {/* Section Header */}
                            <div className="bg-white/55 rounded-lg p-6">
                              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                                <span className="w-2 h-2 bg-brand-700 rounded-full"></span>
                                Section Header
                              </h3>
                              <div className="space-y-4">
                                <div>
                                  <label htmlFor="cms-section-title-2" className="block text-sm font-medium text-ink mb-2">
                                    Section Title
                                  </label>
                                  <input id="cms-section-title-2"
                                    type="text"
                                    value={impactData.section_title}
                                    onChange={(e) =>
                                      setImpactData({ ...impactData, section_title: e.target.value })
                                    }
                                    className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                    placeholder="e.g., Our Impact"
                                  />
                                </div>

                                <div>
                                  <label htmlFor="cms-section-description" className="block text-sm font-medium text-ink mb-2">
                                    Section Description
                                  </label>
                                  <textarea id="cms-section-description"
                                    rows={3}
                                    value={impactData.section_description}
                                    onChange={(e) =>
                                      setImpactData({ ...impactData, section_description: e.target.value })
                                    }
                                    className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                    placeholder="Brief description of the impact section..."
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Impact Cards */}
                            <div className="bg-white/55 rounded-lg p-6">
                              <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-semibold text-ink flex items-center gap-2">
                                  <span className="w-2 h-2 bg-brand-700 rounded-full"></span>
                                  Impact Cards
                                </h3>
                                <button
                                  onClick={() => {
                                    const newCard = {
                                      icon: "",
                                      title: "",
                                      description: "",
                                      highlight: "",
                                      stat: "",
                                    };
                                    setImpactData({
                                      ...impactData,
                                      impact_cards: [...impactData.impact_cards, newCard]
                                    });
                                  }}
                                  className="flex items-center gap-2 px-4 py-2 bg-brand-950 text-white rounded-full hover:bg-brand-900 transition-all"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                  </svg>
                                  Add Card
                                </button>
                              </div>
                              <div className="space-y-4">
                                {impactData.impact_cards.map((card, cardIndex) => (
                                  <div key={cardIndex} className="rounded-2xl p-4 glass">
                                    <div className="flex justify-between items-center mb-4">
                                      <h4 className="text-lg font-medium text-ink">Card {cardIndex + 1}</h4>
                                      {impactData.impact_cards.length > 1 && (
                                        <button
                                          onClick={() => {
                                            const newCards = impactData.impact_cards.filter((_, i) => i !== cardIndex);
                                            setImpactData({ ...impactData, impact_cards: newCards });
                                          }}
                                          className="text-red-500 hover:text-red-700 transition-colors"
                                        >
                                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                          </svg>
                                        </button>
                                      )}
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                      <div>
                                        <label htmlFor="cms-icon-fontawesome-class" className="block text-sm font-medium text-ink mb-2">
                                          Icon (FontAwesome class)
                                        </label>
                                        <input id="cms-icon-fontawesome-class"
                                          type="text"
                                          value={card.icon}
                                          onChange={(e) => {
                                            const newCards = [...impactData.impact_cards];
                                            newCards[cardIndex].icon = e.target.value;
                                            setImpactData({ ...impactData, impact_cards: newCards });
                                          }}
                                          className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                          placeholder="e.g., tree, lightbulb, users"
                                        />
                                      </div>
                                      <div>
                                        <label htmlFor="cms-title" className="block text-sm font-medium text-ink mb-2">
                                          Title
                                        </label>
                                        <input id="cms-title"
                                          type="text"
                                          value={card.title}
                                          onChange={(e) => {
                                            const newCards = [...impactData.impact_cards];
                                            newCards[cardIndex].title = e.target.value;
                                            setImpactData({ ...impactData, impact_cards: newCards });
                                          }}
                                          className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                        />
                                      </div>
                                      <div className="md:col-span-2">
                                        <label htmlFor="cms-description" className="block text-sm font-medium text-ink mb-2">
                                          Description
                                        </label>
                                        <textarea id="cms-description"
                                          rows={3}
                                          value={card.description}
                                          onChange={(e) => {
                                            const newCards = [...impactData.impact_cards];
                                            newCards[cardIndex].description = e.target.value;
                                            setImpactData({ ...impactData, impact_cards: newCards });
                                          }}
                                          className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                        />
                                      </div>
                                      <div>
                                        <label htmlFor="cms-highlight" className="block text-sm font-medium text-ink mb-2">
                                          Highlight
                                        </label>
                                        <input id="cms-highlight"
                                          type="text"
                                          value={card.highlight}
                                          onChange={(e) => {
                                            const newCards = [...impactData.impact_cards];
                                            newCards[cardIndex].highlight = e.target.value;
                                            setImpactData({ ...impactData, impact_cards: newCards });
                                          }}
                                          className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                          placeholder="e.g., 650,000+, 85%, 92%"
                                        />
                                      </div>
                                      <div>
                                        <label htmlFor="cms-stat-label" className="block text-sm font-medium text-ink mb-2">
                                          Stat Label
                                        </label>
                                        <input id="cms-stat-label"
                                          type="text"
                                          value={card.stat}
                                          onChange={(e) => {
                                            const newCards = [...impactData.impact_cards];
                                            newCards[cardIndex].stat = e.target.value;
                                            setImpactData({ ...impactData, impact_cards: newCards });
                                          }}
                                          className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                          placeholder="e.g., Trees Planted, Reduction in Kerosene Use"
                                        />
                                      </div>
                                    </div>
                                  </div>
                                ))}
                                <button
                                  onClick={() => setImpactData({
                                    ...impactData,
                                    impact_cards: [...impactData.impact_cards, {
                                      icon: "",
                                      title: "",
                                      description: "",
                                      highlight: "",
                                      stat: "",
                                    }]
                                  })}
                                  className="flex items-center gap-2 px-4 py-2 text-brand-700 hover:text-brand-900 transition-colors"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                  </svg>
                                  Add Impact Card
                                </button>
                              </div>
                            </div>

                            <div>
                              <label htmlFor="cms-stats-section-stats-section-title" className="block text-sm font-medium text-ink mb-2">
                                Stats Section
                              </label>
                              <div className="border border-ink/10 rounded-lg p-4 space-y-4">
                                <div>
                                  <label className="block text-sm font-medium text-ink mb-2">
                                    Stats Section Title
                                  </label>
                                  <input id="cms-stats-section-stats-section-title"
                                    type="text"
                                    value={impactData.stats_section.title}
                                    onChange={(e) =>
                                      setImpactData({
                                        ...impactData,
                                        stats_section: { ...impactData.stats_section, title: e.target.value }
                                      })
                                    }
                                    className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                  />
                                </div>
                                <div>
                                  <label htmlFor="cms-stats-section-description" className="block text-sm font-medium text-ink mb-2">
                                    Stats Section Description
                                  </label>
                                  <textarea id="cms-stats-section-description"
                                    rows={3}
                                    value={impactData.stats_section.description}
                                    onChange={(e) =>
                                      setImpactData({
                                        ...impactData,
                                        stats_section: { ...impactData.stats_section, description: e.target.value }
                                      })
                                    }
                                    className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                  />
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div>
                                    <label htmlFor="cms-button-text-3" className="block text-sm font-medium text-ink mb-2">
                                      Button Text
                                    </label>
                                    <input id="cms-button-text-3"
                                      type="text"
                                      value={impactData.stats_section.button_text}
                                      onChange={(e) =>
                                        setImpactData({
                                          ...impactData,
                                          stats_section: { ...impactData.stats_section, button_text: e.target.value }
                                        })
                                      }
                                      className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                    />
                                  </div>
                                  <div>
                                    <label htmlFor="cms-button-link-3" className="block text-sm font-medium text-ink mb-2">
                                      Button Link
                                    </label>
                                    <input id="cms-button-link-3"
                                      type="text"
                                      value={impactData.stats_section.button_link}
                                      onChange={(e) =>
                                        setImpactData({
                                          ...impactData,
                                          stats_section: { ...impactData.stats_section, button_link: e.target.value }
                                        })
                                      }
                                      className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                    />
                                  </div>
                                </div>
                                <div>
                                  <label htmlFor="cms-statistics-classname-flex-gap-2-classnam" className="block text-sm font-medium text-ink mb-2">
                                    Statistics
                                  </label>
                                  <div className="space-y-3">
                                    {impactData.stats_section.stats.map((stat, statIndex) => (
                                      <div key={statIndex} className="flex gap-2">
                                        <input
                                          type="text"
                                          value={stat.value}
                                          onChange={(e) => {
                                            const newStats = [...impactData.stats_section.stats];
                                            newStats[statIndex].value = e.target.value;
                                            setImpactData({
                                              ...impactData,
                                              stats_section: { ...impactData.stats_section, stats: newStats }
                                            });
                                          }}
                                          className="flex-1 px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 text-ink"
                                          placeholder={`Stat ${statIndex + 1} value`}
                                        />
                                        <input
                                          type="text"
                                          value={stat.label}
                                          onChange={(e) => {
                                            const newStats = [...impactData.stats_section.stats];
                                            newStats[statIndex].label = e.target.value;
                                            setImpactData({
                                              ...impactData,
                                              stats_section: { ...impactData.stats_section, stats: newStats }
                                            });
                                          }}
                                          className="flex-1 px-4 py-2 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 text-ink"
                                          placeholder={`Stat ${statIndex + 1} label`}
                                        />
                                        {impactData.stats_section.stats.length > 1 && (
                                          <button
                                            onClick={() => {
                                              const newStats = impactData.stats_section.stats.filter((_, i) => i !== statIndex);
                                              setImpactData({
                                                ...impactData,
                                                stats_section: { ...impactData.stats_section, stats: newStats }
                                              });
                                            }}
                                            className="px-3 py-2 text-red-500 hover:text-red-700 transition-colors"
                                          >
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                          </button>
                                        )}
                                      </div>
                                    ))}
                                    <button
                                      onClick={() => setImpactData({
                                        ...impactData,
                                        stats_section: {
                                          ...impactData.stats_section,
                                          stats: [...impactData.stats_section.stats, { value: "", label: "" }]
                                        }
                                      })}
                                      className="flex items-center gap-2 px-4 py-2 text-brand-700 hover:text-brand-900 transition-colors"
                                    >
                                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                      </svg>
                                      Add Statistic
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Preview Section */}
                            <div className="bg-white/55 rounded-lg p-6">
                              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                                <span className="w-2 h-2 bg-brand-700 rounded-full"></span>
                                Preview
                              </h3>
                              <div className="bg-[#f5f6f5] rounded-lg p-6">
                                <div className="text-center mb-8">
                                  <h2 className="text-2xl font-extrabold mb-2 text-brand-700">
                                    {impactData.section_title || "Our Impact"}
                                  </h2>
                                  <p className="text-ink mb-4">
                                    {impactData.section_description || "Transforming lives and landscapes through sustainable action"}
                                  </p>
                                  <div className="w-16 h-1 bg-gold-400 mx-auto rounded-full"></div>
                                </div>

                                {/* Impact Cards Preview */}
                                <div className="grid md:grid-cols-3 gap-6 mb-8">
                                  {impactData.impact_cards?.map((card, index) => (
                                    <div key={index} className="bg-white p-6 rounded-xl shadow-sm">
                                      <div className="w-12 h-12 mx-auto mb-4 flex items-center justify-center rounded-xl bg-brand-100 text-brand-800">
                                        <i className={`fas fa-${card.icon || 'tree'} text-lg`}></i>
                                      </div>
                                      <h3 className="text-lg font-bold mb-2 text-brand-700 text-center">
                                        {card.title || "Sample Title"}
                                      </h3>
                                      <p className="text-ink-muted mb-3 text-sm text-center">
                                        {card.description || "Sample description text"}
                                      </p>
                                      <div className="text-brand-700 font-semibold text-center">
                                        <span className="text-gold-400 font-bold">{card.highlight || "100%"}</span>{" "}
                                        {card.stat || "Sample Stat"}
                                      </div>
                                    </div>
                                  ))}
                                </div>

                                {/* Stats Section Preview */}
                                {impactData.stats_section && (
                                  <div className="bg-brand-900 text-white rounded-xl p-6">
                                    <div className="flex flex-col md:flex-row items-center">
                                      <div className="md:w-1/2 mb-4 md:mb-0 md:pr-4 text-center md:text-left">
                                        <h3 className="text-xl font-bold mb-2">{impactData.stats_section.title || "Our Progress in Numbers"}</h3>
                                        <p className="mb-4 text-gray-100 text-sm">
                                          {impactData.stats_section.description || "We measure our success not just by projects completed, but by lives transformed and ecosystems restored."}
                                        </p>
                                        <button className="bg-gold-400 hover:bg-[#e6c300] text-brand-700 font-bold py-2 px-4 rounded-full text-sm">
                                          {impactData.stats_section.button_text || "Read Our Annual Report"}
                                        </button>
                                      </div>
                                      <div className="md:w-1/2 grid grid-cols-2 gap-4 text-center">
                                        {impactData.stats_section.stats?.map((stat, index) => (
                                          <div key={index}>
                                            <div className="text-2xl font-extrabold mb-1 text-gold-400">
                                              {stat.value || "85%"}
                                            </div>
                                            <p className="text-gray-100 text-sm">{stat.label || "Project Success Rate"}</p>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>

                          </div>
                        </div>
                      )}

                      {/* Activities Section */}
                      {activeSection === "activities" && (
                        <div>
                          {/* Activities Actions */}
                          <div className="flex justify-end mb-6">
                            <button
                              onClick={() => {
                                const newActivity = {
                                  id: Date.now(),
                                  category_tag: "",
                                  card_title: "",
                                  description: "",
                                  image_url: "",
                                  learn_more_link: "",
                                  display_order: activitiesData.activities.length,
                                };
                                setActivitiesData({
                                  activities: [...activitiesData.activities, newActivity]
                                });
                              }}
                              className="flex items-center gap-2 px-4 py-2 bg-brand-950 text-white rounded-full hover:bg-brand-900 transition-all"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                              </svg>
                              Add Activity
                            </button>
                          </div>

                          <div className="space-y-8">
                            {activitiesData.activities.map((activity, index) => (
                              <div key={activity.id} className="bg-white/55 rounded-lg p-6">
                                <div className="flex items-center justify-between mb-4">
                                  <h3 className="text-lg font-semibold text-ink flex items-center gap-2">
                                    <span className="w-2 h-2 bg-brand-700 rounded-full"></span>
                                    Activity {index + 1}
                                  </h3>
                                  {activitiesData.activities.length > 1 && (
                                    <button
                                      onClick={() => {
                                        setActivitiesData({
                                          activities: activitiesData.activities.filter((_, i) => i !== index)
                                        });
                                      }}
                                      className="text-red-500 hover:text-red-700 transition-colors"
                                    >
                                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                      </svg>
                                    </button>
                                  )}
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-sm font-medium text-ink mb-2">
                                      Category Tag
                                    </label>
                                    <input id="cms-statistics-classname-flex-gap-2-classnam"
                                      type="text"
                                      value={activity.category_tag}
                                      onChange={(e) => {
                                        const updatedActivities = [...activitiesData.activities];
                                        updatedActivities[index] = { ...activity, category_tag: e.target.value };
                                        setActivitiesData({ activities: updatedActivities });
                                      }}
                                      className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                      placeholder="e.g., Research, Extension, Training"
                                    />
                                  </div>

                                  <div>
                                    <label htmlFor="cms-card-title" className="block text-sm font-medium text-ink mb-2">
                                      Card Title
                                    </label>
                                    <input id="cms-card-title"
                                      type="text"
                                      value={activity.card_title}
                                      onChange={(e) => {
                                        const updatedActivities = [...activitiesData.activities];
                                        updatedActivities[index] = { ...activity, card_title: e.target.value };
                                        setActivitiesData({ activities: updatedActivities });
                                      }}
                                      className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                      placeholder="e.g., Sustainable Agriculture Research"
                                    />
                                  </div>
                                </div>

                                <div className="mt-4">
                                  <label htmlFor="cms-description-2" className="block text-sm font-medium text-ink mb-2">
                                    Description
                                  </label>
                                  <textarea id="cms-description-2"
                                    rows={3}
                                    value={activity.description}
                                    onChange={(e) => {
                                      const updatedActivities = [...activitiesData.activities];
                                      updatedActivities[index] = { ...activity, description: e.target.value };
                                      setActivitiesData({ activities: updatedActivities });
                                    }}
                                    className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                    placeholder="Describe the activity in detail..."
                                  />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                                  <div>
                                    <label htmlFor="cms-image-url" className="block text-sm font-medium text-ink mb-2">
                                      Image URL
                                    </label>
                                    <input id="cms-image-url"
                                      type="url"
                                      value={activity.image_url}
                                      onChange={(e) => {
                                        const updatedActivities = [...activitiesData.activities];
                                        updatedActivities[index] = { ...activity, image_url: e.target.value };
                                        setActivitiesData({ activities: updatedActivities });
                                      }}
                                      className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                      placeholder="https://example.com/image.jpg"
                                    />
                                  </div>

                                  <div>
                                    <label htmlFor="cms-learn-more-link" className="block text-sm font-medium text-ink mb-2">
                                      Learn More Link
                                    </label>
                                    <input id="cms-learn-more-link"
                                      type="url"
                                      value={activity.learn_more_link}
                                      onChange={(e) => {
                                        const updatedActivities = [...activitiesData.activities];
                                        updatedActivities[index] = { ...activity, learn_more_link: e.target.value };
                                        setActivitiesData({ activities: updatedActivities });
                                      }}
                                      className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                      placeholder="https://example.com/learn-more"
                                    />
                                  </div>
                                </div>

                                <div className="mt-4">
                                  <label htmlFor="cms-display-order" className="block text-sm font-medium text-ink mb-2">
                                    Display Order
                                  </label>
                                  <input id="cms-display-order"
                                    type="number"
                                    value={activity.display_order}
                                    onChange={(e) => {
                                      const updatedActivities = [...activitiesData.activities];
                                      updatedActivities[index] = { ...activity, display_order: parseInt(e.target.value) || 0 };
                                      setActivitiesData({ activities: updatedActivities });
                                    }}
                                    className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                    min="0"
                                    placeholder="0"
                                  />
                                  <p className="text-xs text-ink-muted mt-1">Lower numbers appear first</p>
                                </div>
                              </div>
                            ))}

                            {activitiesData.activities.length === 0 && (
                              <div className="text-center py-8 text-ink-muted">
                                <p>No activities added yet. Click "Add Activity" to get started.</p>
                              </div>
                            )}

                            {/* Preview Section */}
                            <div className="bg-white/55 rounded-lg p-6">
                              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                                <span className="w-2 h-2 bg-brand-700 rounded-full"></span>
                                Preview
                              </h3>
                              <div className="glass rounded-2xl p-6">
                                <div className="text-center mb-8">
                                  <h2 className="text-3xl font-extrabold mb-2 text-brand-700">
                                    Our Core Activities
                                  </h2>
                                  <p className="text-ink-muted mb-4">
                                    Empowering communities and ecosystems through science, innovation, and sustainable action.
                                  </p>
                                  <div className="w-20 h-1 bg-gold-400 mx-auto rounded-full"></div>
                                </div>

                                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                  {activitiesData.activities?.map((activity, index) => (
                                    <div key={activity.id || index} className="group relative bg-white/90 backdrop-blur-md rounded-2xl overflow-hidden shadow-lg border border-[#e7ebe7]">
                                      <div className="relative overflow-hidden">
                                        <img
                                          src={activity.image_url || "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=1000&q=80"}
                                          alt={activity.card_title || "Activity"}
                                          className="w-full h-40 object-cover"
                                          onError={(e) => {
                                            const target = e.target as HTMLImageElement;
                                            target.src = "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=1000&q=80";
                                          }}
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-[#1e6508]/70 to-transparent"></div>
                                        <span className="absolute top-3 left-3 bg-white text-brand-800 text-xs font-semibold py-1 px-3 rounded-full">
                                          {activity.category_tag || "Category"}
                                        </span>
                                      </div>
                                      <div className="p-4">
                                        <h3 className="text-lg font-bold mb-2 text-brand-700">
                                          {activity.card_title || "Sample Activity"}
                                        </h3>
                                        <p className="text-ink-muted mb-3 text-sm leading-relaxed">
                                          {activity.description || "Sample description text for this activity."}
                                        </p>
                                        <a
                                          href={activity.learn_more_link || "#"}
                                          className="inline-flex items-center text-sm font-semibold text-brand-700 hover:text-gold-400 transition-colors"
                                        >
                                          Learn More
                                          <i className="fas fa-arrow-right ml-1 text-xs"></i>
                                        </a>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* CTA Section */}
                      {activeSection === "cta" && (
                        <div>

                          <div className="space-y-4">
                            <div>
                              <label htmlFor="cms-main-heading-2" className="block text-sm font-medium text-ink mb-2">
                                Main Heading
                              </label>
                              <input id="cms-main-heading-2"
                                type="text"
                                value={ctaData.main_heading}
                                onChange={(e) =>
                                  setCtaData({ ...ctaData, main_heading: e.target.value })
                                }
                                className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                placeholder="e.g., Join Our Mission"
                              />
                            </div>

                            <div>
                              <label htmlFor="cms-description-3" className="block text-sm font-medium text-ink mb-2">
                                Description
                              </label>
                              <textarea id="cms-description-3"
                                rows={3}
                                value={ctaData.description}
                                onChange={(e) =>
                                  setCtaData({ ...ctaData, description: e.target.value })
                                }
                                className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                placeholder="Brief description of the call-to-action..."
                              />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <div>
                                <label htmlFor="cms-button-1-text" className="block text-sm font-medium text-ink mb-2">
                                  Button 1 Text
                                </label>
                                <input id="cms-button-1-text"
                                  type="text"
                                  value={ctaData.button1_text}
                                  onChange={(e) =>
                                    setCtaData({ ...ctaData, button1_text: e.target.value })
                                  }
                                  className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                  placeholder="e.g., Get Started"
                                />
                              </div>
                              <div>
                                <label htmlFor="cms-button-1-link" className="block text-sm font-medium text-ink mb-2">
                                  Button 1 Link
                                </label>
                                <input id="cms-button-1-link"
                                  type="url"
                                  value={ctaData.button1_link}
                                  onChange={(e) =>
                                    setCtaData({ ...ctaData, button1_link: e.target.value })
                                  }
                                  className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                  placeholder="https://example.com"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <div>
                                <label htmlFor="cms-button-2-text" className="block text-sm font-medium text-ink mb-2">
                                  Button 2 Text
                                </label>
                                <input id="cms-button-2-text"
                                  type="text"
                                  value={ctaData.button2_text}
                                  onChange={(e) =>
                                    setCtaData({ ...ctaData, button2_text: e.target.value })
                                  }
                                  className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                  placeholder="e.g., Learn More"
                                />
                              </div>
                              <div>
                                <label htmlFor="cms-button-2-link" className="block text-sm font-medium text-ink mb-2">
                                  Button 2 Link
                                </label>
                                <input id="cms-button-2-link"
                                  type="url"
                                  value={ctaData.button2_link}
                                  onChange={(e) =>
                                    setCtaData({ ...ctaData, button2_link: e.target.value })
                                  }
                                  className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                  placeholder="https://example.com"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <div>
                                <label htmlFor="cms-button-3-text" className="block text-sm font-medium text-ink mb-2">
                                  Button 3 Text
                                </label>
                                <input id="cms-button-3-text"
                                  type="text"
                                  value={ctaData.button3_text}
                                  onChange={(e) =>
                                    setCtaData({ ...ctaData, button3_text: e.target.value })
                                  }
                                  className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                  placeholder="e.g., Contact Us"
                                />
                              </div>
                              <div>
                                <label htmlFor="cms-button-3-link" className="block text-sm font-medium text-ink mb-2">
                                  Button 3 Link
                                </label>
                                <input id="cms-button-3-link"
                                  type="url"
                                  value={ctaData.button3_link}
                                  onChange={(e) =>
                                    setCtaData({ ...ctaData, button3_link: e.target.value })
                                  }
                                  className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                  placeholder="https://example.com"
                                />
                              </div>
                            </div>

                            <div>
                              <label htmlFor="cms-background-image-url" className="block text-sm font-medium text-ink mb-2">
                                Background Image URL
                              </label>
                              <input id="cms-background-image-url"
                                type="url"
                                value={ctaData.background_image_url}
                                onChange={(e) =>
                                  setCtaData({ ...ctaData, background_image_url: e.target.value })
                                }
                                className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-transparent text-ink"
                                placeholder="https://example.com/background.jpg"
                              />
                            </div>

                            {/* Preview Section */}
                            <div className="bg-white/55 rounded-lg p-6">
                              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                                <span className="w-2 h-2 bg-brand-700 rounded-full"></span>
                                Preview
                              </h3>
                              <div className="bg-brand-800 rounded-lg p-8 text-white relative overflow-hidden">
                                {/* Decorative lights */}
                                <div className="absolute inset-0">
                                  <div className="absolute w-32 h-32 bg-gold-400/20 rounded-full blur-2xl top-4 left-4 animate-pulse"></div>
                                  <div className="absolute w-36 h-36 bg-white/10 rounded-full blur-2xl bottom-4 right-4 animate-pulse"></div>
                                </div>

                                <div className="text-center relative z-10">
                                  <h2 className="text-2xl md:text-3xl font-extrabold mb-4 drop-shadow-lg">
                                    {ctaData.main_heading || "Main Heading"}
                                  </h2>
                                  <p className="text-base md:text-lg mb-6 max-w-2xl mx-auto text-white/90 leading-relaxed">
                                    {ctaData.description || "Enter a description..."}
                                  </p>

                                  <div className="flex flex-col sm:flex-row justify-center gap-3">
                                    {ctaData.button1_text && (
                                      <button className="bg-gold-400 text-brand-950 font-semibold py-2 px-6 rounded-lg hover:bg-gold-300 transition-colors">
                                        {ctaData.button1_text}
                                      </button>
                                    )}
                                    {ctaData.button2_text && (
                                      <button className="border-2 border-white/80 text-white font-bold py-2 px-6 rounded-full hover:bg-white/10 transition-all duration-300">
                                        {ctaData.button2_text}
                                      </button>
                                    )}
                                    {ctaData.button3_text && (
                                      <button className="border-2 border-white/80 text-white font-bold py-2 px-6 rounded-full hover:bg-white/10 transition-all duration-300">
                                        {ctaData.button3_text}
                                      </button>
                                    )}
                                    {!ctaData.button1_text && !ctaData.button2_text && !ctaData.button3_text && (
                                      <p className="text-white/70 text-sm">Add buttons to see them here</p>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Contact Section */}
                      {activeSection === "contact" && (
                        <div>

                          <div className="space-y-8">
                            {/* Header Section */}
                            <div className="bg-blue-50 rounded-lg p-6">
                              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                                Header Information
                              </h3>
                              <div className="space-y-4">
                                <div>
                                  <label htmlFor="cms-section-title-3" className="block text-sm font-medium text-ink mb-2">
                                    Section Title
                                  </label>
                                  <input id="cms-section-title-3"
                                    type="text"
                                    value={contactData.section_title}
                                    onChange={(e) =>
                                      setContactData({ ...contactData, section_title: e.target.value })
                                    }
                                    className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 text-ink"
                                    placeholder="e.g., Get In Touch"
                                  />
                                </div>

                                <div>
                                  <label htmlFor="cms-description-4" className="block text-sm font-medium text-ink mb-2">
                                    Description
                                  </label>
                                  <textarea id="cms-description-4"
                                    rows={3}
                                    value={contactData.description}
                                    onChange={(e) =>
                                      setContactData({ ...contactData, description: e.target.value })
                                    }
                                    className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 text-ink resize-vertical"
                                    placeholder="Brief description for the contact section..."
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Contact Information Section */}
                            <div className="bg-green-50 rounded-lg p-6">
                              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                                Contact Information
                              </h3>

                              <div className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div>
                                    <label htmlFor="cms-address-title" className="block text-sm font-medium text-ink mb-2">
                                      Address Title
                                    </label>
                                    <input id="cms-address-title"
                                      type="text"
                                      value={contactData.address_title}
                                      onChange={(e) =>
                                        setContactData({ ...contactData, address_title: e.target.value })
                                      }
                                      className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 text-ink"
                                      placeholder="e.g., Our Office"
                                    />
                                  </div>
                                  <div>
                                    <label htmlFor="cms-phone-label" className="block text-sm font-medium text-ink mb-2">
                                      Phone Label
                                    </label>
                                    <input id="cms-phone-label"
                                      type="text"
                                      value={contactData.phone_label}
                                      onChange={(e) =>
                                        setContactData({ ...contactData, phone_label: e.target.value })
                                      }
                                      className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 text-ink"
                                      placeholder="e.g., Phone"
                                    />
                                  </div>
                                </div>

                                <div>
                                  <label htmlFor="cms-full-address" className="block text-sm font-medium text-ink mb-2">
                                    Full Address
                                  </label>
                                  <textarea id="cms-full-address"
                                    rows={3}
                                    value={contactData.full_address}
                                    onChange={(e) =>
                                      setContactData({ ...contactData, full_address: e.target.value })
                                    }
                                    className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 text-ink resize-vertical"
                                    placeholder="Complete address..."
                                  />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div>
                                    <label htmlFor="cms-phone-number" className="block text-sm font-medium text-ink mb-2">
                                      Phone Number
                                    </label>
                                    <input id="cms-phone-number"
                                      type="tel"
                                      value={contactData.phone_number}
                                      onChange={(e) =>
                                        setContactData({ ...contactData, phone_number: e.target.value })
                                      }
                                      className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 text-ink"
                                      placeholder="+1 (555) 123-4567"
                                    />
                                  </div>
                                  <div>
                                    <label htmlFor="cms-email-address" className="block text-sm font-medium text-ink mb-2">
                                      Email Address
                                    </label>
                                    <input id="cms-email-address"
                                      type="email"
                                      value={contactData.email_address}
                                      onChange={(e) =>
                                        setContactData({ ...contactData, email_address: e.target.value })
                                      }
                                      className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 text-ink"
                                      placeholder="contact@crrdc.edu"
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Social Media Section */}
                            <div className="bg-purple-50 rounded-lg p-6">
                              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                                <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
                                Social Media Links
                              </h3>

                              <div className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div>
                                    <label htmlFor="cms-facebook-url" className="block text-sm font-medium text-ink mb-2">
                                      Facebook URL
                                    </label>
                                    <input id="cms-facebook-url"
                                      type="url"
                                      value={contactData.facebook_url}
                                      onChange={(e) =>
                                        setContactData({ ...contactData, facebook_url: e.target.value })
                                      }
                                      className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 text-ink"
                                      placeholder="https://facebook.com/crrdc"
                                    />
                                  </div>
                                  <div>
                                    <label htmlFor="cms-twitter-url" className="block text-sm font-medium text-ink mb-2">
                                      Twitter URL
                                    </label>
                                    <input id="cms-twitter-url"
                                      type="url"
                                      value={contactData.twitter_url}
                                      onChange={(e) =>
                                        setContactData({ ...contactData, twitter_url: e.target.value })
                                      }
                                      className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 text-ink"
                                      placeholder="https://twitter.com/crrdc"
                                    />
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div>
                                    <label htmlFor="cms-instagram-url" className="block text-sm font-medium text-ink mb-2">
                                      Instagram URL
                                    </label>
                                    <input id="cms-instagram-url"
                                      type="url"
                                      value={contactData.instagram_url}
                                      onChange={(e) =>
                                        setContactData({ ...contactData, instagram_url: e.target.value })
                                      }
                                      className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 text-ink"
                                      placeholder="https://instagram.com/crrdc"
                                    />
                                  </div>
                                  <div>
                                    <label htmlFor="cms-linkedin-url" className="block text-sm font-medium text-ink mb-2">
                                      LinkedIn URL
                                    </label>
                                    <input id="cms-linkedin-url"
                                      type="url"
                                      value={contactData.linkedin_url}
                                      onChange={(e) =>
                                        setContactData({ ...contactData, linkedin_url: e.target.value })
                                      }
                                      className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 text-ink"
                                      placeholder="https://linkedin.com/company/crrdc"
                                    />
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div>
                                    <label htmlFor="cms-youtube-url" className="block text-sm font-medium text-ink mb-2">
                                      YouTube URL
                                    </label>
                                    <input id="cms-youtube-url"
                                      type="url"
                                      value={contactData.youtube_url}
                                      onChange={(e) =>
                                        setContactData({ ...contactData, youtube_url: e.target.value })
                                      }
                                      className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 text-ink"
                                      placeholder="https://youtube.com/c/crrdc"
                                    />
                                  </div>
                                  <div>
                                    <label htmlFor="cms-map-embed-url" className="block text-sm font-medium text-ink mb-2">
                                      Map Embed URL
                                    </label>
                                    <input id="cms-map-embed-url"
                                      type="url"
                                      value={contactData.map_embed_url}
                                      onChange={(e) =>
                                        setContactData({ ...contactData, map_embed_url: e.target.value })
                                      }
                                      className="w-full px-4 py-3 border border-ink/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-700/30 text-ink"
                                      placeholder="https://maps.google.com/embed?..."
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Preview Section */}
                            <div className="bg-white/55 rounded-lg p-6">
                              <h3 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
                                <span className="w-2 h-2 bg-brand-700 rounded-full"></span>
                                Preview
                              </h3>
                              <div className="glass rounded-2xl overflow-hidden">
                                {/* Contact Section Preview */}
                                <section className="py-16 bg-white">
                                  <div className="container mx-auto px-6">
                                    <div className="flex flex-col md:flex-row md:gap-12 lg:gap-16">
                                      {/* Left side - contact info */}
                                      <div className="md:w-1/2 flex flex-col justify-between">
                                        <div>
                                          <h2 className="text-3xl md:text-4xl font-extrabold mb-6 text-brand-700">
                                            {contactData.section_title || "Get In Touch"}
                                          </h2>
                                          <p className="text-lg mb-10 text-ink leading-relaxed max-w-lg">
                                            {contactData.description || "Have questions about our work or want to explore partnership opportunities? We'd love to hear from you."}
                                          </p>

                                          {/* Contact Info */}
                                          <div className="space-y-7">
                                            {/* Address */}
                                            <div className="flex items-start">
                                              <div className="flex-shrink-0 bg-gold-400 text-brand-950 w-12 h-12 flex items-center justify-center rounded-full mr-4 shadow-md">
                                                <i className="fas fa-map-marker-alt text-lg"></i>
                                              </div>
                                              <div>
                                                <h4 className="font-semibold text-lg text-brand-700">
                                                  {contactData.address_title || "Headquarters"}
                                                </h4>
                                                <p className="text-ink-muted text-sm leading-relaxed">
                                                  {contactData.full_address || "RET Complex Building, Central Luzon State University, Science City of Muñoz, Nueva Ecija, 3120"}
                                                </p>
                                              </div>
                                            </div>

                                            {/* Phone */}
                                            <div className="flex items-center">
                                              <div className="flex-shrink-0 bg-gold-400 text-brand-950 w-12 h-12 flex items-center justify-center rounded-full mr-4 shadow-md">
                                                <i className="fas fa-phone-alt text-lg"></i>
                                              </div>
                                              <div>
                                                <h4 className="font-semibold text-lg text-brand-700">
                                                  {contactData.phone_label || "Phone (CLSU)"}
                                                </h4>
                                                <p className="text-ink-muted text-sm">{contactData.phone_number || "+63 9537 267 511"}</p>
                                              </div>
                                            </div>

                                            {/* Email */}
                                            <div className="flex items-center">
                                              <div className="flex-shrink-0 bg-gold-400 text-brand-950 w-12 h-12 flex items-center justify-center rounded-full mr-4 shadow-md">
                                                <i className="fas fa-envelope text-lg"></i>
                                              </div>
                                              <div>
                                                <h4 className="font-semibold text-lg text-brand-700">
                                                  Email
                                                </h4>
                                                <p className="text-ink-muted text-sm">
                                                  {contactData.email_address || "researchoffice@clsu.edu.ph"}
                                                </p>
                                              </div>
                                            </div>
                                          </div>

                                          {/* Social Links */}
                                          <div className="mt-12">
                                            <h4 className="font-semibold text-lg mb-4 text-brand-700">
                                              Follow Us
                                            </h4>
                                            <div className="flex flex-wrap gap-4">
                                              {contactData.facebook_url && contactData.facebook_url !== "#" && (
                                                <div className="bg-[#ebeceb] hover:bg-gold-400 text-brand-950 w-12 h-12 flex items-center justify-center rounded-full shadow-sm transition duration-300 cursor-pointer">
                                                  <i className="fab fa-facebook-f text-lg"></i>
                                                </div>
                                              )}
                                              {contactData.twitter_url && contactData.twitter_url !== "#" && (
                                                <div className="bg-[#ebeceb] hover:bg-gold-400 text-brand-950 w-12 h-12 flex items-center justify-center rounded-full shadow-sm transition duration-300 cursor-pointer">
                                                  <i className="fab fa-twitter text-lg"></i>
                                                </div>
                                              )}
                                              {contactData.instagram_url && contactData.instagram_url !== "#" && (
                                                <div className="bg-[#ebeceb] hover:bg-gold-400 text-brand-950 w-12 h-12 flex items-center justify-center rounded-full shadow-sm transition duration-300 cursor-pointer">
                                                  <i className="fab fa-instagram text-lg"></i>
                                                </div>
                                              )}
                                              {contactData.linkedin_url && contactData.linkedin_url !== "#" && (
                                                <div className="bg-[#ebeceb] hover:bg-gold-400 text-brand-950 w-12 h-12 flex items-center justify-center rounded-full shadow-sm transition duration-300 cursor-pointer">
                                                  <i className="fab fa-linkedin-in text-lg"></i>
                                                </div>
                                              )}
                                              {contactData.youtube_url && contactData.youtube_url !== "#" && (
                                                <div className="bg-[#ebeceb] hover:bg-gold-400 text-brand-950 w-12 h-12 flex items-center justify-center rounded-full shadow-sm transition duration-300 cursor-pointer">
                                                  <i className="fab fa-youtube text-lg"></i>
                                                </div>
                                              )}
                                              {(!contactData.facebook_url || contactData.facebook_url === "#") &&
                                                (!contactData.twitter_url || contactData.twitter_url === "#") &&
                                                (!contactData.instagram_url || contactData.instagram_url === "#") &&
                                                (!contactData.linkedin_url || contactData.linkedin_url === "#") &&
                                                (!contactData.youtube_url || contactData.youtube_url === "#") && (
                                                  <p className="text-ink-muted text-sm">Add social media URLs to see them here</p>
                                                )}
                                            </div>
                                          </div>
                                        </div>

                                        {/* Google Map */}
                                        <div className="mt-12 rounded-2xl overflow-hidden shadow-lg border border-[#145006]/20">
                                          {contactData.map_embed_url ? (
                                            <iframe
                                              title="CRRDC Location Map"
                                              className="w-full h-48 md:h-56"
                                              src={contactData.map_embed_url}
                                              allowFullScreen
                                              loading="lazy"
                                              referrerPolicy="no-referrer-when-downgrade"
                                            ></iframe>
                                          ) : (
                                            <div className="w-full h-48 md:h-56 bg-gray-200 flex items-center justify-center">
                                              <div className="text-center">
                                                <i className="fas fa-map-marker-alt text-4xl text-ink-muted mb-2"></i>
                                                <p className="text-ink-muted text-sm">Map embed URL not provided</p>
                                                <p className="text-ink-muted text-xs mt-1">Add a Google Maps embed URL to see the map here</p>
                                              </div>
                                            </div>
                                          )}
                                        </div>
                                      </div>

                                      {/* Right side - contact form */}
                                      <div className="md:w-1/2 mt-10 md:mt-0">
                                        <form className="bg-[#ebeceb] p-8 rounded-2xl shadow-lg border border-ink/10">
                                          <h3 className="text-2xl font-bold text-brand-700 mb-8">
                                            Send Us a Message
                                          </h3>

                                          <div className="space-y-6">
                                            <div>
                                              <label htmlFor="preview-name" className="block text-ink font-medium mb-2">
                                                Your Name
                                              </label>
                                              <input
                                                type="text"
                                                id="preview-name"
                                                className="w-full px-4 py-3 rounded-xl border border-ink/10 focus:outline-none focus:ring-2 focus:ring-brand-700/30 text-ink bg-white/75"
                                                placeholder="Enter your name"
                                                disabled
                                              />
                                            </div>

                                            <div>
                                              <label htmlFor="preview-email" className="block text-ink font-medium mb-2">
                                                Email Address
                                              </label>
                                              <input
                                                type="email"
                                                id="preview-email"
                                                className="w-full px-4 py-3 rounded-xl border border-ink/10 focus:outline-none focus:ring-2 focus:ring-brand-700/30 text-ink bg-white/75"
                                                placeholder="Enter your email"
                                                disabled
                                              />
                                            </div>

                                            <div>
                                              <label htmlFor="preview-subject" className="block text-ink font-medium mb-2">
                                                Subject
                                              </label>
                                              <input
                                                type="text"
                                                id="preview-subject"
                                                className="w-full px-4 py-3 rounded-xl border border-ink/10 focus:outline-none focus:ring-2 focus:ring-brand-700/30 text-ink bg-white/75"
                                                placeholder="Enter subject"
                                                disabled
                                              />
                                            </div>

                                            <div>
                                              <label htmlFor="preview-message" className="block text-ink font-medium mb-2">
                                                Message
                                              </label>
                                              <textarea
                                                id="preview-message"
                                                rows={5}
                                                className="w-full px-4 py-3 rounded-xl border border-ink/10 focus:outline-none focus:ring-2 focus:ring-brand-700/30 text-ink bg-white/75"
                                                placeholder="Write your message here..."
                                                disabled
                                              ></textarea>
                                            </div>

                                            <button
                                              type="button"
                                              className="w-full bg-brand-950 hover:bg-brand-900 text-white font-bold py-3 px-6 rounded-full shadow-md transition duration-300"
                                              disabled
                                            >
                                              Send Message
                                            </button>
                                          </div>
                                        </form>
                                      </div>
                                    </div>
                                  </div>
                                </section>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Version History Panel */}
      {versionPanelOpen && (
        <div className="fixed inset-y-0 right-0 z-40 flex">
          <div aria-hidden="true" className="fixed inset-0 bg-black/40" onClick={() => setVersionPanelOpen(false)} />
          <div role="dialog" aria-modal="true" aria-labelledby="version-history-title" className="relative ml-auto flex w-full max-w-[400px] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-ink/10 bg-white/55">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-brand-700" />
                <h3 id="version-history-title" className="font-semibold text-ink text-sm">Version History - {activeSection}</h3>
              </div>
              <button
                type="button"
                onClick={() => setVersionPanelOpen(false)}
                aria-label="Close version history"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:bg-white/70 hover:text-ink"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {versionsLoading && (
                <p className="text-sm text-ink-muted">Loading versions...</p>
              )}
              {!versionsLoading && versionsError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                  <p className="text-xs text-red-700">{versionsError}</p>
                </div>
              )}
              {!versionsLoading && !versionsError && versions.length === 0 && (
                <div className="p-4 rounded-lg border border-dashed border-ink/10 bg-white/55 text-center">
                  <p className="text-sm text-ink-muted italic">No saved versions yet.</p>
                  <p className="text-xs text-ink-muted mt-1">Click Save Version to create your first snapshot.</p>
                </div>
              )}
              <div className="space-y-3">
                {versions.map((v) => (
                  <div key={v.id} className="p-3 border border-ink/10 rounded-lg bg-white/55">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold text-ink">{new Date(v.created_at).toLocaleString()}</span>
                      <button
                        onClick={() => handleRollback(v.id)}
                        disabled={rollbackLoadingId === v.id}
                        className="flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <RotateCcw className={`w-3 h-3 ${rollbackLoadingId === v.id ? "animate-spin" : ""}`} />
                        {rollbackLoadingId === v.id ? "Rolling back..." : "Rollback"}
                      </button>
                    </div>
                    {v.saved_by_email && <p className="text-xs text-ink-muted">by {v.saved_by_email}</p>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Container */}
      <ToastContainer toasts={toasts} onClose={removeToast} />
    </>
  );
}