import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ReviewSessionClient } from '@/components/features/interview-prep'

export const metadata: Metadata = {
  title: 'Review · My Roadmap',
  description: 'Spaced repetition review session scheduled by FSRS.',
}

export default async function InterviewPrepReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ module?: string }>
}) {
  const { module: moduleSlug } = await searchParams

  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl border border-border bg-card" />}>
      {/* Keyed so switching module starts a clean session rather than carrying
          the previous queue snapshot over. */}
      <ReviewSessionClient key={moduleSlug ?? 'all'} moduleSlug={moduleSlug} />
    </Suspense>
  )
}
