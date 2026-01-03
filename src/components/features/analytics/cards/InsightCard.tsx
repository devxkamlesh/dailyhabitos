'use client'

import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import type { Insight } from '../types'

interface InsightCardProps {
  insight: Insight
}

const colorClasses = {
  green: 'bg-green-500/10 border-green-500/20 text-green-600',
  amber: 'bg-amber-500/10 border-amber-500/20 text-amber-600',
  red: 'bg-red-500/10 border-red-500/20 text-red-600',
  blue: 'bg-blue-500/10 border-blue-500/20 text-blue-600',
  purple: 'bg-purple-500/10 border-purple-500/20 text-purple-600',
}

export function InsightCard({ insight }: InsightCardProps) {
  const colorClass = colorClasses[insight.color] || colorClasses.blue

  const content = (
    <div className={`p-4 rounded-xl border ${colorClass}`}>
      <div className="flex items-start gap-3">
        <span className="text-2xl flex-shrink-0">{insight.icon}</span>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-foreground">{insight.title}</p>
          <p className="text-sm text-foreground-muted mt-0.5">{insight.message}</p>
          {insight.actionLabel && (
            <div className="flex items-center gap-1 mt-2 text-sm font-medium text-primary">
              <span>{insight.actionLabel}</span>
              <ChevronRight size={14} />
            </div>
          )}
        </div>
      </div>
    </div>
  )

  if (insight.actionUrl) {
    return (
      <Link href={insight.actionUrl} className="block hover:opacity-90 transition-opacity">
        {content}
      </Link>
    )
  }

  return content
}

interface InsightListProps {
  insights: Insight[]
  maxItems?: number
}

export function InsightList({ insights, maxItems = 5 }: InsightListProps) {
  const visibleInsights = insights.slice(0, maxItems)

  if (visibleInsights.length === 0) {
    return (
      <div className="p-6 text-center bg-surface/50 rounded-xl">
        <span className="text-3xl">🔮</span>
        <p className="text-sm font-medium text-foreground mt-2">No insights yet</p>
        <p className="text-xs text-foreground-muted">Keep tracking to unlock personalized insights</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {visibleInsights.map(insight => (
        <InsightCard key={insight.id} insight={insight} />
      ))}
    </div>
  )
}
