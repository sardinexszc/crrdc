export default function AuthenticatedLoading() {
  return (
    <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8" aria-busy="true">
      <div className="mx-auto max-w-7xl animate-pulse">
        <div className="mb-8">
          <div className="mb-3 h-10 w-64 rounded-full bg-white/60" />
          <div className="h-4 w-80 max-w-full rounded-full bg-white/50" />
        </div>
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="glass h-28 rounded-[1.75rem]" />
          ))}
        </div>
        <div className="glass overflow-hidden rounded-[1.75rem]">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 border-b border-ink/5 px-5 py-4 last:border-0">
              <div className="h-3 flex-1 rounded-full bg-ink/10" />
              <div className="h-3 w-24 rounded-full bg-ink/10" />
              <div className="h-3 w-16 rounded-full bg-ink/[0.07]" />
            </div>
          ))}
        </div>
      </div>
      <span className="sr-only">Loading…</span>
    </main>
  );
}
