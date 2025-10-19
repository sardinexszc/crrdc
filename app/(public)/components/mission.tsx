"use client";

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
    <section id="mission" className="py-20 bg-white relative">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-extrabold text-[#1e6508] mb-4">
            {missionContent.section_title}
          </h2>
          <div className="w-24 h-1 bg-[#fbd502] mx-auto rounded-full"></div>
        </div>

        <div className="grid md:grid-cols-2 gap-10">
          <div className="bg-gradient-to-br from-[#fff9d9] to-[#fbd502]/70 p-8 rounded-2xl shadow-md hover:shadow-xl transition-all duration-300">
            <div className="flex items-center mb-6">
              <div className="w-14 h-14 flex items-center justify-center bg-[#1e6508] text-white rounded-full shadow-md">
                <i className="fas fa-bullseye text-2xl"></i>
              </div>
              <h3 className="ml-4 text-2xl font-bold text-[#1e6508]">
                Our Mission
              </h3>
            </div>
            <p className="text-gray-800 leading-relaxed">
              {missionContent.mission_statement}
            </p>
          </div>

          <div className="bg-gradient-to-br from-[#1e6508] to-[#2a8f0c] text-white p-8 rounded-2xl shadow-md hover:shadow-xl transition-all duration-300">
            <div className="flex items-center mb-6">
              <div className="w-14 h-14 flex items-center justify-center bg-[#fbd502] text-[#1e6508] rounded-full shadow-md">
                <i className="fas fa-eye text-2xl"></i>
              </div>
              <h3 className="ml-4 text-2xl font-bold">Our Goal</h3>
            </div>
            <p className="leading-relaxed text-gray-100">
              {missionContent.vision_statement}
            </p>
          </div>

          <div className="bg-white border border-gray-200 p-8 rounded-2xl shadow-md hover:shadow-lg transition-all duration-300">
            <div className="flex items-center mb-6">
              <div className="w-14 h-14 flex items-center justify-center bg-gradient-to-br from-[#1e6508] to-[#2a8f0c] text-white rounded-full shadow-md">
                <i className="fas fa-hand-holding-heart text-2xl"></i>
              </div>
              <h3 className="ml-4 text-2xl font-bold text-[#1e6508]">
                CRRDC Divisions
              </h3>
            </div>
            <ul className="space-y-3 text-gray-800">
              {missionContent.divisions && missionContent.divisions.map((division, index) => (
                <li key={index}>
                  <i className="fas fa-check text-[#1e6508] mr-2"></i>{division}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white border border-gray-200 p-8 rounded-2xl shadow-md hover:shadow-lg transition-all duration-300">
            <div className="flex items-center mb-6">
              <div className="w-14 h-14 flex items-center justify-center bg-gradient-to-br from-[#1e6508] to-[#2a8f0c] text-white rounded-full shadow-md">
                <i className="fas fa-flask text-2xl"></i>
              </div>
              <h3 className="ml-4 text-2xl font-bold text-[#1e6508]">
                R&D Facilities
              </h3>
            </div>
            <ul className="space-y-3 text-gray-800">
              {missionContent.rd_facilities && missionContent.rd_facilities.map((facility, index) => (
                <li key={index}>{facility}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
