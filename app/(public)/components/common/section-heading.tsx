type SectionHeadingProps = {
  title?: string;
  description?: string;
  align?: "left" | "center";
  tone?: "light" | "dark";
  as?: "h1" | "h2";
};

// Shared heading for public sections: serif title, short gold rule, optional lead.
export default function SectionHeading({
  title,
  description,
  align = "center",
  tone = "light",
  as: Tag = "h2",
}: SectionHeadingProps) {
  const centered = align === "center";
  return (
    <div className={`${centered ? "mx-auto text-center" : ""} max-w-3xl mb-12 md:mb-14`}>
      <span
        aria-hidden="true"
        className={`block h-1 w-12 rounded-full bg-gold-400 mb-5 ${centered ? "mx-auto" : ""}`}
      />
      <Tag
        className={`font-serif text-3xl md:text-4xl font-semibold tracking-tight leading-tight ${
          tone === "dark" ? "text-white" : "text-brand-900"
        }`}
      >
        {title}
      </Tag>
      {description && (
        <p
          className={`mt-4 text-lg leading-relaxed ${
            tone === "dark" ? "text-white/80" : "text-ink-muted"
          }`}
        >
          {description}
        </p>
      )}
    </div>
  );
}
