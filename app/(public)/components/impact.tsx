"use client";

import { ArrowUpRight } from "lucide-react";
import SectionHeading, { AccentTitle } from "./common/section-heading";

interface ImpactContent {
  section_title?: string;
  section_description?: string;
  impact_cards?: Array<{
    icon: string;
    title: string;
    description: string;
    highlight: string;
    stat: string;
  }>;
  stats_section?: {
    title: string;
    description: string;
    button_text: string;
    button_link: string;
    stats: Array<{
      value: string;
      label: string;
    }>;
  };
}

interface ImpactProps {
  content?: ImpactContent | null;
}

export default function Impact({ content }: ImpactProps) {
  const defaultContent = {
    section_title: "Our Impact",
    section_description: "Transforming lives and landscapes through sustainable action",
    impact_cards: [
      {
        icon: "tree",
        title: "Reforestation",
        description: "Restored 250,000 acres of degraded land through our community-led reforestation programs.",
        highlight: "650,000+",
        stat: "Trees Planted",
      },
      {
        icon: "lightbulb",
        title: "Clean Energy",
        description: "Installed solar panels in 120 remote communities, providing clean energy to 15,000 households.",
        highlight: "85%",
        stat: "Reduction in Kerosene Use",
      },
      {
        icon: "users",
        title: "Community Training",
        description: "Trained 3,500 farmers in sustainable agriculture techniques, increasing yields by 40% on average.",
        highlight: "92%",
        stat: "Adoption Rate",
      },
    ],
    stats_section: {
      title: "Our Progress in Numbers",
      description: "We measure our success not just by projects completed, but by lives transformed and ecosystems restored.",
      button_text: "Read Our Annual Report",
      button_link: "/services",
      stats: [
        { value: "85%", label: "Project Success Rate" },
        { value: "120+", label: "Partner Communities" },
        { value: "1.2M", label: "Lives Impacted" },
        { value: "15", label: "Countries" },
      ],
    },
  };

  const impactContent = content || defaultContent;
  return (
    <section id="impact" className="bg-canvas px-3 py-6 sm:px-5">
      <div className="relative isolate overflow-hidden rounded-[2rem] bg-moss-950 py-20 text-white sm:rounded-[2.5rem] md:py-28">
        <div aria-hidden="true" className="absolute -left-40 top-0 -z-10 h-[30rem] w-[30rem] rounded-full bg-moss-500/30 blur-3xl" />
        <div aria-hidden="true" className="absolute -right-32 bottom-0 -z-10 h-96 w-96 rounded-full bg-gold-400/10 blur-3xl" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 opacity-40 [background-image:linear-gradient(to_right,rgb(255_255_255/0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.04)_1px,transparent_1px)] [background-size:64px_64px]" />

        <div className="mx-auto max-w-6xl px-5 lg:px-8">
          <SectionHeading eyebrow="Impact" title={impactContent.section_title} description={impactContent.section_description} tone="dark" />

          <div className="grid gap-4 md:grid-cols-3">
            {impactContent.impact_cards?.map((card, index) => (
              <article
                key={index}
                className="group flex flex-col rounded-[1.75rem] border border-white/10 bg-white/[0.06] p-7 backdrop-blur-xl transition-colors hover:bg-white/[0.09]"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-gold-400">
                    <i aria-hidden="true" className={`fas fa-${card.icon}`}></i>
                  </span>
                  <span className="font-mono text-xs tabular-nums text-white/60">{String(index + 1).padStart(2, "0")}</span>
                </div>
                <p className="mt-10 font-display text-5xl font-semibold tracking-tight">{card.highlight}</p>
                <p className="mt-1 text-sm text-white/55">{card.stat}</p>
                <h3 className="mt-8 border-t border-white/10 pt-6 text-xl font-semibold tracking-tight">{card.title}</h3>
                <p className="mt-2 flex-1 leading-relaxed text-white/65">{card.description}</p>
              </article>
            ))}
          </div>

          {impactContent.stats_section && (
            <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1.2fr]">
              <div className="flex flex-col justify-between rounded-[1.75rem] bg-canvas p-8 text-moss-950 md:p-10">
                <div>
                  <h3 className="text-3xl font-semibold leading-tight tracking-tight">
                    <AccentTitle text={impactContent.stats_section.title} />
                  </h3>
                  <p className="mt-4 max-w-md leading-relaxed text-moss-700">{impactContent.stats_section.description}</p>
                </div>
                {impactContent.stats_section.button_text && (
                  <a
                    href={impactContent.stats_section.button_link}
                    className="group mt-10 inline-flex h-12 items-center gap-3 self-start rounded-full bg-moss-950 pl-6 pr-1.5 font-medium text-white transition-colors hover:bg-moss-900"
                  >
                    {impactContent.stats_section.button_text}
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-400 text-moss-950 transition-transform group-hover:rotate-45">
                      <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                    </span>
                  </a>
                )}
              </div>

              <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[1.75rem] border border-white/10 bg-white/10">
                {impactContent.stats_section.stats?.map((stat, index) => (
                  <div key={index} className="flex flex-col gap-1 bg-moss-950/80 p-6 backdrop-blur md:p-8">
                    <dt className="text-sm text-white/55">{stat.label}</dt>
                    <dd className="order-first text-4xl font-semibold tracking-tight md:text-5xl">{stat.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
