import { Skeleton } from '@/components/ui/skeleton'

export default function FocusLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      <Skeleton className="h-12 w-56 rounded-xl" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <Skeleton className="h-32 rounded-2xl lg:h-[37rem]" />
        <Skeleton className="h-[26rem] sm:h-[37rem] rounded-2xl lg:order-first" />
      </div>
    </div>
  )
}
