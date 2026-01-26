'use client'

import { useState, useEffect } from 'react'
import { 
  Users, TrendingUp, TrendingDown, UserPlus, UserMinus, Crown, 
  Flame, Activity, DollarSign, BarChart3, PieChart, Calendar,
  ArrowUpRight, ArrowDownRight, Minus
} from 'lucide-react'

interface AnalyticsData {
  userGrowth: {
    total: number
    thisWeek: number
    lastWeek: number
    thisMonth: number
    lastMonth: number
    growthPercent: number
  }
  planDistribution: {
    free: number
    pro: number
    premium: number
  }
  activityBreakdown: {
    active_7d: number
    active_30d: number
    dormant: number
    churned: number
  }
  streakStats: {
    avgStreak: number
    maxStreak: number
    usersWithStreak: number
  }
  revenue: {
    mrr: number
    mrrGrowth: number
  }
}

interface UserHubAnalyticsProps {
  stats: {
    total: number
    byPlan: { free: number; pro: number; premium: number }
    byActivity: { active_7d: number; active_30d: number; dormant: number; churned: number; never: number }
    byStreak: { on_fire: number; building: number; lost: number; never: number }
    banned: number
  } | null
}

export function UserHubAnalytics({ stats }: UserHubAnalyticsProps) {
  const [expanded, setExpanded] = useState(false)
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (expanded && !analytics) {
      fetchAnalytics()
    }
  }, [expanded])

  const fetchAnalytics = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/user-hub/analytics')
      const data = await res.json()
      if (data.success) {
        setAnalytics(data.data)
      }
    } catch (error) {
      console.error('Failed to fetch analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  if (!stats) return null

  // Calculate percentages for plan distribution
  const totalUsers = stats.total || 1
  const planPercents = {
    free: Math.round((stats.byPlan.free / totalUsers) * 100),
    pro: Math.round((stats.byPlan.pro / totalUsers) * 100),
    premium: Math.round((stats.byPlan.premium / totalUsers) * 100),
  }

  // Calculate activity percentages
  const activeUsers = stats.byActivity.active_7d + stats.byActivity.active_30d
  const inactiveUsers = stats.byActivity.dormant + stats.byActivity.churned + stats.byActivity.never
  const activePercent = Math.round((activeUsers / totalUsers) * 100)

  // Streak users
  const usersWithStreak = stats.byStreak.on_fire + stats.byStreak.building
  const streakPercent = Math.round((usersWithStreak / totalUsers) * 100)

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      {/* Collapsed View - Key Metrics */}
      <div className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            Analytics Overview
          </h3>
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-xs text-primary hover:underline"
          >
            {expanded ? 'Collapse' : 'Expand'}
          </button>
        </div>

        {/* Key Metrics Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          <MetricCard
            icon={Users}
            label="Total Users"
            value={stats.total}
            color="text-foreground"
          />
          <MetricCard
            icon={Activity}
            label="Active Rate"
            value={`${activePercent}%`}
            subValue={`${activeUsers} users`}
            color="text-green-400"
            trend={activePercent > 50 ? 'up' : activePercent < 30 ? 'down' : 'neutral'}
          />
          <MetricCard
            icon={Crown}
            label="Paid Users"
            value={stats.byPlan.pro + stats.byPlan.premium}
            subValue={`${Math.round(((stats.byPlan.pro + stats.byPlan.premium) / totalUsers) * 100)}%`}
            color="text-amber-400"
          />
          <MetricCard
            icon={Flame}
            label="On Streak"
            value={usersWithStreak}
            subValue={`${streakPercent}%`}
            color="text-orange-400"
          />
          <MetricCard
            icon={UserMinus}
            label="Churned"
            value={stats.byActivity.churned}
            subValue={`${Math.round((stats.byActivity.churned / totalUsers) * 100)}%`}
            color="text-red-400"
            trend="down"
          />
          <MetricCard
            icon={TrendingUp}
            label="Conversion"
            value={`${Math.round(((stats.byPlan.pro + stats.byPlan.premium) / stats.byPlan.free) * 100)}%`}
            subValue="Free → Paid"
            color="text-blue-400"
          />
        </div>
      </div>

      {/* Expanded View - Detailed Charts */}
      {expanded && (
        <div className="border-t border-border p-4 bg-surface/50">
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Plan Distribution */}
              <ChartCard title="Plan Distribution">
                <div className="space-y-3">
                  <ProgressBar label="Free" value={stats.byPlan.free} total={totalUsers} color="bg-zinc-500" />
                  <ProgressBar label="Pro" value={stats.byPlan.pro} total={totalUsers} color="bg-blue-500" />
                  <ProgressBar label="Premium" value={stats.byPlan.premium} total={totalUsers} color="bg-amber-500" />
                </div>
              </ChartCard>

              {/* Activity Breakdown */}
              <ChartCard title="Activity Status">
                <div className="space-y-3">
                  <ProgressBar label="Active (7d)" value={stats.byActivity.active_7d} total={totalUsers} color="bg-green-500" />
                  <ProgressBar label="Active (30d)" value={stats.byActivity.active_30d} total={totalUsers} color="bg-blue-500" />
                  <ProgressBar label="Dormant" value={stats.byActivity.dormant} total={totalUsers} color="bg-yellow-500" />
                  <ProgressBar label="Churned" value={stats.byActivity.churned} total={totalUsers} color="bg-red-500" />
                </div>
              </ChartCard>

              {/* Streak Distribution */}
              <ChartCard title="Streak Status">
                <div className="space-y-3">
                  <ProgressBar label="🔥 On Fire (7+)" value={stats.byStreak.on_fire} total={totalUsers} color="bg-orange-500" />
                  <ProgressBar label="📈 Building" value={stats.byStreak.building} total={totalUsers} color="bg-green-500" />
                  <ProgressBar label="⚠️ Lost" value={stats.byStreak.lost} total={totalUsers} color="bg-yellow-500" />
                  <ProgressBar label="Never Started" value={stats.byStreak.never} total={totalUsers} color="bg-zinc-500" />
                </div>
              </ChartCard>

              {/* Funnel */}
              <ChartCard title="Conversion Funnel">
                <div className="space-y-2">
                  <FunnelStep label="Total Users" value={stats.total} percent={100} />
                  <FunnelStep label="Active Users" value={activeUsers} percent={activePercent} />
                  <FunnelStep label="With Streak" value={usersWithStreak} percent={streakPercent} />
                  <FunnelStep label="Paid Users" value={stats.byPlan.pro + stats.byPlan.premium} percent={Math.round(((stats.byPlan.pro + stats.byPlan.premium) / totalUsers) * 100)} />
                </div>
              </ChartCard>

              {/* Health Score */}
              <ChartCard title="User Health Score">
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="relative inline-flex">
                      <svg className="w-24 h-24 transform -rotate-90">
                        <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="none" className="text-surface" />
                        <circle 
                          cx="48" cy="48" r="40" 
                          stroke="currentColor" 
                          strokeWidth="8" 
                          fill="none" 
                          strokeDasharray={`${activePercent * 2.51} 251`}
                          className={activePercent > 60 ? 'text-green-500' : activePercent > 40 ? 'text-yellow-500' : 'text-red-500'}
                        />
                      </svg>
                      <span className="absolute inset-0 flex items-center justify-center text-2xl font-bold">
                        {activePercent}%
                      </span>
                    </div>
                    <p className="text-sm text-foreground-muted mt-2">Active User Rate</p>
                  </div>
                </div>
              </ChartCard>

              {/* Quick Insights */}
              <ChartCard title="Quick Insights">
                <div className="space-y-2 text-sm">
                  <InsightRow 
                    positive={stats.byActivity.active_7d > stats.byActivity.churned}
                    text={`${stats.byActivity.active_7d} users active this week`}
                  />
                  <InsightRow 
                    positive={stats.byStreak.on_fire > 0}
                    text={`${stats.byStreak.on_fire} users on fire (7+ day streak)`}
                  />
                  <InsightRow 
                    positive={stats.byPlan.premium > 0}
                    text={`${stats.byPlan.premium} premium subscribers`}
                  />
                  <InsightRow 
                    positive={stats.byActivity.dormant < stats.byActivity.active_7d}
                    text={`${stats.byActivity.dormant} dormant users to re-engage`}
                  />
                  <InsightRow 
                    positive={stats.banned === 0}
                    text={`${stats.banned} banned users`}
                  />
                </div>
              </ChartCard>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// Metric Card Component
function MetricCard({ icon: Icon, label, value, subValue, color, trend }: {
  icon: any
  label: string
  value: string | number
  subValue?: string
  color: string
  trend?: 'up' | 'down' | 'neutral'
}) {
  return (
    <div className="p-3 rounded-lg bg-surface">
      <div className="flex items-center justify-between mb-1">
        <Icon className={`h-4 w-4 ${color}`} />
        {trend && (
          <span className={trend === 'up' ? 'text-green-400' : trend === 'down' ? 'text-red-400' : 'text-foreground-muted'}>
            {trend === 'up' ? <ArrowUpRight className="h-3 w-3" /> : trend === 'down' ? <ArrowDownRight className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
          </span>
        )}
      </div>
      <p className="text-lg font-bold">{typeof value === 'number' ? value.toLocaleString() : value}</p>
      <p className="text-xs text-foreground-muted">{label}</p>
      {subValue && <p className="text-[10px] text-foreground-muted/70">{subValue}</p>}
    </div>
  )
}

// Chart Card Component
function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="p-4 rounded-lg bg-card border border-border">
      <h4 className="text-sm font-semibold mb-3">{title}</h4>
      {children}
    </div>
  )
}

// Progress Bar Component
function ProgressBar({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const percent = Math.round((value / total) * 100)
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="text-foreground-muted">{label}</span>
        <span className="font-medium">{value.toLocaleString()} ({percent}%)</span>
      </div>
      <div className="h-2 rounded-full bg-surface overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

// Funnel Step Component
function FunnelStep({ label, value, percent }: { label: string; value: number; percent: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1">
        <div 
          className="h-8 rounded bg-primary/20 flex items-center px-3"
          style={{ width: `${Math.max(percent, 20)}%` }}
        >
          <span className="text-xs font-medium truncate">{label}</span>
        </div>
      </div>
      <span className="text-xs font-medium w-16 text-right">{value.toLocaleString()}</span>
    </div>
  )
}

// Insight Row Component
function InsightRow({ positive, text }: { positive: boolean; text: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className={`h-2 w-2 rounded-full ${positive ? 'bg-green-500' : 'bg-yellow-500'}`} />
      <span className="text-foreground-muted">{text}</span>
    </div>
  )
}
