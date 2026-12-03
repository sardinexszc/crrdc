"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/utils/supabase/client";
import Header from "../components/common/header";
import Footer from "../components/common/footer";
import { ArrowRight, MapPin, Calendar, Handshake, Star } from "lucide-react";
import PageHero from "../components/common/page-hero";
import FilterChips from "../components/common/filter-chips";
import { CardGridSkeleton, EmptyState, ErrorState } from "../components/common/states";

export interface ExtensionActivity {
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

// Interactive part of the Extension Activities page. The server page passes
// the first list in; this only fetches again when the visitor retries.
export default function ExtensionActivitiesView({
  initialActivities,
  initialError,
}: {
  initialActivities: ExtensionActivity[];
  initialError: boolean;
}) {
  const [activities, setActivities] = useState<ExtensionActivity[]>(initialActivities);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(initialError);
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
      // Sent through the server (validated and rate limited) rather than written
      // to the database from the browser. keepalive lets CTA clicks finish while
      // the visitor leaves the page.
      await fetch("/api/public/extension-events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          eventType,
          activityId: payload?.activityId || null,
          category: payload?.category || null,
          filterYear: payload?.filterYear || null,
          filterMonth: payload?.filterMonth || null,
          sessionId: sessionId || null,
          metadata: payload?.metadata || {},
        }),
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
    if (!sessionId) return;

    trackEvent("page_view", {
      metadata: {
        page: "extension-activities",
      },
    });
  }, [sessionId, trackEvent]);

  const fetchActivities = async () => {
    setLoading(true);
    setLoadError(false);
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
      setLoadError(true);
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

  const formatDate = (value: string) =>
    // Fixed locale and time zone so the server and the browser print the same date.
    new Date(value).toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Manila" });
  const linkProps = (link: string) =>
    link.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {};
  const selectClass =
    "h-10 rounded-full border border-moss-950/10 bg-white/70 px-3 text-sm text-moss-950 focus:border-moss-700 focus:outline-none focus:ring-2 focus:ring-moss-700/20";

  return (
    <main className="flex min-h-screen flex-col bg-canvas">
      <Header />

      <PageHero
        title="Extension Activities"
        description="Explore CRRDC extension initiatives and community engagements."
      />

      <section className="flex-1 py-12 md:py-16">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          {!loading && !loadError && (
            <div className="mb-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <FilterChips
                label="Filter activities by category"
                value={selectedCategory}
                onChange={setSelectedCategory}
                options={categories.map((category) => ({
                  value: category,
                  label: category.charAt(0).toUpperCase() + category.slice(1),
                }))}
              />
              <div className="flex gap-3">
                <label className="sr-only" htmlFor="activity-year">Year</label>
                <select id="activity-year" value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)} className={selectClass}>
                  {years.map((year) => (
                    <option key={year} value={year}>{year === "all" ? "All Years" : year}</option>
                  ))}
                </select>
                <label className="sr-only" htmlFor="activity-month">Month</label>
                <select id="activity-month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className={selectClass}>
                  {months.map((month) => (
                    <option key={month.value} value={month.value}>{month.label}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {loading ? (
            <CardGridSkeleton />
          ) : loadError ? (
            <ErrorState onRetry={fetchActivities} />
          ) : (
            <>
              {featuredActivity && (
                <article className="mb-10 overflow-hidden rounded-[1.75rem] glass">
                  <div className="grid grid-cols-1 md:grid-cols-2">
                    <div className="aspect-[16/10] bg-moss-900 md:aspect-auto md:min-h-72">
                      {featuredActivity.image_url && (
                        <img src={featuredActivity.image_url} alt="" className="h-full w-full object-cover" />
                      )}
                    </div>
                    <div className="flex flex-col p-8 md:p-10">
                      <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-gold-400 px-3 py-1 text-xs font-bold text-moss-950">
                        <Star aria-hidden="true" className="h-3.5 w-3.5 fill-current" />
                        Featured Extension Activity
                      </span>
                      <h2 className="mt-4 text-2xl font-semibold tracking-tight text-moss-950 md:text-3xl">{featuredActivity.title}</h2>
                      <p className="mt-3 leading-relaxed text-moss-700">{featuredActivity.summary}</p>
                      <ul className="mt-5 space-y-2 text-sm text-moss-700">
                        <li className="flex items-center gap-2">
                          <Calendar aria-hidden="true" className="h-4 w-4 text-moss-700" />
                          {formatDate(featuredActivity.activity_date)}
                        </li>
                        {featuredActivity.location && (
                          <li className="flex items-center gap-2">
                            <MapPin aria-hidden="true" className="h-4 w-4 text-moss-700" />
                            {featuredActivity.location}
                          </li>
                        )}
                        {featuredActivity.partner && (
                          <li className="flex items-center gap-2">
                            <Handshake aria-hidden="true" className="h-4 w-4 text-moss-700" />
                            Partner: {featuredActivity.partner}
                          </li>
                        )}
                      </ul>
                      {featuredActivity.cta_link && (
                        <a
                          href={featuredActivity.cta_link}
                          {...linkProps(featuredActivity.cta_link)}
                          onClick={() =>
                            trackEvent("featured_cta_click", {
                              activityId: featuredActivity.id,
                              category: featuredActivity.category,
                              filterYear: selectedYear,
                              filterMonth: selectedMonth,
                              metadata: { target: featuredActivity.cta_link, title: featuredActivity.title },
                            })
                          }
                          className="mt-6 inline-flex h-11 w-fit items-center gap-2 rounded-full bg-moss-950 px-5 font-medium text-white hover:bg-moss-900"
                        >
                          Learn More
                          <span className="sr-only">about {featuredActivity.title}</span>
                          <ArrowRight aria-hidden="true" className="h-4 w-4" />
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              )}

              {regularActivities.length === 0 ? (
                !featuredActivity && <EmptyState title="No published extension activities available yet." />
              ) : (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {regularActivities.map((activity) => (
                    <article
                      key={activity.id}
                      className="group flex flex-col overflow-hidden rounded-[1.75rem] glass transition-transform duration-300 hover:-translate-y-0.5"
                    >
                      <div className="relative aspect-[16/10] overflow-hidden bg-moss-900">
                        {activity.image_url ? (
                          <img
                            src={activity.image_url}
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <span aria-hidden="true" className="text-6xl font-semibold tracking-tight text-white/25">
                              {activity.title.charAt(0).toUpperCase()}
                            </span>
                          </div>
                        )}
                        {activity.category && (
                          <span className="absolute left-4 top-4 rounded-full border border-white/40 bg-white/25 backdrop-blur-md px-3 py-1 text-xs font-medium text-white">
                            {activity.category}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col p-6">
                        <h2 className="text-xl font-semibold tracking-tight text-moss-950">{activity.title}</h2>
                        <p className="mt-3 line-clamp-3 text-moss-700">{activity.summary}</p>

                        <ul className="mt-4 flex-1 space-y-1.5 text-sm text-moss-700">
                          <li className="flex items-center gap-2">
                            <Calendar aria-hidden="true" className="h-4 w-4 text-moss-700" />
                            {formatDate(activity.activity_date)}
                          </li>
                          {activity.location && (
                            <li className="flex items-center gap-2">
                              <MapPin aria-hidden="true" className="h-4 w-4 text-moss-700" />
                              {activity.location}
                            </li>
                          )}
                          {activity.partner && (
                            <li className="flex items-center gap-2">
                              <Handshake aria-hidden="true" className="h-4 w-4 text-moss-700" />
                              Partner: {activity.partner}
                            </li>
                          )}
                        </ul>

                        {activity.tags && activity.tags.length > 0 && (
                          <ul className="mt-4 flex flex-wrap gap-2">
                            {activity.tags.slice(0, 3).map((tag) => (
                              <li key={tag} className="rounded-full bg-sage-100 px-2.5 py-1 text-xs text-moss-900">#{tag}</li>
                            ))}
                          </ul>
                        )}

                        {activity.cta_link && (
                          <a
                            href={activity.cta_link}
                            {...linkProps(activity.cta_link)}
                            onClick={() =>
                              trackEvent("cta_click", {
                                activityId: activity.id,
                                category: activity.category,
                                filterYear: selectedYear,
                                filterMonth: selectedMonth,
                                metadata: { target: activity.cta_link, title: activity.title },
                              })
                            }
                            className="mt-5 inline-flex items-center gap-1.5 font-semibold text-moss-700 hover:text-moss-950"
                          >
                            Learn More
                            <span className="sr-only">about {activity.title}</span>
                            <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                          </a>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <Footer />
    </main>
  );
}
