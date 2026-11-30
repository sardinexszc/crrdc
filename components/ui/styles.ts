// Shared Tailwind class strings for the portal redesign, so pages stop
// re-styling buttons and fields inline. Colours come from the brand tokens
// in app/globals.css.
export const ui = {
  btnPrimary:
    "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-brand-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-60",
  btnSecondary:
    "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink transition-colors hover:border-brand-700 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-60",
  btnDangerGhost:
    "inline-flex h-9 w-9 items-center justify-center rounded-lg text-red-700 transition-colors hover:bg-red-50",
  label: "mb-1.5 block text-sm font-medium text-ink",
  input:
    "h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30",
  card: "rounded-xl border border-line bg-white",
} as const;
