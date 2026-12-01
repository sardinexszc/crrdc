type FilterChipsProps = {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
};

// Single-select filter as toggle buttons with aria-pressed.
export default function FilterChips({ label, options, value, onChange }: FilterChipsProps) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`h-10 rounded-full border px-4 text-sm font-medium transition-colors ${
              active
                ? "border-moss-950 bg-moss-950 text-white"
                : "border-moss-950/10 bg-white/70 text-moss-950 backdrop-blur hover:bg-white"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
