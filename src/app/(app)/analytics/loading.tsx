import { Skeleton } from '@/components/ui/skeleton'

export default function InsightsLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8 @container" aria-label="Loading">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Skeleton className="h-12 w-56 rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl sm:w-72" />
      </div>
      <Skeleton className="h-[25rem] rounded-2xl @3xl:h-72" />
      <div className="grid grid-cols-1 gap-6 @3xl:grid-cols-2">
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </div>
  )
}
