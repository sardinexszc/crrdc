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

  return (
    <section
      id="home"
      className="hero-gradient text-white py-20 md:py-40 flex items-center relative overflow-hidden"
    >
      <div className="container mx-auto px-6 text-center">
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold mb-6 leading-tight drop-shadow-md">
          {heroContent.main_heading?.split(' ').slice(0, -1).join(' ')} <br />
          <span className="bg-gradient-to-r from-[#fbd502] to-[#fff27c] bg-clip-text text-transparent">
            {heroContent.main_heading?.split(' ').slice(-1)[0]}
          </span>
        </h1>

        <p className="text-lg sm:text-xl md:text-2xl text-gray-100 mb-10 max-w-2xl mx-auto leading-relaxed">
          {heroContent.subtitle}
        </p>

        <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
          <a
            href={heroContent.primary_button_link || "#mission"}
            className="bg-[#fbd502] hover:bg-[#e6c300] text-[#1e6508] font-semibold py-3 px-8 rounded-full shadow-lg transition-all duration-300 hover:scale-105"
          >
            {heroContent.primary_button_text || "Our Mission"}
          </a>
          <a
            href={heroContent.secondary_button_link || "#contact"}
            className="border-2 border-white text-white hover:bg-white/10 font-semibold py-3 px-8 rounded-full transition-all duration-300 hover:scale-105"
          >
            {heroContent.secondary_button_text || "Get Involved"}
          </a>
        </div>
      </div>

      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-[#fbd502]/20 rounded-full blur-3xl"></div>
        <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>
      </div>
    </section>
  );
}
