"use client";

interface ActivityCard {
  id?: number;
  category_tag: string;
  card_title: string;
  description: string;
  image_url: string;
  learn_more_link: string;
  display_order?: number;
}

interface ActivitiesContent {
  section_title?: string;
  section_description?: string;
  activities?: ActivityCard[];
}

interface ActivitiesProps {
  content?: ActivitiesContent | ActivityCard[] | null;
}

export default function Activities({ content }: ActivitiesProps) {
  const defaultContent = {
    section_title: "Our Core Activities",
    section_description: "Empowering communities and ecosystems through science, innovation, and sustainable action.",
    activities: [
      {
        id: 1,
        category_tag: "Reforestation",
        card_title: "Restoring Green Spaces",
        description: "Community-driven tree planting and ecosystem restoration programs fostering local sustainability.",
        image_url: "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=1000&q=80",
        learn_more_link: "#",
        display_order: 1,
      },
      {
        id: 2,
        category_tag: "Education",
        card_title: "Environmental Education",
        description: "Empowering individuals with knowledge and skills to protect and nurture our planet.",
        image_url: "https://i0.wp.com/www.ecomena.org/wp-content/uploads/2014/10/environmental-education.jpg",
        learn_more_link: "#",
        display_order: 2,
      },
      {
        id: 3,
        category_tag: "Agriculture",
        card_title: "Sustainable Farming",
        description: "Promoting organic, low-impact techniques that enhance productivity while protecting the environment.",
        image_url: "https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=1000&q=80",
        learn_more_link: "#",
        display_order: 3,
      },
      {
        id: 4,
        category_tag: "Energy",
        card_title: "Renewable Power",
        description: "Delivering solar and wind energy solutions to illuminate lives and sustain communities.",
        image_url: "https://d32m1btok6bzqh.cloudfront.net/wp-content/uploads/2023/02/Renewable.jpg",
        learn_more_link: "#",
        display_order: 4,
      },
      {
        id: 5,
        category_tag: "Water",
        card_title: "Water Conservation",
        description: "Advocating efficient water systems and rainwater harvesting to secure vital resources.",
        image_url: "https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&w=1000&q=80",
        learn_more_link: "#",
        display_order: 5,
      },
      {
        id: 6,
        category_tag: "Policy",
        card_title: "Policy Advocacy",
        description: "Collaborating with institutions to advance environmental governance and sustainability policies.",
        image_url: "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=1000&q=80",
        learn_more_link: "#",
        display_order: 6,
      },
    ],
  };

  // Handle both array and object formats
  let activitiesContent: ActivitiesContent;
  
  if (!content) {
    // No content provided, use defaults
    activitiesContent = defaultContent;
  } else if (Array.isArray(content)) {
    // Content is an array of activities from Supabase
    activitiesContent = {
      section_title: "Our Core Activities",
      section_description: "Empowering communities and ecosystems through science, innovation, and sustainable action.",
      activities: content.length > 0 ? content : defaultContent.activities,
    };
  } else {
    // Content is already in the expected format
    activitiesContent = {
      section_title: content.section_title || defaultContent.section_title,
      section_description: content.section_description || defaultContent.section_description,
      activities: content.activities || defaultContent.activities,
    };
  }

  return (
    <section
      id="activities"
      className="py-28 bg-gradient-to-b from-white via-[#f9faf9] to-[#eef4ee] relative overflow-hidden"
    >
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/natural-paper.png')] opacity-10"></div>

      <div className="container mx-auto px-6 relative z-10">
        <div className="text-center mb-20">
          <h2 className="text-4xl md:text-5xl font-extrabold mb-4 text-[#1e6508] tracking-tight">
            {activitiesContent.section_title}
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
            {activitiesContent.section_description}
          </p>
          <div className="w-28 h-1.5 bg-gradient-to-r from-[#fbd502] to-[#ffeb80] mx-auto mt-6 rounded-full shadow-md"></div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-10">
          {activitiesContent.activities?.map((activity, index) => (
            <div
              key={activity.id || index}
              className="group relative bg-white/90 backdrop-blur-md rounded-3xl overflow-hidden shadow-lg hover:shadow-2xl border border-[#e7ebe7] transition-all duration-500 hover:-translate-y-3"
            >
              <div className="relative overflow-hidden">
                <img
                  src={activity.image_url}
                  alt={activity.card_title}
                  className="w-full h-56 object-cover transform group-hover:scale-110 transition duration-700"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=1000&q=80";
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1e6508]/70 to-transparent transition duration-500 group-hover:opacity-90"></div>
                <span className="absolute top-5 left-5 bg-gradient-to-r from-[#fbd502] to-[#ffec7a] text-[#1e6508] text-sm font-semibold py-1.5 px-4 rounded-full shadow-md">
                  {activity.category_tag}
                </span>
              </div>
              <div className="p-8">
                <h3 className="text-2xl font-bold mb-3 text-[#1e6508]">
                  {activity.card_title}
                </h3>
                <p className="text-gray-600 mb-5 leading-relaxed">
                  {activity.description}
                </p>
                <a
                  href={activity.learn_more_link}
                  className="inline-flex items-center font-semibold text-[#1e6508] hover:text-[#fbd502] transition-all duration-300"
                >
                  Learn More
                  <i className="fas fa-arrow-right ml-2 transform transition-transform group-hover:translate-x-1"></i>
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}