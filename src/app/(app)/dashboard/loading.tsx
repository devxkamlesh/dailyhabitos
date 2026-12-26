import { Skeleton } from '@/components/ui/skeleton'

export default function DashboardLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8 @container">
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-12 w-56 rounded-xl" />
        <Skeleton className="h-11 w-32 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 gap-6 @4xl:grid-cols-[minmax(0,1fr)_20rem]">
        <Skeleton className="h-[34rem] rounded-2xl" />
        <div className="grid grid-cols-1 gap-6 @2xl:grid-cols-2 @4xl:flex @4xl:flex-col">
          <Skeleton className="h-52 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl @4xl:h-auto @4xl:flex-1" />
        </div>
      </div>
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  )
}
