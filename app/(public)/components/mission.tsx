"use client";

import { Check, Eye, FlaskConical, Network, Target } from "lucide-react";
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

  return (
    <section id="mission" className="bg-white py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-5 lg:px-8">
        <SectionHeading title={missionContent.section_title} />

        <div className="grid gap-6 md:grid-cols-2">
          <article className="rounded-2xl border border-line bg-brand-50 p-8">
            <div className="mb-5 flex items-center gap-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-700 text-white">
                <Target aria-hidden="true" className="h-6 w-6" />
              </span>
              <h3 className="font-serif text-2xl font-semibold text-brand-900">Our Mission</h3>
            </div>
            <p className="leading-relaxed text-ink">{missionContent.mission_statement}</p>
          </article>

          <article className="rounded-2xl bg-brand-900 p-8 text-white">
            <div className="mb-5 flex items-center gap-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-gold-400 text-brand-950">
                <Eye aria-hidden="true" className="h-6 w-6" />
              </span>
              <h3 className="font-serif text-2xl font-semibold">Our Goal</h3>
            </div>
            <p className="leading-relaxed text-white/85">{missionContent.vision_statement}</p>
          </article>

          <article className="rounded-2xl border border-line bg-white p-8">
            <div className="mb-5 flex items-center gap-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-800">
                <Network aria-hidden="true" className="h-6 w-6" />
              </span>
              <h3 className="font-serif text-2xl font-semibold text-brand-900">CRRDC Divisions</h3>
            </div>
            <ul className="space-y-3 text-ink">
              {missionContent.divisions?.map((division, index) => (
                <li key={index} className="flex gap-3">
                  <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-brand-700" />
                  <span>{division}</span>
                </li>
              ))}
            </ul>
          </article>

          <article className="rounded-2xl border border-line bg-white p-8">
            <div className="mb-5 flex items-center gap-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-800">
                <FlaskConical aria-hidden="true" className="h-6 w-6" />
              </span>
              <h3 className="font-serif text-2xl font-semibold text-brand-900">R&D Facilities</h3>
            </div>
            <ul className="divide-y divide-line text-ink">
              {missionContent.rd_facilities?.map((facility, index) => (
                <li key={index} className="py-2.5 first:pt-0 last:pb-0">{facility}</li>
              ))}
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}
