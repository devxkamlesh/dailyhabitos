/**
 * Loading shape for the roadmap dashboard.
 *
 * Mirrors the real layout closely so the page does not jump when data arrives:
 * four stat cards, then the roadmap list.
 */
export function InterviewPrepPageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading your roadmap">
      <div>
        <div className="h-7 w-52 animate-pulse rounded-lg bg-surface" />
        <div className="mt-2 h-4 w-full max-w-xl animate-pulse rounded bg-surface" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="rounded-2xl border border-border bg-card p-5">
            <div className="h-3 w-20 animate-pulse rounded bg-surface" />
            <div className="mt-3 h-7 w-16 animate-pulse rounded bg-surface" />
            <div className="mt-2 h-3 w-28 animate-pulse rounded bg-surface" />
          </div>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 animate-pulse rounded-lg bg-surface" />
              <div className="h-4 w-28 animate-pulse rounded bg-surface" />
            </div>
            <div className="mt-3 h-3 w-full animate-pulse rounded bg-surface" />
            <div className="mt-4 h-1.5 w-full animate-pulse rounded-full bg-surface" />
          </div>
        ))}
      </div>
    </div>
  )
}
