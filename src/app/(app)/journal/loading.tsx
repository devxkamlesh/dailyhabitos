import { Skeleton } from '@/components/ui/skeleton'

export default function JournalLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8 @container" aria-label="Loading">
      <Skeleton className="h-12 w-48 rounded-xl" />
      <div className="grid grid-cols-1 gap-6 @4xl:grid-cols-[minmax(0,1fr)_21rem]">
        <Skeleton className="h-[46rem] rounded-2xl" />
        <Skeleton className="hidden h-[34rem] rounded-2xl @4xl:block" />
      </div>
    </div>
  )
}
