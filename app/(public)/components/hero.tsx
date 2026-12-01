"use client";

import { ArrowDown, ArrowUpRight } from "lucide-react";
import { AccentTitle } from "./common/section-heading";

interface HeroContent {
  main_heading?: string;
  subtitle?: string;
  primary_button_text?: string;
  primary_button_link?: string;
  secondary_button_text?: string;
  secondary_button_link?: string;
}

type HeroStat = { value: string; label: string };

interface HeroProps {
  content?: HeroContent | null;
  stats?: HeroStat[];
}

export default function Hero({ content, stats = [] }: HeroProps) {
  // Default content fallback
  const defaultContent = {
    main_heading: "Building a Sustainable Future Together",
    subtitle: "Dedicated to environmental conservation, community empowerment, and lasting positive change.",
    primary_button_text: "Our Mission",
    primary_button_link: "#mission",
    secondary_button_text: "Get Involved",
    secondary_button_link: "#contact",
  };

  const heroContent = content || defaultContent;
  const [first, second] = stats;

  return (
    <section id="home" className="studio-backdrop relative isolate -mt-[var(--header-height)] overflow-hidden pt-[var(--header-height)]">
      {/* Run the backdrop under the floating header and fade it into the page. */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-32 bg-gradient-to-b from-transparent to-canvas" />
      <div aria-hidden="true" className="studio-grid absolute inset-0 -z-10" />

      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-10 md:pb-28 md:pt-16 lg:grid-cols-[1.25fr_1fr] lg:gap-10 lg:px-8 lg:pt-20">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-moss-950/10 bg-white/60 py-1 pl-1 pr-3 text-xs font-medium text-moss-700 backdrop-blur">
            <span className="rounded-full bg-moss-950 px-2 py-0.5 font-mono text-[0.625rem] tracking-wider text-white">CLSU</span>
            Crops and Resources Research and Development Center
          </span>

          <h1 className="mt-7 text-5xl font-semibold leading-[0.98] tracking-tight text-moss-950 sm:text-6xl lg:text-7xl">
            <AccentTitle text={heroContent.main_heading} />
          </h1>

          <p className="mt-7 max-w-xl text-lg leading-relaxed text-moss-700 sm:text-xl">{heroContent.subtitle}</p>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
            <a
              href={heroContent.primary_button_link || "#mission"}
              className="group inline-flex h-14 items-center justify-between gap-4 rounded-full bg-moss-950 pl-7 pr-2 font-medium text-white transition-colors hover:bg-moss-900 sm:justify-start"
            >
              {heroContent.primary_button_text || "Our Mission"}
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-400 text-moss-950 transition-transform group-hover:rotate-45">
                <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
              </span>
            </a>
            <a
              href={heroContent.secondary_button_link || "#contact"}
              className="inline-flex h-14 items-center justify-center rounded-full border border-moss-950/15 bg-white/60 px-7 font-medium text-moss-950 backdrop-blur transition-colors hover:bg-white"
            >
              {heroContent.secondary_button_text || "Get Involved"}
            </a>
          </div>
        </div>

        {/* Floating glass composition */}
        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div aria-hidden="true" className="absolute inset-8 -z-10 rounded-full bg-moss-500/30 blur-3xl" />

          <div className="glass studio-float relative rounded-[2rem] p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-moss-950 shadow-[0_18px_30px_-16px_rgb(18_24_18/0.7)] sm:h-24 sm:w-24">
                <img src="/images/crrdc.png" alt="" width={72} height={72} className="h-14 w-14 sm:h-16 sm:w-16" />
              </span>
              <span className="rounded-full border border-moss-950/10 bg-white/70 px-3 py-1 font-mono text-[0.6875rem] uppercase tracking-wider text-moss-700">Science City of Muñoz</span>
            </div>
            <p className="mt-10 font-display text-2xl font-semibold leading-tight tracking-tight text-moss-950 sm:text-3xl">
              Crops and Resources <span className="text-moss-500">Research</span> and Development Center
            </p>
            <p className="mt-2 text-sm text-moss-700">Central Luzon State University</p>
          </div>

          {(first || second) && (
            <div className="relative -mt-6 grid grid-cols-2 gap-3 px-3 sm:px-6">
              {first && (
                <div className="rounded-3xl bg-moss-950 p-5 text-white shadow-[0_20px_40px_-20px_rgb(18_24_18/0.8)]">
                  <p className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">{first.value}</p>
                  <p className="mt-1 text-xs text-white/60 sm:text-sm">{first.label}</p>
                </div>
              )}
              {second && (
                <div className="glass rounded-3xl p-5 [animation-delay:1.2s] studio-float">
                  <p className="font-display text-3xl font-semibold tracking-tight text-moss-950 sm:text-4xl">{second.value}</p>
                  <p className="mt-1 text-xs text-moss-700 sm:text-sm">{second.label}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <a
        href="#about"
        aria-label="Scroll to About"
        className="absolute bottom-6 left-1/2 hidden h-11 w-11 -translate-x-1/2 items-center justify-center rounded-full border border-moss-950/10 bg-white/60 text-moss-950 backdrop-blur transition-colors hover:bg-white md:flex"
      >
        <ArrowDown aria-hidden="true" className="h-4 w-4" />
      </a>
    </section>
  );
}
