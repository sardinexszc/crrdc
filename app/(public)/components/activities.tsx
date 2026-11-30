"use client";

import { ArrowRight } from "lucide-react";
import SectionHeading from "./common/section-heading";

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
    <section id="activities" className="bg-white py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-5 lg:px-8">
        <SectionHeading
          title={activitiesContent.section_title}
          description={activitiesContent.section_description}
        />

        {orderedActivities.length === 0 ? (
          <p className="py-12 text-center text-lg text-ink-muted">No activities available at the moment.</p>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {orderedActivities.map((activity) => (
              <article
                key={activity.id || `${activity.card_title}-${activity.display_order || 0}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition-shadow hover:shadow-lg"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-brand-100">
                  {activity.image_url ? (
                    <img
                      src={activity.image_url}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="h-full w-full bg-brand-800" />
                  )}
                  {activity.category_tag && (
                    <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-800">
                      {activity.category_tag}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <h3 className="font-serif text-xl font-semibold text-brand-900">{activity.card_title}</h3>
                  <p className="mt-3 flex-1 leading-relaxed text-ink-muted">{activity.description}</p>
                  <a
                    href={activity.learn_more_link || "/services"}
                    className="mt-5 inline-flex items-center gap-1.5 font-semibold text-brand-700 hover:text-brand-900"
                  >
                    Learn More
                    <span className="sr-only">about {activity.card_title}</span>
                    <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
