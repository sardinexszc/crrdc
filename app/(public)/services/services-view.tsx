"use client";

import { useState } from "react";
import { supabase } from "@/utils/supabase/client";
import Header from "../components/common/header";
import Footer from "../components/common/footer";
import { ExternalLink, ArrowRight } from "lucide-react";
import PageHero from "../components/common/page-hero";
import FilterChips from "../components/common/filter-chips";
import { CardGridSkeleton, EmptyState, ErrorState } from "../components/common/states";

export interface Service {
  id: string;
  title: string;
  description: string;
  category: string;
  icon_url: string;
  image_url: string;
  form_link: string;
  display_order: number;
}

// Interactive part of the Services page. The server page passes the first
// list in, so the cards are in the initial HTML; this only fetches again when
// the visitor retries after an error.
export default function ServicesView({ initialServices, initialError }: { initialServices: Service[]; initialError: boolean }) {
  const [services, setServices] = useState<Service[]>(initialServices);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(initialError);
  const [selectedCategory, setSelectedCategory] = useState("all");

  const fetchServices = async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const { data, error } = await supabase
        .from("services")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true });

      if (error) throw error;
      setServices(data || []);
    } catch (error) {
      console.error("Error fetching services:", error);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  const categories = ["all", ...Array.from(new Set(services.map((s) => s.category)))];

  const filteredServices =
    selectedCategory === "all"
      ? services
      : services.filter((s) => s.category === selectedCategory);

  const formatCategory = (cat: string) => cat.charAt(0).toUpperCase() + cat.slice(1);

  return (
    <main className="flex min-h-screen flex-col bg-canvas">
      <Header />

      <PageHero
        title="Our Services"
        description="Explore the range of services offered by our research center. Click on any service to access the application form."
      />

      <section className="flex-1 py-12 md:py-16">
        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          {!loading && !loadError && categories.length > 2 && (
            <div className="mb-10">
              <FilterChips
                label="Filter services by category"
                value={selectedCategory}
                onChange={setSelectedCategory}
                options={categories.map((cat) => ({ value: cat, label: formatCategory(cat) }))}
              />
            </div>
          )}

          {loading ? (
            <CardGridSkeleton />
          ) : loadError ? (
            <ErrorState onRetry={fetchServices} />
          ) : filteredServices.length === 0 ? (
            <EmptyState title="No services available at the moment." />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredServices.map((service) => (
                <a
                  key={service.id}
                  href={service.form_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col overflow-hidden rounded-[1.75rem] glass transition-transform duration-300 hover:-translate-y-0.5"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-moss-900">
                    {service.image_url ? (
                      <img
                        src={service.image_url}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <span aria-hidden="true" className="text-6xl font-semibold tracking-tight text-white/25">
                          {service.title.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}
                    {service.category && (
                      <span className="absolute left-4 top-4 rounded-full border border-white/40 bg-white/25 backdrop-blur-md px-3 py-1 text-xs font-medium text-white">
                        {service.category}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-6">
                    <h2 className="text-xl font-semibold tracking-tight text-moss-950">{service.title}</h2>
                    <p className="mt-3 line-clamp-3 flex-1 text-moss-700">{service.description}</p>
                    <span className="mt-5 flex items-center justify-between font-semibold text-moss-700">
                      <span className="inline-flex items-center gap-1.5 group-hover:text-moss-950">
                        Apply Now
                        <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </span>
                      <ExternalLink aria-hidden="true" className="h-4 w-4 text-moss-700" />
                      <span className="sr-only">(opens in a new tab)</span>
                    </span>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </main>
  );
}
