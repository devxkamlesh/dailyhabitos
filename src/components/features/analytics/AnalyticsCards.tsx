import Link from 'next/link'
import { ArrowRight, CheckCircle2, Lock } from 'lucide-react'
import type { AnalyticsData } from './types'

// Overview Card
export function OverviewCard({
  label,
  value,
  subtitle,
  icon: Icon,
  iconColor,
  iconBg,
  highlight = false
}: {
  label: string
  value: string | number
  subtitle: string
  icon: React.ElementType
  iconColor: string
  iconBg: string
  highlight?: boolean
}) {
  return (
    <div className={`bg-card border rounded-xl p-4 ${highlight ? 'border-orange-500/30' : 'border-border'}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-foreground-muted">{label}</span>
        <div className={`w-7 h-7 rounded-lg ${iconBg} flex items-center justify-center`}>
          <Icon size={14} className={iconColor} />
        </div>
      </div>
      <p className="text-2xl font-bold text-foreground">{value}</p>
      <p className="text-xs text-foreground-muted">{subtitle}</p>
    </div>
  )
}

// Monthly View
export function MonthlyView({ data, isPro }: { data: AnalyticsData; isPro: boolean }) {
  if (!isPro) {
    return (
      <div className="flex flex-col items-center justify-center py-10">
        <Lock size={32} className="text-purple-500 mb-3" />
        <p className="font-medium text-foreground">Monthly Analytics</p>
        <p className="text-sm text-foreground-muted mb-4">Upgrade to Pro to unlock</p>
        <Link 
          href="/subscription"
          className="px-4 py-2 bg-purple-500 text-white text-sm font-medium rounded-lg hover:bg-purple-600 transition-colors"
        >
          Upgrade to Pro
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MonthStat label="Completions" value={data.monthlyStats.totalCompletions} />
        <MonthStat label="XP Earned" value={`+${data.monthlyStats.totalXp}`} highlight />
        <MonthStat label="Perfect Days" value={data.monthlyStats.perfectDays} />
        <MonthStat label="Best Day" value={data.monthlyStats.bestDay} />
      </div>
      <div className="pt-4 border-t border-border">
        <div className="flex items-center justify-between">
          <span className="text-sm text-foreground-muted">Daily Average</span>
          <span className="text-lg font-semibold text-foreground">{data.monthlyStats.avgPerDay} completions</span>
        </div>
      </div>
    </div>
  )
}

function MonthStat({ label, value, highlight = false }: { label: string; value: string | number; highlight?: boolean }) {
  return (
    <div className="bg-surface/50 rounded-xl p-3 text-center">
      <p className={`text-xl font-bold ${highlight ? 'text-primary' : 'text-foreground'}`}>{value}</p>
      <p className="text-xs text-foreground-muted">{label}</p>
    </div>
  )
}

// Achievement Row
export function AchievementRow({
  icon: Icon,
  iconColor,
  iconBg,
  title,
  description,
  progress,
  target,
  completed = false
}: {
  icon: React.ElementType
  iconColor: string
  iconBg: string
  title: string
  description: string
  progress: number
  target?: string
  completed?: boolean
}) {
  return (
    <div className="flex items-center gap-3">
      <div className={`w-9 h-9 rounded-lg ${iconBg} flex items-center justify-center flex-shrink-0`}>
        <Icon size={16} className={iconColor} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <p className="text-sm font-medium text-foreground truncate">{title}</p>
          {completed ? (
            <CheckCircle2 size={14} className="text-green-500 flex-shrink-0" />
          ) : target ? (
            <span className="text-xs text-foreground-muted flex-shrink-0">{target}</span>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 bg-surface rounded-full overflow-hidden">
            <div 
              className={`h-full rounded-full transition-all duration-500 ${completed ? 'bg-green-500' : 'bg-primary'}`}
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-xs text-foreground-muted w-8 text-right">{Math.round(progress)}%</span>
        </div>
        <p className="text-xs text-foreground-muted mt-0.5">{description}</p>
      </div>
    </div>
  )
}

// Empty State
export function EmptyState({ 
  icon: Icon, 
  title, 
  description 
}: { 
  icon: React.ElementType
  title: string
  description: string 
}) {
  return (
    <div className="flex flex-col items-center justify-center py-8 text-center">
      <Icon size={32} className="text-foreground-muted mb-2" />
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="text-xs text-foreground-muted">{description}</p>
    </div>
  )
}

// Quick Link
export function QuickLink({
  href,
  icon: Icon,
  title,
  description
}: {
  href: string
  icon: React.ElementType
  title: string
  description: string
}) {
  return (
    <Link 
      href={href}
      className="flex items-center gap-4 p-4 bg-card border border-border rounded-xl hover:border-primary/30 transition-colors group"
    >
      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
        <Icon size={20} className="text-primary" />
      </div>
      <div className="flex-1">
        <p className="font-medium text-foreground group-hover:text-primary transition-colors">{title}</p>
        <p className="text-xs text-foreground-muted">{description}</p>
      </div>
      <ArrowRight size={16} className="text-foreground-muted group-hover:text-primary group-hover:translate-x-1 transition-all" />
    </Link>
  )
}
