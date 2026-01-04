import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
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

export default async function AnalyticsPage() {
  // Check if user has Pro or Premium plan
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }

  // Check user's subscription
  const { data: subscription } = await supabase
    .from('user_subscription')
    .select('plan_key, status')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .single()

  const planKey = subscription?.plan_key || 'free'
  
  // Analytics is only for Pro and Premium users
  if (planKey === 'free') {
    redirect('/feature-disabled?feature=Analytics&status=plan_required&required_plan=pro&message=Analytics%20is%20available%20for%20Pro%20and%20Premium%20users.%20Upgrade%20to%20unlock%20detailed%20insights.')
  }

  return (
    <Suspense fallback={<AnalyticsSkeleton />}>
      <AdvancedAnalyticsPage />
    </Suspense>
  )
}
