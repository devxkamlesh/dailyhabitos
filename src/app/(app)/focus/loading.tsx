export default function FocusLoading() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      {/* Header Skeleton */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-8 w-40 bg-surface rounded-xl animate-pulse" />
          <div className="h-4 w-56 bg-surface rounded-lg animate-pulse" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-10 w-10 bg-surface rounded-xl animate-pulse" />
          <div className="h-10 w-10 bg-surface rounded-xl animate-pulse" />
        </div>
      </div>

      {/* Stats Grid Skeleton */}
      <div className="grid grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-28 bg-surface rounded-2xl animate-pulse" />
        ))}
      </div>

      {/* Timer Card Skeleton */}
      <div className="rounded-2xl border border-border bg-card p-8">
        {/* Selector Skeleton */}
        <div className="mx-auto mb-8 max-w-md">
          <div className="h-20 bg-surface rounded-xl animate-pulse" />
        </div>

        {/* Timer Circle Skeleton */}
        <div className="mb-8 flex justify-center">
          <div className="h-[260px] w-[260px] rounded-full bg-surface animate-pulse" />
        </div>

        {/* Controls Skeleton */}
        <div className="flex items-center justify-center gap-4">
          <div className="h-14 w-14 bg-surface rounded-xl animate-pulse" />
          <div className="h-16 w-16 bg-surface rounded-full animate-pulse" />
          <div className="h-14 w-14 bg-surface rounded-xl animate-pulse" />
        </div>
      </div>

      {/* Bottom Section Skeleton */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-64 bg-surface rounded-2xl animate-pulse" />
        <div className="h-64 bg-surface rounded-2xl animate-pulse" />
      </div>
    </div>
  )
}
