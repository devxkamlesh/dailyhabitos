import type { Metadata } from 'next'
import { Suspense } from 'react'
import { InterviewPrepPageClient, InterviewPrepPageSkeleton } from '@/components/features/interview-prep'

export const metadata: Metadata = {
  title: 'My Roadmap',
  description:
    'Your study roadmap: 22 modules, 300+ topics, spaced-repetition review scheduling and timed mock rounds.',
}

/**
 * The client fetches its own data rather than this page prefetching it.
 *
 * Readiness depends on the user's cards and review log, so there is nothing
 * cacheable to prerender, and the skeleton is a better first paint than a
 * blocking server round trip on every navigation.
 */
export default function InterviewPrepPage() {
  return (
    <Suspense fallback={<InterviewPrepPageSkeleton />}>
      <InterviewPrepPageClient />
    </Suspense>
  )
}
