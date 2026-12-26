import { Skeleton } from '@/components/ui/skeleton'

export default function HabitsLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      <div className="flex items-center justify-between">
        <Skeleton className="h-12 w-40 rounded-xl" />
        <Skeleton className="h-11 w-24 rounded-xl" />
      </div>
      <Skeleton className="h-48 rounded-2xl lg:h-24" />
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  )
}
