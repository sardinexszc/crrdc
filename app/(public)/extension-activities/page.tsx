"use client";

export const dynamic = "force-dynamic";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/utils/supabase/client";
import Header from "../components/common/header";
import Footer from "../components/common/footer";
import { ArrowRight, MapPin, Calendar } from "lucide-react";

interface ExtensionActivity {
  id: string;
  title: string;
  summary: string;
  image_url: string;
  activity_date: string;
  location: string;
  partner: string;
  category: string;
  cta_link: string;
  tags?: string[];
  is_featured?: boolean;
  editorial_status: "draft" | "in_review" | "approved" | "published";
  is_active: boolean;
  created_at: string;
}

export default function ExtensionActivitiesPublicPage() {
  const [activities, setActivities] = useState<ExtensionActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedYear, setSelectedYear] = useState("all");
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [sessionId, setSessionId] = useState("");

  const trackEvent = useCallback(async (
    eventType: "page_view" | "filter_change" | "cta_click" | "featured_cta_click",
    payload?: {
      activityId?: string;
      category?: string;
      filterYear?: string;
      filterMonth?: string;
      metadata?: Record<string, unknown>;
    }
  ) => {
    try {
      await supabase.from("extension_activity_events").insert({
        activity_id: payload?.activityId || null,
        event_type: eventType,
        category: payload?.category || null,
        filter_year: payload?.filterYear || null,
        filter_month: payload?.filterMonth || null,
        session_id: sessionId || null,
        metadata: payload?.metadata || {},
      });
    } catch {
      // No-op to avoid interrupting public UX if analytics write fails.
    }
  }, [sessionId]);

  useEffect(() => {
    const storageKey = "extensionActivitiesSessionId";
    const existingSession = typeof window !== "undefined" ? localStorage.getItem(storageKey) : null;
    const currentSession = existingSession || `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    if (!existingSession && typeof window !== "undefined") {
      localStorage.setItem(storageKey, currentSession);
    }

    setSessionId(currentSession);
  }, []);

  useEffect(() => {
    fetchActivities();
  }, []);

  useEffect(() => {
    if (!sessionId) return;

    trackEvent("page_view", {
      metadata: {
        page: "extension-activities",
      },
    });
  }, [sessionId, trackEvent]);

  const fetchActivities = async () => {
    try {
      const { data, error } = await supabase
        .from("extension_activities")
        .select("*")
        .eq("is_active", true)
        .eq("editorial_status", "published")
        .order("activity_date", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) throw error;
      setActivities(data || []);
    } catch (error) {
      console.error("Error fetching extension activities:", error);
    } finally {
      setLoading(false);
    }
  };

  const categories = ["all", ...Array.from(new Set(activities.map((a) => a.category).filter(Boolean)))];
  const years = [
    "all",
    ...Array.from(new Set(activities.map((a) => new Date(a.activity_date).getFullYear().toString()))).sort(
      (a, b) => Number(b) - Number(a)
    ),
  ];

  const months = [
    { value: "all", label: "All Months" },
    { value: "1", label: "January" },
    { value: "2", label: "February" },
    { value: "3", label: "March" },
    { value: "4", label: "April" },
    { value: "5", label: "May" },
    { value: "6", label: "June" },
    { value: "7", label: "July" },
    { value: "8", label: "August" },
    { value: "9", label: "September" },
    { value: "10", label: "October" },
    { value: "11", label: "November" },
    { value: "12", label: "December" },
  ];

  const filteredActivities =
    activities.filter((activity) => {
      const matchesCategory = selectedCategory === "all" || activity.category === selectedCategory;
      const activityDate = new Date(activity.activity_date);
      const matchesYear = selectedYear === "all" || activityDate.getFullYear().toString() === selectedYear;
      const matchesMonth = selectedMonth === "all" || (activityDate.getMonth() + 1).toString() === selectedMonth;
      return matchesCategory && matchesYear && matchesMonth;
    });

  const featuredActivity = filteredActivities.find((activity) => activity.is_featured);
  const regularActivities = featuredActivity
    ? filteredActivities.filter((activity) => activity.id !== featuredActivity.id)
    : filteredActivities;

  useEffect(() => {
    if (!sessionId) return;

    trackEvent("filter_change", {
      category: selectedCategory,
      filterYear: selectedYear,
      filterMonth: selectedMonth,
      metadata: {
        results: filteredActivities.length,
      },
    });
  }, [selectedCategory, selectedYear, selectedMonth, filteredActivities.length, sessionId, trackEvent]);

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center hero-gradient z-50">
        <img src="/images/logo.gif" alt="Loading..." className="w-32 h-32 sm:w-40 sm:h-40" />
      </div>
    );
  }

  return (
    <main className="min-h-screen flex flex-col bg-gray-50">
      <Header />

      <section className="hero-gradient text-white py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-4xl sm:text-5xl font-bold mb-6">Extension Activities</h1>
            <p className="text-xl text-white/90">
              Explore CRRDC extension initiatives and community engagements.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white border-b">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex gap-2 flex-wrap justify-center mb-4">
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-6 py-2 rounded-full font-medium transition-all ${
                  selectedCategory === category
                    ? "bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] text-white shadow-lg"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </button>
            ))}
          </div>

          <div className="flex flex-col md:flex-row gap-3 justify-center">
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
            >
              {years.map((year) => (
                <option key={year} value={year}>
                  {year === "all" ? "All Years" : year}
                </option>
              ))}
            </select>

            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-900"
            >
              {months.map((month) => (
                <option key={month.value} value={month.value}>
                  {month.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          {featuredActivity && (
            <article className="mb-10 bg-white rounded-2xl shadow-lg overflow-hidden border border-yellow-200">
              <div className="grid grid-cols-1 md:grid-cols-2">
                <div className="h-64 md:h-auto bg-gradient-to-br from-[#1e6508] to-[#fbd502]">
                  {featuredActivity.image_url ? (
                    <img
                      src={featuredActivity.image_url}
                      alt={featuredActivity.title}
                      className="w-full h-full object-cover"
                    />
                  ) : null}
                </div>
                <div className="p-8">
                  <span className="inline-flex px-3 py-1 rounded-full bg-yellow-100 text-yellow-800 text-xs font-bold mb-3">
                    Featured Extension Activity
                  </span>
                  <h2 className="text-2xl font-extrabold text-gray-900 mb-3">{featuredActivity.title}</h2>
                  <p className="text-gray-700 mb-4 leading-relaxed">{featuredActivity.summary}</p>
                  <p className="text-sm text-gray-600 mb-2">
                    {new Date(featuredActivity.activity_date).toLocaleDateString()}
                    {featuredActivity.location ? ` • ${featuredActivity.location}` : ""}
                  </p>
                  {featuredActivity.partner && <p className="text-sm text-gray-600 mb-4">Partner: {featuredActivity.partner}</p>}
                  {featuredActivity.cta_link && (
                    <a
                      href={featuredActivity.cta_link}
                      target={featuredActivity.cta_link.startsWith("http") ? "_blank" : undefined}
                      rel={featuredActivity.cta_link.startsWith("http") ? "noopener noreferrer" : undefined}
                      onClick={() =>
                        trackEvent("featured_cta_click", {
                          activityId: featuredActivity.id,
                          category: featuredActivity.category,
                          filterYear: selectedYear,
                          filterMonth: selectedMonth,
                          metadata: {
                            target: featuredActivity.cta_link,
                            title: featuredActivity.title,
                          },
                        })
                      }
                      className="inline-flex items-center gap-2 font-semibold text-[#1e6508] hover:underline"
                    >
                      Learn More
                      <ArrowRight className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            </article>
          )}

          {regularActivities.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-gray-500 text-lg">No published extension activities available yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {regularActivities.map((activity, index) => (
                <article
                  key={activity.id}
                  className="group bg-white rounded-xl shadow-md overflow-hidden hover:shadow-2xl transition-all duration-300 hover:scale-105"
                  style={{ animationDelay: `${index * 80}ms` }}
                >
                  <div className="relative h-48 overflow-hidden bg-gradient-to-br from-[#1e6508] to-[#fbd502]">
                    {activity.image_url ? (
                      <img
                        src={activity.image_url}
                        alt={activity.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <span className="text-6xl font-bold text-white/30">
                          {activity.title.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}
                    <div className="absolute top-4 right-4">
                      <span className="px-3 py-1 bg-white/90 backdrop-blur-sm text-[#1e6508] rounded-full text-sm font-semibold">
                        {activity.category}
                      </span>
                    </div>
                  </div>

                  <div className="p-6">
                    <h2 className="text-xl font-bold text-gray-900 mb-3 group-hover:text-[#1e6508] transition-colors">
                      {activity.title}
                    </h2>
                    <p className="text-gray-600 mb-4 line-clamp-3">{activity.summary}</p>

                    <div className="space-y-2 mb-4 text-sm text-gray-600">
                      <p className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-[#1e6508]" />
                        {new Date(activity.activity_date).toLocaleDateString()}
                      </p>
                      {activity.location && (
                        <p className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-[#1e6508]" />
                          {activity.location}
                        </p>
                      )}
                      {activity.partner && <p className="text-xs text-gray-500">Partner: {activity.partner}</p>}
                    </div>

                    {activity.cta_link && (
                      <a
                        href={activity.cta_link}
                        target={activity.cta_link.startsWith("http") ? "_blank" : undefined}
                        rel={activity.cta_link.startsWith("http") ? "noopener noreferrer" : undefined}
                        onClick={() =>
                          trackEvent("cta_click", {
                            activityId: activity.id,
                            category: activity.category,
                            filterYear: selectedYear,
                            filterMonth: selectedMonth,
                            metadata: {
                              target: activity.cta_link,
                              title: activity.title,
                            },
                          })
                        }
                        className="inline-flex items-center gap-2 text-[#1e6508] font-semibold hover:underline"
                      >
                        Learn More
                        <ArrowRight className="w-4 h-4" />
                      </a>
                    )}

                    {activity.tags && activity.tags.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {activity.tags.slice(0, 3).map((tag) => (
                          <span key={tag} className="px-2 py-1 rounded-full text-xs bg-gray-100 text-gray-600">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </main>
  );
}
