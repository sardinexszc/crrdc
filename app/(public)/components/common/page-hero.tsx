import type { ReactNode } from "react";

type PageHeroProps = {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
};

// Compact title band for inner public pages (the home page has its own hero).
export default function PageHero({ title, description, children }: PageHeroProps) {
  return (
    <section className="relative isolate overflow-hidden bg-brand-900 text-white">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 opacity-[0.07] [background-image:repeating-linear-gradient(115deg,#fff_0_1px,transparent_1px_28px)]"
      />
      <div className="mx-auto max-w-6xl px-5 py-14 md:py-20 lg:px-8">
        <div className="max-w-3xl">
          <span aria-hidden="true" className="mb-5 block h-1 w-12 rounded-full bg-gold-400" />
          <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight md:text-5xl">{title}</h1>
          {description && <p className="mt-5 text-lg leading-relaxed text-white/85">{description}</p>}
          {children}
        </div>
      </div>
    </section>
  );
}
