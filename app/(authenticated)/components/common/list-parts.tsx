"use client";

import { Pencil, Trash2 } from "lucide-react";

// Small building blocks shared by the portal list pages.

export function Thumb({ src, label, size = "md" }: { src?: string | null; label: string; size?: "md" | "lg" }) {
  const box = size === "lg" ? "h-14 w-14" : "h-11 w-11";
  return src ? (
    <img src={src} alt="" loading="lazy" className={`${box} shrink-0 rounded-lg border border-line object-cover`} />
  ) : (
    <span aria-hidden="true" className={`${box} flex shrink-0 items-center justify-center rounded-lg bg-brand-800 font-serif text-lg font-semibold text-white/80`}>
      {label.charAt(0).toUpperCase()}
    </span>
  );
}

export function ActiveSwitch({
  active,
  onToggle,
  label,
  disabled,
}: {
  active: boolean;
  onToggle: () => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      aria-label={`${active ? "Deactivate" : "Activate"} ${label}`}
      onClick={onToggle}
      disabled={disabled}
      className="inline-flex items-center gap-2 disabled:opacity-60"
    >
      <span className={`relative h-5 w-9 rounded-full transition-colors ${active ? "bg-brand-700" : "bg-line"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${active ? "translate-x-4" : "translate-x-0.5"}`} />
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
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-brand-50 hover:text-brand-800"
      >
        <Pencil aria-hidden="true" className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Delete ${label}`}
        title="Delete"
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-red-700 transition-colors hover:bg-red-50"
      >
        <Trash2 aria-hidden="true" className="h-4 w-4" />
      </button>
    </div>
  );
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div aria-busy="true" className="divide-y divide-line">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-4">
          <div className="h-11 w-11 animate-pulse rounded-lg bg-line" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/3 animate-pulse rounded bg-line" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-line/70" />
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

export const thClass = "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted";
export const tdClass = "px-4 py-3 align-middle";

export const chipClass = (active: boolean) =>
  `h-9 rounded-full border px-3.5 text-sm font-medium transition-colors ${
    active ? "border-brand-700 bg-brand-700 text-white" : "border-line bg-white text-ink hover:border-brand-700 hover:text-brand-800"
  }`;
