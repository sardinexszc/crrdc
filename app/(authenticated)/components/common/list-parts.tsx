"use client";

import { Pencil, Trash2 } from "lucide-react";

// Small building blocks shared by the portal list pages.

export function Thumb({ src, label, size = "md" }: { src?: string | null; label: string; size?: "md" | "lg" }) {
  const box = size === "lg" ? "h-14 w-14" : "h-11 w-11";
  return src ? (
    <img src={src} alt="" loading="lazy" className={`${box} shrink-0 rounded-2xl border border-white/80 object-cover shadow-sm`} />
  ) : (
    <span aria-hidden="true" className={`${box} flex shrink-0 items-center justify-center rounded-2xl bg-brand-950 text-lg font-semibold text-gold-400`}>
      {label.charAt(0).toUpperCase()}
    </span>
  );
}

export function ActiveSwitch({
  active,
  onToggle,
  label,
  ariaLabel,
  disabled,
}: {
  active: boolean;
  onToggle: () => void;
  label: string;
  /** Overrides the default "Activate/Deactivate {label}" name. */
  ariaLabel?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      aria-label={ariaLabel ?? `${active ? "Deactivate" : "Activate"} ${label}`}
      onClick={onToggle}
      disabled={disabled}
      className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-full disabled:opacity-60"
    >
      {/* Track must be a block box: an inline span ignores width/height and the knob spills over the label. */}
      <span
        aria-hidden="true"
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
          active ? "bg-brand-950" : "bg-ink/15"
        }`}
      >
        <span
          className={`h-5 w-5 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.25)] transition-transform duration-200 ${
            active ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </span>
      <span className={`text-xs font-medium ${active ? "text-brand-800" : "text-ink-muted"}`}>{active ? "Active" : "Inactive"}</span>
    </button>
  );
}

export function RowActions({ label, onEdit, onDelete }: { label: string; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex items-center justify-end gap-1">
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Edit ${label}`}
        title="Edit"
        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-white hover:text-brand-800"
      >
        <Pencil aria-hidden="true" className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Delete ${label}`}
        title="Delete"
        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-red-700 transition-colors hover:bg-red-50"
      >
        <Trash2 aria-hidden="true" className="h-4 w-4" />
      </button>
    </div>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div aria-busy="true" className="divide-y divide-ink/5">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-4">
          <div className="h-11 w-11 animate-pulse rounded-2xl bg-ink/10" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/3 animate-pulse rounded-full bg-ink/10" />
            <div className="h-3 w-1/2 animate-pulse rounded-full bg-ink/[0.07]" />
          </div>
        </div>
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  );
}

export function EmptyTable({ children }: { children: React.ReactNode }) {
  return <div className="px-6 py-14 text-center text-ink-muted">{children}</div>;
}

export const thClass = "px-4 py-3.5 text-left text-[0.6875rem] font-semibold uppercase tracking-wider text-ink-muted";
export const tdClass = "px-4 py-3 align-middle";

export const chipClass = (active: boolean) =>
  `h-9 rounded-full border px-3.5 text-sm font-medium transition-colors ${
    active ? "border-brand-950 bg-brand-950 text-white shadow-[0_8px_16px_-10px_rgb(11_42_18/0.8)]" : "border-white/80 bg-white/65 text-ink backdrop-blur hover:bg-white"
  }`;
