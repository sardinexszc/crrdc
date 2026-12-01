type SectionHeadingProps = {
  title?: string;
  description?: string;
  eyebrow?: string;
  align?: "left" | "center";
  tone?: "light" | "dark";
  as?: "h1" | "h2";
};

// Splits a title so its last word can carry the muted accent colour.
export function AccentTitle({ text }: { text?: string }) {
  const words = (text || "").trim().split(/\s+/);
  if (words.length < 2) return <>{text}</>;
  const last = words.pop();
  return (
    <>
      {words.join(" ")} <span className="text-moss-500">{last}</span>
    </>
  );
}

// Shared heading for public sections: small mono eyebrow pill, large display
// title with a muted last word, optional lead.
export default function SectionHeading({
  title,
  description,
  eyebrow,
  align = "center",
  tone = "light",
  as: Tag = "h2",
}: SectionHeadingProps) {
  const centered = align === "center";
  const dark = tone === "dark";
  return (
    <div className={`${centered ? "mx-auto text-center" : ""} mb-12 max-w-3xl md:mb-16`}>
      {eyebrow && (
        <span
          className={`mb-5 inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[0.6875rem] font-medium uppercase tracking-wider ${
            dark ? "border-white/15 bg-white/5 text-white/70" : "border-moss-950/10 bg-white/60 text-moss-700 backdrop-blur"
          }`}
        >
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-gold-400" />
          {eyebrow}
        </span>
      )}
      <Tag
        className={`text-4xl font-semibold leading-[1.05] tracking-tight md:text-5xl lg:text-6xl ${dark ? "text-white" : "text-moss-950"}`}
      >
        <AccentTitle text={title} />
      </Tag>
      {description && (
        <p className={`mt-5 text-lg leading-relaxed ${centered ? "mx-auto max-w-2xl" : "max-w-xl"} ${dark ? "text-white/65" : "text-moss-700"}`}>
          {description}
        </p>
      )}
    </div>
  );
}
