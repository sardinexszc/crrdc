"use client";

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
  return (
    <section className="bg-paper py-20 md:py-24">
      <div className="mx-auto max-w-6xl px-5 lg:px-8">
        <div className="relative isolate overflow-hidden rounded-3xl bg-brand-800 px-6 py-14 text-center text-white sm:px-12 md:py-20">
          <div aria-hidden="true" className="absolute inset-0 -z-10 opacity-[0.07] [background-image:repeating-linear-gradient(115deg,#fff_0_1px,transparent_1px_28px)]" />
          <h2 className="mx-auto max-w-3xl font-serif text-3xl font-semibold leading-tight md:text-5xl">
            {ctaContent.main_heading}
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-white/85">
            {ctaContent.description}
          </p>

          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            {ctaContent.button1_text && (
              <a
                href={ctaContent.button1_link || "/#contact"}
                className="inline-flex h-12 items-center justify-center rounded-lg bg-gold-400 px-7 font-semibold text-brand-950 transition-colors hover:bg-gold-300"
              >
                {ctaContent.button1_text}
              </a>
            )}
            {ctaContent.button2_text && (
              <a
                href={ctaContent.button2_link || "/#activities"}
                className="inline-flex h-12 items-center justify-center rounded-lg border border-white/40 px-7 font-semibold text-white transition-colors hover:bg-white/10"
              >
                {ctaContent.button2_text}
              </a>
            )}
            {ctaContent.button3_text && (
              <a
                href={ctaContent.button3_link || "/services"}
                className="inline-flex h-12 items-center justify-center rounded-lg border border-white/40 px-7 font-semibold text-white transition-colors hover:bg-white/10"
              >
                {ctaContent.button3_text}
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
