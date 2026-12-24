export default function JournalLoading() {
  return (
    <div className="mx-auto max-w-5xl animate-pulse space-y-6 pb-8" aria-label="Loading">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-8 w-32 rounded-xl bg-surface" />
          <div className="h-4 w-48 rounded-lg bg-surface" />
        </div>
        <div className="h-11 w-28 rounded-xl bg-surface" />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-36 rounded-2xl bg-surface" />)}
      </div>
      <div className="mx-auto h-11 w-64 rounded-xl bg-surface" />
      <div className="h-32 rounded-2xl bg-surface" />
      <div className="grid gap-4 lg:grid-cols-2">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-44 rounded-2xl bg-surface" />)}
      </div>
    </div>
  )
}
