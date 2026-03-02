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
    <section className="py-24 hero-gradient text-white relative overflow-hidden">
      {/* Decorative lights */}
      <div className="absolute inset-0">
        <div className="absolute w-64 h-64 bg-[#fbd502]/20 rounded-full blur-3xl top-10 left-10 animate-pulse-slow"></div>
        <div className="absolute w-72 h-72 bg-white/10 rounded-full blur-3xl bottom-10 right-10 animate-pulse-slow"></div>
      </div>

      <div className="container mx-auto px-6 text-center relative z-10">
        <h2 className="text-4xl md:text-5xl font-extrabold mb-6 drop-shadow-lg">
          {ctaContent.main_heading}
        </h2>
        <p className="text-lg md:text-xl mb-10 max-w-2xl mx-auto text-white/90 leading-relaxed">
          {ctaContent.description}
        </p>

        <div className="flex flex-col sm:flex-row justify-center gap-5">
          {ctaContent.button1_text && (
            <a
              href={ctaContent.button1_link || "/#contact"}
              className="bg-gradient-to-r from-[#fbd502] to-[#ffec7a] text-[#1e6508] font-bold py-3.5 px-10 rounded-full shadow-md hover:shadow-xl hover:scale-105 transition-all duration-300"
            >
              {ctaContent.button1_text}
            </a>
          )}
          {ctaContent.button2_text && (
            <a
              href={ctaContent.button2_link || "/#activities"}
              className="border-2 border-white/80 text-white font-bold py-3.5 px-10 rounded-full hover:bg-white/10 hover:scale-105 transition-all duration-300"
            >
              {ctaContent.button2_text}
            </a>
          )}
          {ctaContent.button3_text && (
            <a
              href={ctaContent.button3_link || "/services"}
              className="border-2 border-white/80 text-white font-bold py-3.5 px-10 rounded-full hover:bg-white/10 hover:scale-105 transition-all duration-300"
            >
              {ctaContent.button3_text}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
