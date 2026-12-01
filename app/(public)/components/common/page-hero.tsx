import type { ReactNode } from "react";
import { AccentTitle } from "./section-heading";

type PageHeroProps = {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
};

// Title band for inner public pages (the home page has its own hero).
export default function PageHero({ title, description, children }: PageHeroProps) {
  return (
    <section className="studio-backdrop relative isolate -mt-[var(--header-height)] overflow-hidden pt-[var(--header-height)]">
      {/* Run the backdrop under the floating header and fade it into the page. */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-32 bg-gradient-to-b from-transparent to-canvas" />
      <div aria-hidden="true" className="studio-grid absolute inset-0 -z-10" />
      <div className="mx-auto max-w-6xl px-5 pb-14 pt-12 md:pb-20 md:pt-16 lg:px-8">
        <div className="max-w-3xl">
          <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight text-moss-950 md:text-6xl [&_span]:font-serif [&_span]:font-normal [&_span]:italic [&_span]:text-moss-700">
            {typeof title === "string" ? <AccentTitle text={title} /> : title}
          </h1>
          {description && <p className="mt-5 max-w-2xl text-lg leading-relaxed text-moss-700">{description}</p>}
          {children}
        </div>
      </div>
    </section>
  );
}
