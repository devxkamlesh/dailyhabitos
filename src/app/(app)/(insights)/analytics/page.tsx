import { Suspense } from 'react'
import { AdvancedAnalyticsPage } from '@/components/features/analytics'

function AnalyticsSkeleton() {
  return (
    <div className="space-y-6 pb-8">
      {/* Header Skeleton */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-10 w-48 bg-surface rounded-xl animate-pulse" />
          <div className="h-4 w-64 bg-surface rounded-lg animate-pulse" />
        </div>
        <div className="h-10 w-24 bg-surface rounded-xl animate-pulse" />
      </div>

      {/* Stats Grid Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-32 bg-surface rounded-2xl animate-pulse" />
        ))}
      </div>

      {/* Consistency Score Skeleton */}
      <div className="h-40 bg-surface rounded-2xl animate-pulse" />

      {/* Weekly Progress Skeleton */}
      <div className="h-64 bg-surface rounded-2xl animate-pulse" />

      {/* Category Performance Skeleton */}
      <div className="h-56 bg-surface rounded-2xl animate-pulse" />

      {/* Heatmap Skeleton */}
      <div className="h-48 bg-surface rounded-2xl animate-pulse" />

      {/* Two Column Skeleton */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="h-64 bg-surface rounded-2xl animate-pulse" />
        <div className="h-64 bg-surface rounded-2xl animate-pulse" />
      </div>
    </div>
  )
}

export default function AnalyticsPage() {
  return (
    <Suspense fallback={<AnalyticsSkeleton />}>
      <AdvancedAnalyticsPage />
    </Suspense>
  )
}
