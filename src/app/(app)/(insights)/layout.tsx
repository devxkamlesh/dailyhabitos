import { InsightsTabs } from '@/components/features/insights/InsightsTabs'

/**
 * Unified "Insights" area. The five formerly-separate pages
 * (Progress, Streak, Calendar, History, Analytics) now share a single
 * tabbed shell. URLs are unchanged (route group), so existing links and
 * the per-page server data fetching / plan gating keep working.
 */
export default function InsightsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      <InsightsTabs />
      <div>{children}</div>
    </div>
  )
}
