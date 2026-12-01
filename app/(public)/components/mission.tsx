"use client";

import { Eye, FlaskConical, Network, Target } from "lucide-react";
import SectionHeading from "./common/section-heading";

interface MissionContent {
  section_title?: string;
  mission_statement?: string;
  vision_statement?: string;
  divisions?: string[];
  rd_facilities?: string[];
}

interface MissionProps {
  content?: MissionContent | null;
}

export default function Mission({ content }: MissionProps) {
  const defaultContent = {
    section_title: "Program Components",
    mission_statement: "To develop packages of appropriate technologies, processes, and systems adaptive to sustainable agro-industrial production.",
    vision_statement: "To serve as a continuing source of appropriate technologies, knowledge, information systems, management schemes, and services highlighting the University's uniqueness in agriculture, fisheries, and environment that meet the needs of agro-industrializing communities.",
    divisions: ["Crop Management Division", "Farm Resources and Post-harvest Division", "Information and Communication Division", "Plant Breeding and Genetic Resources Division"],
    rd_facilities: ["Agro-biological Research Laboratory", "Biomass Bioenergy and Environmental Science Research Laboratory", "Crop Pest and Disease Diagnostic Laboratory", "Engineering Makerspace (e-Makerspace)", "Food Product and Development Laboratory", "Molecular Biology and Biotechnology Laboratory", "Multimedia Editing and Management Operations (MEMO) Studio", "Plant Breeding and Nursery Laboratory", "Seed Technology and Post-Harvest Laboratory", "Soil and Plant Analytical Laboratory"]
  };

  const missionContent = content || defaultContent;

  const cardTitle = "text-2xl font-semibold tracking-tight";

  return (
    <section id="mission" className="relative isolate overflow-hidden bg-canvas py-24 md:py-32">
      <div aria-hidden="true" className="absolute left-1/2 top-1/3 -z-10 h-[36rem] w-[60rem] -translate-x-1/2 rounded-full bg-sage-200/70 blur-3xl" />
      <div aria-hidden="true" className="absolute -right-20 bottom-0 -z-10 h-80 w-80 rounded-full bg-gold-400/15 blur-3xl" />

      <div className="mx-auto max-w-6xl px-5 lg:px-8">
        <SectionHeading eyebrow="Mission" title={missionContent.section_title} />

        <div className="grid gap-4 md:grid-cols-12">
          <article className="glass flex flex-col rounded-[2rem] p-8 md:col-span-7 md:p-10">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-moss-950 text-gold-400">
              <Target aria-hidden="true" className="h-5 w-5" />
            </span>
            <h3 className={`mt-8 ${cardTitle} text-moss-950`}>
              Our <span className="font-serif font-normal italic">Mission</span>
            </h3>
            <p className="mt-4 text-lg leading-relaxed text-moss-700">{missionContent.mission_statement}</p>
          </article>

          <article className="relative isolate flex flex-col overflow-hidden rounded-[2rem] bg-moss-950 p-8 text-white md:col-span-5 md:p-10">
            <div aria-hidden="true" className="absolute -right-16 -top-16 -z-10 h-56 w-56 rounded-full bg-moss-500/40 blur-3xl" />
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-gold-400 backdrop-blur">
              <Eye aria-hidden="true" className="h-5 w-5" />
            </span>
            <h3 className={`mt-8 ${cardTitle}`}>
              Our <span className="font-serif font-normal italic">Goal</span>
            </h3>
            <p className="mt-4 leading-relaxed text-white/70">{missionContent.vision_statement}</p>
          </article>

          <article className="glass rounded-[2rem] p-8 md:col-span-5 md:p-10">
            <div className="flex items-center justify-between">
              <h3 className={`${cardTitle} text-moss-950`}>CRRDC Divisions</h3>
              <Network aria-hidden="true" className="h-5 w-5 text-moss-500" />
            </div>
            <ol className="mt-6 divide-y divide-moss-950/10">
              {missionContent.divisions?.map((division, index) => (
                <li key={index} className="flex items-baseline gap-4 py-3.5 text-moss-950">
                  <span className="w-6 shrink-0 text-xs tabular-nums text-moss-500">{String(index + 1).padStart(2, "0")}</span>
                  <span>{division}</span>
                </li>
              ))}
            </ol>
          </article>

          <article className="glass rounded-[2rem] p-8 md:col-span-7 md:p-10">
            <div className="flex items-center justify-between">
              <h3 className={`${cardTitle} text-moss-950`}>R&amp;D Facilities</h3>
              <FlaskConical aria-hidden="true" className="h-5 w-5 text-moss-500" />
            </div>
            <ul className="mt-6 flex flex-wrap gap-2">
              {missionContent.rd_facilities?.map((facility, index) => (
                <li key={index} className="rounded-full border border-moss-950/10 bg-white/70 px-4 py-2 text-sm text-moss-900">
                  {facility}
                </li>
              ))}
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}
