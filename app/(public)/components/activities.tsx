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
        learn_more_link: "/services",
        display_order: 1,
      },
      {
        id: 2,
        category_tag: "Education",
        card_title: "Environmental Education",
        description: "Empowering individuals with knowledge and skills to protect and nurture our planet.",
        image_url: "https://i0.wp.com/www.ecomena.org/wp-content/uploads/2014/10/environmental-education.jpg",
        learn_more_link: "/services",
        display_order: 2,
      },
      {
        id: 3,
        category_tag: "Agriculture",
        card_title: "Sustainable Farming",
        description: "Promoting organic, low-impact techniques that enhance productivity while protecting the environment.",
        image_url: "https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=1000&q=80",
        learn_more_link: "/services",
        display_order: 3,
      },
      {
        id: 4,
        category_tag: "Energy",
        card_title: "Renewable Power",
        description: "Delivering solar and wind energy solutions to illuminate lives and sustain communities.",
        image_url: "https://d32m1btok6bzqh.cloudfront.net/wp-content/uploads/2023/02/Renewable.jpg",
        learn_more_link: "/services",
        display_order: 4,
      },
      {
        id: 5,
        category_tag: "Water",
        card_title: "Water Conservation",
        description: "Advocating efficient water systems and rainwater harvesting to secure vital resources.",
        image_url: "https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&w=1000&q=80",
        learn_more_link: "/services",
        display_order: 5,
      },
      {
        id: 6,
        category_tag: "Policy",
        card_title: "Policy Advocacy",
        description: "Collaborating with institutions to advance environmental governance and sustainability policies.",
        image_url: "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=1000&q=80",
        learn_more_link: "/services",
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

  const orderedActivities = [...(activitiesContent.activities || [])].sort(
    (a, b) => (a.display_order || 0) - (b.display_order || 0)
  );

  return (
    <section id="activities" className="py-20 bg-white">
      <div className="container mx-auto px-6">
        <div className="text-center mb-14">
          <h2 className="text-3xl md:text-4xl font-extrabold text-[#1e6508] mb-4">
            {activitiesContent.section_title}
          </h2>
          <p className="text-lg text-gray-700 max-w-2xl mx-auto">
            {activitiesContent.section_description}
          </p>
          <div className="w-24 h-1 bg-[#fbd502] mx-auto mt-4 rounded-full"></div>
        </div>

        {orderedActivities.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No activities available at the moment.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {orderedActivities.map((activity) => (
              <div
                key={activity.id || `${activity.card_title}-${activity.display_order || 0}`}
                className="bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300"
              >
                <div className="relative h-52 overflow-hidden">
                  {activity.image_url ? (
                    <img
                      src={activity.image_url}
                      alt={activity.card_title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#1e6508] to-[#2a8f0c]" />
                  )}
                  <div className="absolute top-4 left-4">
                    <span className="px-3 py-1 rounded-full text-sm font-semibold bg-white/90 text-[#1e6508]">
                      {activity.category_tag}
                    </span>
                  </div>
                </div>

                <div className="p-6">
                  <h3 className="text-xl font-bold text-[#1e6508] mb-3">{activity.card_title}</h3>
                  <p className="text-gray-700 mb-5 leading-relaxed">{activity.description}</p>
                  <a
                    href={activity.learn_more_link || "/services"}
                    className="inline-flex items-center font-semibold text-[#1e6508] hover:underline"
                  >
                    Learn More
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}