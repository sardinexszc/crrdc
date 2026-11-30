// Shared Tailwind class strings for the portal, so pages stop re-styling
// buttons and fields inline. Colours come from the brand tokens and the glass
// utilities (glass, glass-dark, glass-bar) in app/globals.css.
export const ui = {
  btnPrimary:
    "inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand-950 px-5 text-sm font-semibold text-white shadow-[0_10px_20px_-12px_rgb(11_42_18/0.8)] transition-[background-color,transform] hover:-translate-y-px hover:bg-brand-900 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0",
  btnSecondary:
    "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-white/80 bg-white/70 px-5 text-sm font-semibold text-ink shadow-sm backdrop-blur transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50",
  btnDangerGhost:
    "inline-flex h-9 w-9 items-center justify-center rounded-full text-red-700 transition-colors hover:bg-red-50",
  label: "mb-1.5 block text-sm font-medium text-ink",
  input:
    "h-10 w-full rounded-xl border border-ink/10 bg-white/75 px-3.5 text-sm text-ink placeholder:text-ink-muted/70 focus:border-brand-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-700/25",
  card: "glass rounded-[1.75rem]",
} as const;
