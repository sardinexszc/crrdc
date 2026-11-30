"use client";

import SectionHeading from "./common/section-heading";

interface AboutContent {
  section_title?: string;
  first_paragraph?: string;
  second_paragraph?: string;
  stat1_number?: string;
  stat1_label?: string;
  stat2_number?: string;
  stat2_label?: string;
  stat3_number?: string;
  stat3_label?: string;
  logo_image_url?: string;
}

interface AboutProps {
  content?: AboutContent | null;
}

export default function About({ content }: AboutProps) {

  const defaultContent: AboutContent = {
    section_title: "Who We Are",
    first_paragraph:
      "Established in 1976, the Crops and Resources Research and Development Center (CRRDC) began as a small research program dedicated to supporting agricultural innovation. Over the decades, it has transformed into a multidisciplinary center championing sustainable farming, technology integration, and community empowerment.",
    second_paragraph:
      "From the early Research and Development Center (R&DC) in 1978 to its evolution into the Research, Extension, and Training (RET) office in 1987, CRRDC has remained at the forefront of agricultural research, extension, and capacity-building. Its renaming in 2023 solidified its vision of becoming a hub for scientific excellence and environmental resilience.",
    stat1_number: "45+",
    stat1_label: "Years of Excellence",
    stat2_number: "45+",
    stat2_label: "Dedicated Staff",
    stat3_number: "150+",
    stat3_label: "Projects Completed",
    logo_image_url: "/images/logo.gif",
  };

  const aboutContent = content || defaultContent;

  const stats = [
    { label: aboutContent.stat1_label || "Years of Excellence", value: aboutContent.stat1_number || "45+" },
    { label: aboutContent.stat2_label || "Dedicated Staff", value: aboutContent.stat2_number || "45+" },
    { label: aboutContent.stat3_label || "Projects Completed", value: aboutContent.stat3_number || "150+" },
  ];

  return (
    <section id="about" className="bg-paper py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-5 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <div>
            <SectionHeading title={aboutContent.section_title || "Who We Are"} align="left" />

            <div className="max-w-prose space-y-5 text-base leading-relaxed text-ink-muted md:text-lg">
              {aboutContent.first_paragraph && <p>{aboutContent.first_paragraph}</p>}
              {aboutContent.second_paragraph && <p>{aboutContent.second_paragraph}</p>}
            </div>

            <dl className="mt-10 grid grid-cols-3 divide-x divide-line rounded-xl border border-line bg-white">
              {stats.map((stat, i) => (
                <div key={i} className="flex flex-col gap-1 px-3 py-5 text-center sm:px-5">
                  <dt className="text-xs font-medium uppercase tracking-wide text-ink-muted sm:text-sm sm:normal-case sm:tracking-normal">
                    {stat.label}
                  </dt>
                  <dd className="order-first font-serif text-2xl font-semibold text-brand-800 sm:text-4xl">{stat.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="flex justify-center">
            <div className="relative w-full max-w-md">
              <div aria-hidden="true" className="absolute inset-6 -z-0 rounded-full bg-brand-100" />
              <img
                src={aboutContent.logo_image_url || "/images/logo.gif"}
                alt="CRRDC Logo"
                className="relative h-auto w-full"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
