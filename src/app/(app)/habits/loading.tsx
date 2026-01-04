export default function HabitsLoading() {
  return (
    <div className="space-y-6 pb-8">
      {/* Header Skeleton */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-8 w-32 bg-surface rounded-xl animate-pulse" />
          <div className="h-4 w-48 bg-surface rounded-lg animate-pulse" />
        </div>
        <div className="h-10 w-32 bg-surface rounded-xl animate-pulse" />
      </div>

      {/* Stats Grid Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-28 bg-surface rounded-2xl animate-pulse" />
        ))}
      </div>

      {/* Filters Skeleton */}
      <div className="flex items-center gap-3">
        <div className="h-10 w-24 bg-surface rounded-xl animate-pulse" />
        <div className="h-10 w-32 bg-surface rounded-xl animate-pulse" />
        <div className="h-10 w-28 bg-surface rounded-xl animate-pulse" />
      </div>

      {/* Habits List Skeleton */}
      <div className="space-y-3">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-24 bg-surface rounded-2xl animate-pulse" />
        ))}
      </div>
    </div>
  )
}
