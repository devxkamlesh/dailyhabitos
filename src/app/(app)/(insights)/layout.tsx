import { InsightsTabs } from '@/components/features/insights/InsightsTabs'

/**
 * Unified "Insights" area. Analytics, Streak and History share a single tabbed
 * shell. It is a route group, so each keeps its own URL and data fetching.
 */
export default function InsightsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      <InsightsTabs />
      <div>{children}</div>
    </div>
  )
}
