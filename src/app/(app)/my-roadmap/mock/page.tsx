import type { Metadata } from 'next'
import { Suspense } from 'react'
import { MockRunnerClient } from '@/components/features/interview-prep'

export const metadata: Metadata = {
  title: 'Mock interview · My Roadmap',
  description:
    'Timed, randomised mock interview rounds with self-scoring and a weak-area report that feeds back into your review schedule.',
}

export default function InterviewPrepMockPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl border border-border bg-card" />}>
      <MockRunnerClient />
    </Suspense>
  )
}
