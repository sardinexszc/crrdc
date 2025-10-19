"use client";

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
  // Default content fallback
  const defaultContent = {
    section_title: "Who We Are",
    first_paragraph: "Established in 1976, the Crops and Resources Research and Development Center (CRRDC) began as a small research program dedicated to supporting agricultural innovation. Over the decades, it has transformed into a multidisciplinary center championing sustainable farming, technology integration, and community empowerment.",
    second_paragraph: "From the early Research and Development Center (R&DC) in 1978 to its evolution into the Research, Extension, and Training (RET) office in 1987, CRRDC has remained at the forefront of agricultural research, extension, and capacity-building. Its renaming in 2023 solidified its vision of becoming a hub for scientific excellence and environmental resilience.",
    years_excellence: "45+",
    dedicated_staff: "45+",
    projects_completed: "150+",
    stat1_number: "45+",
    stat1_label: "Years of Excellence",
    stat2_number: "45+",
    stat2_label: "Dedicated Staff",
    stat3_number: "150+",
    stat3_label: "Projects Completed",

    logo_url: "/images/logo.gif"
  };

  const aboutContent = content || defaultContent;

  const stats = [
    { label: aboutContent.stat1_label || "Years of Excellence", value: aboutContent.stat1_number || "45+" },
    { label: aboutContent.stat2_label || "Dedicated Staff", value: aboutContent.stat2_number || "45+" },
    { label: aboutContent.stat3_label || "Projects Completed", value: aboutContent.stat3_number || "150+" },
  ];

  return (
    <section id="about" className="py-24 bg-gradient-to-b from-[#f7f9f7] to-[#ebeceb]">
      <div className="container mx-auto px-6 md:px-12 lg:px-20">
        <div className="flex flex-col md:flex-row items-center gap-12 lg:gap-16">

          {/* Text Column */}
          <div className="md:w-1/2 space-y-8">
            <h2 className="text-4xl md:text-5xl font-extrabold text-[#1e6508] leading-tight">
              {aboutContent.section_title || "Who We Are"}
            </h2>
            <div className="w-24 h-1 bg-[#fbd502] rounded-full"></div>

            {aboutContent.first_paragraph && (
              <p className="text-base md:text-lg text-gray-700 leading-relaxed text-justify">
                {aboutContent.first_paragraph}
              </p>
            )}

            {aboutContent.second_paragraph && (
              <p className="text-base md:text-lg text-gray-700 leading-relaxed text-justify">
                {aboutContent.second_paragraph}
              </p>
            )}

            {/* Stats Section */}
            <div className="grid grid-cols-3 gap-4 sm:gap-6 pt-6">
              {stats.map((stat, i) => (
                <div
                  key={i}
                  className="bg-white rounded-xl p-5 text-center shadow-md hover:shadow-lg hover:-translate-y-1 transition-all duration-300"
                >
                  <h3 className="text-3xl md:text-4xl font-extrabold bg-gradient-to-r from-[#fbd502] to-[#1e6508] bg-clip-text text-transparent">
                    {stat.value}
                  </h3>
                  <p className="text-gray-600 text-sm mt-1">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Logo Column */}
          <div className="md:w-1/2 flex justify-center">
            <img
              src={aboutContent.logo_image_url || "/images/logo.gif"}
              alt="CRRDC Logo"
              className="w-95 h-auto"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
