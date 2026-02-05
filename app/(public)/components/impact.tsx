"use client";

import React from "react";

interface ImpactContent {
  section_title?: string;
  section_description?: string;
  impact_cards?: Array<{
    icon: string;
    title: string;
    description: string;
    highlight: string;
    stat: string;
  }>;
  stats_section?: {
    title: string;
    description: string;
    button_text: string;
    button_link: string;
    stats: Array<{
      value: string;
      label: string;
    }>;
  };
}

interface ImpactProps {
  content?: ImpactContent | null;
}

export default function Impact({ content }: ImpactProps) {
  const defaultContent = {
    section_title: "Our Impact",
    section_description: "Transforming lives and landscapes through sustainable action",
    impact_cards: [
      {
        icon: "flask",
        title: "Research",
        description: "Conducting rigorous scientific research to understand environmental challenges and develop innovative solutions.",
        highlight: "50+",
        stat: "Research Projects",
      },
      {
        icon: "lightbulb",
        title: "Innovation",
        description: "Creating cutting-edge technologies and methodologies to advance sustainability and environmental protection.",
        highlight: "25+",
        stat: "Innovations Developed",
      },
      {
        icon: "handshake",
        title: "Extension",
        description: "Extending our impact through community partnerships and knowledge sharing to scale sustainable practices.",
        highlight: "120+",
        stat: "Partner Communities",
      },
    ],
    stats_section: {
      title: "Our Progress in Numbers",
      description: "We measure our success not just by projects completed, but by lives transformed and ecosystems restored.",
      button_text: "Read Our Annual Report",
      button_link: "#",
      stats: [
        { value: "85%", label: "Project Success Rate" },
        { value: "120+", label: "Partner Communities" },
        { value: "1.2M", label: "Lives Impacted" },
        { value: "15", label: "Countries" },
      ],
    },
  };

  
  const impactContent = content || defaultContent;
  return (
    <section
      id="impact"
      className="py-20 bg-[#f5f6f5] relative overflow-hidden"
    >
      <div className="container mx-auto px-6 relative">
        {/* Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-extrabold mb-4 text-[#1e6508]">
            {impactContent.section_title}
          </h2>
          <p className="text-lg md:text-xl text-gray-700 max-w-2xl mx-auto">
            {impactContent.section_description}
          </p>
          <div className="w-24 h-1 bg-[#fbd502] mx-auto mt-4 rounded-full"></div>
        </div>

        {/* Impact Cards */}
        <div className="grid md:grid-cols-3 gap-10">
          {impactContent.impact_cards?.map((card, index) => (
            <div
              key={index}
              className="bg-white p-8 rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 text-center"
            >
              <div className="w-16 h-16 mx-auto mb-5 flex items-center justify-center rounded-full bg-gradient-to-br from-[#fbd502] to-[#ffe666] text-[#1e6508] shadow-md">
                <i className={`fas fa-${card.icon} text-2xl`}></i>
              </div>
              <h3 className="text-xl font-bold mb-3 text-[#1e6508]">
                {card.title}
              </h3>
              <p className="text-gray-700 mb-5 leading-relaxed">
                {card.description}
              </p>
              <div className="text-[#1e6508] font-semibold">
                <span className="text-[#fbd502] font-bold">{card.highlight}</span>{" "}
                {card.stat}
              </div>
            </div>
          ))}
        </div>

        {/* Stats Section */}
        <div className="mt-20 bg-gradient-to-br from-[#1e6508] to-[#2a8f0c] text-white rounded-2xl p-10 shadow-lg">
          <div className="flex flex-col md:flex-row items-center">
            {/* Left Content */}
            <div className="md:w-1/2 mb-10 md:mb-0 md:pr-8 text-center md:text-left">
              <h3 className="text-3xl font-bold mb-4">{impactContent.stats_section?.title}</h3>
              <p className="mb-6 text-gray-100 leading-relaxed">
                {impactContent.stats_section?.description}
              </p>
              <a
                href={impactContent.stats_section?.button_link}
                className="inline-block bg-[#fbd502] hover:bg-[#e6c300] text-[#1e6508] font-bold py-3 px-8 rounded-full transition duration-300"
              >
                {impactContent.stats_section?.button_text}
              </a>
            </div>

            {/* Right Stats */}
            <div className="md:w-1/2 grid grid-cols-2 gap-8 text-center">
              {impactContent.stats_section?.stats?.map((stat, index) => (
                <div key={index}>
                  <div className="text-5xl font-extrabold mb-2 text-[#fbd502]">
                    {stat.value}
                  </div>
                  <p className="text-gray-100">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
