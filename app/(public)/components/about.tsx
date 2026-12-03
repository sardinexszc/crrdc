"use client";

import { useEffect, useRef } from "react";
import SectionHeading from "./common/section-heading";

// Built-in animated logo: a 158 KB looping video (the original GIF was 5.8 MB).
// It stays on its still poster for people who prefer reduced motion.
function AnimatedLogo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      if (media.matches) video.pause();
      else void video.play().catch(() => undefined);
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);
  return (
    <video
      ref={videoRef}
      className="mx-auto aspect-square h-auto w-full max-w-sm rounded-[2rem]"
      poster="/images/logo-poster.webp"
      muted
      loop
      playsInline
      preload="metadata"
      aria-label="CRRDC Logo"
    >
      <source src="/images/logo.mp4" type="video/mp4" />
    </video>
  );
}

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
    logo_image_url: "",
  };

  const aboutContent = content || defaultContent;

  const stats = [
    { label: aboutContent.stat1_label || "Years of Excellence", value: aboutContent.stat1_number || "45+" },
    { label: aboutContent.stat2_label || "Dedicated Staff", value: aboutContent.stat2_number || "45+" },
    { label: aboutContent.stat3_label || "Projects Completed", value: aboutContent.stat3_number || "150+" },
  ];

  return (
    <section id="about" className="bg-canvas py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-5 lg:px-8">
        <div className="grid items-start gap-12 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
          <div>
            <SectionHeading eyebrow="About" title={aboutContent.section_title || "Who We Are"} align="left" />
            <div className="max-w-prose space-y-5 text-base leading-relaxed text-moss-700 md:text-lg">
              {aboutContent.first_paragraph && <p>{aboutContent.first_paragraph}</p>}
              {aboutContent.second_paragraph && <p>{aboutContent.second_paragraph}</p>}
            </div>
          </div>

          <div className="relative lg:sticky lg:top-28">
            <div aria-hidden="true" className="absolute -inset-4 -z-0 rounded-[3rem] bg-gradient-to-br from-sage-200 via-sage-100 to-transparent blur-2xl" />
            <div className="glass relative overflow-hidden rounded-[2.5rem] p-4 sm:p-6">
              {/* A logo set in Web Content wins; otherwise show the built-in animation. */}
              <div className="rounded-[2rem] bg-white p-4 sm:p-6">
                {aboutContent.logo_image_url?.trim() ? (
                  <img
                    src={aboutContent.logo_image_url.trim()}
                    alt="CRRDC Logo"
                    loading="lazy"
                    className="mx-auto h-auto w-full max-w-sm"
                  />
                ) : (
                  <AnimatedLogo />
                )}
              </div>
            </div>
          </div>
        </div>

        <dl className="mt-16 grid gap-px overflow-hidden rounded-[2rem] border border-moss-950/10 bg-moss-950/10 sm:grid-cols-3 md:mt-24">
          {stats.map((stat, i) => (
            <div key={i} className="flex flex-col gap-2 bg-canvas p-7 sm:p-8">
              <dt className="flex items-center justify-between text-sm text-moss-700">
                {stat.label}
                <span aria-hidden="true" className="font-mono text-xs tabular-nums text-moss-700">{String(i + 1).padStart(2, "0")}</span>
              </dt>
              <dd className="order-first text-5xl font-semibold tracking-tight text-moss-950 md:text-6xl">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
