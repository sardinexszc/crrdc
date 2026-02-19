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

  void activitiesContent;
  return null;
}