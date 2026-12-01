"use client";

import { ArrowUpRight } from "lucide-react";
import { AccentTitle } from "./common/section-heading";

interface CTAContent {
  main_heading?: string;
  description?: string;
  button1_text?: string;
  button1_link?: string;
  button2_text?: string;
  button2_link?: string;
  button3_text?: string;
  button3_link?: string;
  background_image_url?: string;
}

interface CTAProps {
  content?: CTAContent | null;
}

export default function CTA({ content }: CTAProps) {
  const defaultContent = {
    main_heading: "Join Our Movement",
    description: "Be part of the change — whether through volunteering, donating, or partnering, your involvement fuels a sustainable and thriving future.",
    button1_text: "Donate Now",
    button1_link: "/#contact",
    button2_text: "Volunteer",
    button2_link: "/#activities",
    button3_text: "Partner With Us",
    button3_link: "/services",
    background_image_url: "",
  };

  const ctaContent = content || defaultContent;
  const ghost =
    "inline-flex h-14 items-center justify-center rounded-full border border-moss-950/15 bg-white/60 px-7 font-medium text-moss-950 backdrop-blur transition-colors hover:bg-white";

  return (
    <section className="bg-canvas px-3 py-6 sm:px-5">
      <div className="studio-backdrop relative isolate overflow-hidden rounded-[2rem] px-6 py-20 sm:rounded-[2.5rem] md:py-28">
        <div aria-hidden="true" className="studio-grid absolute inset-0 -z-10" />
        <div aria-hidden="true" className="absolute left-1/2 top-1/2 -z-10 h-80 w-[40rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-moss-500/25 blur-3xl" />

        <div className="glass mx-auto max-w-4xl rounded-[2rem] px-6 py-14 text-center sm:px-12 md:py-16">
          <h2 className="mx-auto max-w-3xl text-4xl font-semibold leading-[1.02] tracking-tight text-moss-950 md:text-6xl">
            <AccentTitle text={ctaContent.main_heading} />
          </h2>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-moss-700">{ctaContent.description}</p>

          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
            {ctaContent.button1_text && (
              <a
                href={ctaContent.button1_link || "/#contact"}
                className="group inline-flex h-14 items-center justify-between gap-4 rounded-full bg-moss-950 pl-7 pr-2 font-medium text-white transition-colors hover:bg-moss-900 sm:justify-start"
              >
                {ctaContent.button1_text}
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-400 text-moss-950 transition-transform group-hover:rotate-45">
                  <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                </span>
              </a>
            )}
            {ctaContent.button2_text && (
              <a href={ctaContent.button2_link || "/#activities"} className={ghost}>
                {ctaContent.button2_text}
              </a>
            )}
            {ctaContent.button3_text && (
              <a href={ctaContent.button3_link || "/services"} className={ghost}>
                {ctaContent.button3_text}
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
