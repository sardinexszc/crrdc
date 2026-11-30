"use client";

interface HeroContent {
  main_heading?: string;
  subtitle?: string;
  primary_button_text?: string;
  primary_button_link?: string;
  secondary_button_text?: string;
  secondary_button_link?: string;
}

interface HeroProps {
  content?: HeroContent | null;
}

export default function Hero({ content }: HeroProps) {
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

  const words = (heroContent.main_heading || "").split(" ");
  const leading = words.slice(0, -1).join(" ");
  const lastWord = words.slice(-1)[0];

  return (
    <section id="home" className="relative isolate overflow-hidden bg-brand-900 text-white">
      {/* Subtle field-row texture and light, no gradients behind text */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 opacity-[0.07] [background-image:repeating-linear-gradient(115deg,#fff_0_1px,transparent_1px_28px)]" />
      <div aria-hidden="true" className="absolute -right-40 -top-40 -z-10 h-[32rem] w-[32rem] rounded-full bg-brand-600/30 blur-3xl" />

      <div className="mx-auto max-w-6xl px-5 py-24 md:py-32 lg:px-8 lg:py-40">
        <div className="max-w-3xl">
          <span aria-hidden="true" className="mb-6 block h-1 w-14 rounded-full bg-gold-400" />
          <h1 className="font-serif text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
            {leading} <span className="text-gold-400">{lastWord}</span>
          </h1>

          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/85 sm:text-xl">
            {heroContent.subtitle}
          </p>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <a
              href={heroContent.primary_button_link || "#mission"}
              className="inline-flex h-12 items-center justify-center rounded-lg bg-gold-400 px-7 font-semibold text-brand-950 transition-colors hover:bg-gold-300"
            >
              {heroContent.primary_button_text || "Our Mission"}
            </a>
            <a
              href={heroContent.secondary_button_link || "#contact"}
              className="inline-flex h-12 items-center justify-center rounded-lg border border-white/40 px-7 font-semibold text-white transition-colors hover:bg-white/10"
            >
              {heroContent.secondary_button_text || "Get Involved"}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
