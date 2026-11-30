"use client";

import SectionHeading from "./common/section-heading";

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
        icon: "tree",
        title: "Reforestation",
        description: "Restored 250,000 acres of degraded land through our community-led reforestation programs.",
        highlight: "650,000+",
        stat: "Trees Planted",
      },
      {
        icon: "lightbulb",
        title: "Clean Energy",
        description: "Installed solar panels in 120 remote communities, providing clean energy to 15,000 households.",
        highlight: "85%",
        stat: "Reduction in Kerosene Use",
      },
      {
        icon: "users",
        title: "Community Training",
        description: "Trained 3,500 farmers in sustainable agriculture techniques, increasing yields by 40% on average.",
        highlight: "92%",
        stat: "Adoption Rate",
      },
    ],
    stats_section: {
      title: "Our Progress in Numbers",
      description: "We measure our success not just by projects completed, but by lives transformed and ecosystems restored.",
      button_text: "Read Our Annual Report",
      button_link: "/services",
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
    <section id="impact" className="bg-paper py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-5 lg:px-8">
        <SectionHeading
          title={impactContent.section_title}
          description={impactContent.section_description}
        />

        <div className="grid gap-6 md:grid-cols-3">
          {impactContent.impact_cards?.map((card, index) => (
            <article key={index} className="flex flex-col rounded-2xl border border-line bg-white p-7">
              <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-100 text-brand-800">
                <i aria-hidden="true" className={`fas fa-${card.icon} text-xl`}></i>
              </span>
              <h3 className="font-serif text-xl font-semibold text-brand-900">{card.title}</h3>
              <p className="mt-3 flex-1 leading-relaxed text-ink-muted">{card.description}</p>
              <p className="mt-6 border-t border-line pt-5 text-sm text-ink-muted">
                <span className="block font-serif text-3xl font-semibold text-brand-800">{card.highlight}</span>
                {card.stat}
              </p>
            </article>
          ))}
        </div>

        {impactContent.stats_section && (
          <div className="mt-16 overflow-hidden rounded-2xl bg-brand-900 text-white">
            <div className="grid gap-10 p-8 md:p-12 lg:grid-cols-2 lg:items-center">
              <div>
                <h3 className="font-serif text-3xl font-semibold">{impactContent.stats_section.title}</h3>
                <p className="mt-4 max-w-md leading-relaxed text-white/80">
                  {impactContent.stats_section.description}
                </p>
                {impactContent.stats_section.button_text && (
                  <a
                    href={impactContent.stats_section.button_link}
                    className="mt-8 inline-flex h-12 items-center rounded-lg bg-gold-400 px-6 font-semibold text-brand-950 transition-colors hover:bg-gold-300"
                  >
                    {impactContent.stats_section.button_text}
                  </a>
                )}
              </div>

              <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-white/10">
                {impactContent.stats_section.stats?.map((stat, index) => (
                  <div key={index} className="flex flex-col gap-1 bg-brand-900 p-6">
                    <dt className="text-sm text-white/75">{stat.label}</dt>
                    <dd className="order-first font-serif text-4xl font-semibold text-gold-400">{stat.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
