export default function CalendarLoading() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-8 w-32 bg-surface rounded-lg animate-pulse" />
          <div className="h-4 w-48 bg-surface rounded-lg animate-pulse" />
        </div>
        <div className="flex gap-2">
          <div className="h-10 w-10 bg-surface rounded-lg animate-pulse" />
          <div className="h-10 w-32 bg-surface rounded-lg animate-pulse" />
          <div className="h-10 w-10 bg-surface rounded-lg animate-pulse" />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="h-4 w-20 bg-surface rounded animate-pulse" />
              <div className="h-8 w-8 bg-surface rounded-lg animate-pulse" />
            </div>
            <div className="h-8 w-16 bg-surface rounded animate-pulse mb-1" />
            <div className="h-3 w-24 bg-surface rounded animate-pulse" />
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="rounded-2xl border border-border bg-card p-6">
        {/* Month/Year Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="h-7 w-40 bg-surface rounded-lg animate-pulse" />
          <div className="flex gap-2">
            <div className="h-9 w-9 bg-surface rounded-lg animate-pulse" />
            <div className="h-9 w-9 bg-surface rounded-lg animate-pulse" />
          </div>
        </div>
        
        {/* Week Headers */}
        <div className="grid grid-cols-7 gap-2 mb-4">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, i) => (
            <div key={i} className="text-center">
              <div className="h-6 w-full bg-surface rounded-lg animate-pulse" />
            </div>
          ))}
        </div>
        
        {/* Calendar Days */}
        <div className="grid grid-cols-7 gap-2">
          {[...Array(35)].map((_, i) => (
            <div 
              key={i} 
              className="aspect-square rounded-xl border border-border bg-surface p-3 flex flex-col"
              style={{ animationDelay: `${i * 20}ms` }}
            >
              <div className="h-5 w-5 bg-background rounded animate-pulse mb-2" />
              <div className="flex-1" />
              <div className="space-y-1">
                <div className="h-2 w-full bg-background rounded animate-pulse" />
                <div className="h-2 w-3/4 bg-background rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Habits List Skeleton */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="h-6 w-32 bg-surface rounded-lg animate-pulse mb-4" />
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-surface">
              <div className="h-10 w-10 bg-background rounded-lg animate-pulse" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-32 bg-background rounded animate-pulse" />
                <div className="h-3 w-48 bg-background rounded animate-pulse" />
              </div>
              <div className="h-8 w-20 bg-background rounded-lg animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
