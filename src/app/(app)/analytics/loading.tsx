export default function InsightsLoading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse space-y-6 pb-8" aria-label="Loading">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-8 w-32 rounded-xl bg-surface" />
          <div className="h-4 w-56 rounded-lg bg-surface" />
        </div>
        <div className="h-11 w-64 rounded-xl bg-surface" />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-24 rounded-2xl bg-surface" />)}
      </div>
      <div className="h-80 rounded-2xl bg-surface" />
      <div className="h-56 rounded-2xl bg-surface" />
    </div>
  )
}
