import type { ReactNode } from "react";
import { AlertTriangle, Inbox } from "lucide-react";

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-moss-950 text-gold-400">
        <Inbox aria-hidden="true" className="h-7 w-7" />
      </span>
      <p className="mt-5 text-lg font-medium text-ink">{title}</p>
      {children && <div className="mt-2 text-ink-muted">{children}</div>}
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry?: () => void }) {
  return (
    <div role="alert" className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-700">
        <AlertTriangle aria-hidden="true" className="h-7 w-7" />
      </span>
      <p className="mt-5 text-lg font-medium text-ink">We couldn&apos;t load this right now.</p>
      <p className="mt-2 text-ink-muted">Please check your connection and try again.</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-6 inline-flex h-11 items-center rounded-full bg-moss-950 px-6 font-medium text-white hover:bg-moss-900"
        >
          Try again
        </button>
      )}
    </div>
  );
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div aria-busy="true" className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      <span className="sr-only">Loading…</span>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="glass overflow-hidden rounded-[1.75rem]">
          <div className="aspect-[16/10] animate-pulse bg-sage-100" />
          <div className="space-y-3 p-6">
            <div className="h-5 w-2/3 animate-pulse rounded-full bg-moss-950/10" />
            <div className="h-4 w-full animate-pulse rounded-full bg-moss-950/[0.07]" />
            <div className="h-4 w-5/6 animate-pulse rounded-full bg-moss-950/[0.07]" />
          </div>
        </div>
      ))}
    </div>
  );
}
