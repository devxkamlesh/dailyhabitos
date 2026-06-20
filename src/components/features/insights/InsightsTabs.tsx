'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { TrendingUp, Flame, History, BarChart3 } from 'lucide-react'

const TABS = [
  { href: '/progress', label: 'Progress', icon: TrendingUp },
  { href: '/streak', label: 'Streak', icon: Flame },
  { href: '/history', label: 'History', icon: History },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
] as const

/**
 * Shared tab navigation for the unified Insights area
 * (Progress / Streak / History / Analytics).
 */
export function InsightsTabs() {
  const pathname = usePathname()

  return (
    <div>
      <div>
        <h1 className="text-2xl font-bold text-foreground">Insights</h1>
        <p className="text-sm text-foreground-muted">
          Track your progress, streaks, calendar, history, and analytics
        </p>
      </div>

      <nav className="mt-4 flex gap-1 overflow-x-auto border-b border-border pb-px">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`)
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'border-primary text-primary'
                  : 'border-transparent text-foreground-muted hover:text-foreground'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
