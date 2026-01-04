export default function JournalLoading() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-8">
      {/* Header Skeleton */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-8 w-32 bg-surface rounded-xl animate-pulse" />
          <div className="h-4 w-48 bg-surface rounded-lg animate-pulse" />
        </div>
        <div className="h-10 w-40 bg-surface rounded-xl animate-pulse" />
      </div>

      {/* Stats Grid Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-28 bg-surface rounded-2xl animate-pulse" />
        ))}
      </div>

      {/* Main Content Grid Skeleton */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Editor Skeleton */}
        <div className="lg:col-span-2 space-y-4">
          {/* Mood Selector Skeleton */}
          <div className="h-20 bg-surface rounded-2xl animate-pulse" />
          
          {/* Editor Skeleton */}
          <div className="h-96 bg-surface rounded-2xl animate-pulse" />
          
          {/* Actions Skeleton */}
          <div className="flex items-center justify-between">
            <div className="h-10 w-32 bg-surface rounded-xl animate-pulse" />
            <div className="h-10 w-24 bg-surface rounded-xl animate-pulse" />
          </div>
        </div>

        {/* Sidebar Skeleton */}
        <div className="space-y-4">
          {/* Calendar Skeleton */}
          <div className="h-80 bg-surface rounded-2xl animate-pulse" />
          
          {/* Streak Skeleton */}
          <div className="h-32 bg-surface rounded-2xl animate-pulse" />
        </div>
      </div>
    </div>
  )
}
