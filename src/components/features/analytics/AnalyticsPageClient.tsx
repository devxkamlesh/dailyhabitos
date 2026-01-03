'use client'

import { useState } from 'react'
import Link from 'next/link'
import { 
  History, TrendingUp, TrendingDown, Target, Flame, Trophy, Calendar,
  Star, Crown, CheckCircle2, Award, Sparkles, ChevronRight, BarChart3, Coins
} from 'lucide-react'
import { OverviewCard, MonthlyView, AchievementRow, EmptyState, QuickLink } from './AnalyticsCards'
import { AnalyticsData, CATEGORY_CONFIG } from './types'

interface AnalyticsPageClientProps {
  initialData: AnalyticsData
}

export function AnalyticsPageClient({ initialData }: AnalyticsPageClientProps) {
  const [data] = useState<AnalyticsData>(initialData)
  const [activeTab, setActiveTab] = useState<'week' | 'month'>('week')
  const isPro = data.plan === 'pro' || data.plan === 'premium'

  // Calculations
  const weekTotalCompletions = data.weeklyData.reduce((sum, d) => sum + d.completed, 0)
  const weekTotalXp = data.weeklyData.reduce((sum, d) => sum + d.xpEarned, 0)
  const weekAvgCompletion = Math.round(data.weeklyData.reduce((sum, d) => sum + d.percentage, 0) / 7)
  
  const last3Avg = data.weeklyData.slice(-3).reduce((sum, d) => sum + d.percentage, 0) / 3
  const prev3Avg = data.weeklyData.slice(-6, -3).reduce((sum, d) => sum + d.percentage, 0) / 3
  const trend = last3Avg - prev3Avg
  const trendUp = trend >= 0

  const consistencyScore = Math.min(100, Math.round(
    (data.currentStreak * 2 + weekAvgCompletion + (data.monthlyStats.perfectDays * 3)) / 3
  ))

  const bestCategory = data.categoryBreakdown.length > 0 
    ? data.categoryBreakdown.reduce((best, cat) => cat.completionRate > best.completionRate ? cat : best)
    : null

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Analytics</h1>
          <p className="text-sm text-foreground-muted mt-0.5">Your habit insights</p>
        </div>
        <span className={`px-3 py-1.5 rounded-full text-xs font-medium ${
          data.plan === 'premium' ? 'bg-amber-500/10 text-amber-500' : 
          isPro ? 'bg-purple-500/10 text-purple-500' : 'bg-foreground/5 text-foreground-muted'
        }`}>
          {data.plan.charAt(0).toUpperCase() + data.plan.slice(1)}
        </span>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <OverviewCard label="Today" value={`${data.completionRate}%`} subtitle={`${data.activeHabits} habits`} icon={Target} iconColor="text-blue-500" iconBg="bg-blue-500/10" />
        <OverviewCard label="Streak" value={data.currentStreak} subtitle="days" icon={Flame} iconColor="text-orange-500" iconBg="bg-orange-500/10" highlight={data.currentStreak >= 7} />
        <OverviewCard label="Level" value={data.rewards.level} subtitle={`${data.rewards.xp.toLocaleString()} XP`} icon={Star} iconColor="text-purple-500" iconBg="bg-purple-500/10" />
        <OverviewCard label="Coins" value={data.rewards.coins.toLocaleString()} subtitle="earned" icon={Coins} iconColor="text-amber-500" iconBg="bg-amber-500/10" />
      </div>

      {/* Consistency Score */}
      <div className="bg-card border border-border rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Sparkles size={20} className="text-primary" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">Consistency Score</h2>
              <p className="text-xs text-foreground-muted">Based on streaks and completion rate</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold text-foreground">{consistencyScore}</p>
            <div className={`flex items-center gap-1 text-xs ${trendUp ? 'text-green-500' : 'text-red-500'}`}>
              {trendUp ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              <span>{Math.abs(Math.round(trend))}% vs last week</span>
            </div>
          </div>
        </div>
        <div className="h-2 bg-surface rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full transition-all duration-700" style={{ width: `${consistencyScore}%` }} />
        </div>
        <div className="flex justify-between mt-2 text-xs text-foreground-muted">
          <span>Beginner</span><span>Consistent</span><span>Master</span>
        </div>
      </div>

      {/* Weekly Chart */}
      <div className="bg-card border border-border rounded-2xl p-5">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold text-foreground">Weekly Progress</h2>
          <div className="flex bg-surface rounded-lg p-0.5">
            {['week', 'month'].map((tab) => (
              <button key={tab} onClick={() => setActiveTab(tab as 'week' | 'month')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${activeTab === tab ? 'bg-card text-foreground shadow-sm' : 'text-foreground-muted'}`}>
                {tab === 'week' ? 'This Week' : 'Month'}
              </button>
            ))}
          </div>
        </div>

        {activeTab === 'week' ? (
          <>
            <div className="flex items-end justify-between gap-2 h-40 mb-4">
              {data.weeklyData.map((day, i) => {
                const height = day.total > 0 ? Math.max(8, (day.completed / day.total) * 100) : 8
                const isToday = i === data.weeklyData.length - 1
                const isPerfect = day.completed === day.total && day.total > 0
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2">
                    <div className="relative w-full h-full flex items-end justify-center">
                      <div className={`w-full max-w-[40px] rounded-lg ${isPerfect ? 'bg-green-500' : isToday ? 'bg-primary' : 'bg-primary/60'}`} style={{ height: `${height}%` }} />
                      {isPerfect && <div className="absolute -top-1 left-1/2 -translate-x-1/2"><CheckCircle2 size={14} className="text-green-500" /></div>}
                    </div>
                    <div className="text-center">
                      <p className={`text-xs font-medium ${isToday ? 'text-primary' : 'text-foreground-muted'}`}>{day.day}</p>
                      <p className="text-[10px] text-foreground-muted">{day.completed}/{day.total}</p>
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-border">
              <div className="text-center"><p className="text-xl font-bold text-foreground">{weekTotalCompletions}</p><p className="text-xs text-foreground-muted">Completions</p></div>
              <div className="text-center"><p className="text-xl font-bold text-primary">+{weekTotalXp}</p><p className="text-xs text-foreground-muted">XP Earned</p></div>
              <div className="text-center"><p className="text-xl font-bold text-foreground">{weekAvgCompletion}%</p><p className="text-xs text-foreground-muted">Avg Rate</p></div>
            </div>
          </>
        ) : (
          <MonthlyView data={data} isPro={isPro} />
        )}
      </div>

      {/* Two Column Grid */}
      <div className="grid lg:grid-cols-2 gap-4">
        {/* Category Performance */}
        <div className="bg-card border border-border rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-foreground">By Category</h2>
            {bestCategory && <span className="text-xs text-foreground-muted">Best: <span className="text-foreground">{bestCategory.category}</span></span>}
          </div>
          {data.categoryBreakdown.length > 0 ? (
            <div className="space-y-3">
              {data.categoryBreakdown.map((cat) => {
                const config = CATEGORY_CONFIG[cat.category] || CATEGORY_CONFIG.other
                return (
                  <div key={cat.category}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2"><span>{config.icon}</span><span className="text-sm text-foreground capitalize">{cat.category}</span></div>
                      <div className="flex items-center gap-2"><span className="text-sm font-medium text-foreground">{cat.completionRate}%</span><span className="text-xs text-foreground-muted">({cat.count})</span></div>
                    </div>
                    <div className="h-1.5 bg-surface rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${config.bg}`} style={{ width: `${cat.completionRate}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <EmptyState icon={BarChart3} title="No data yet" description="Complete habits to see category breakdown" />
          )}
        </div>

        {/* Achievements */}
        <div className="bg-card border border-border rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-foreground">Achievements</h2>
            <Link href="/achievements" className="text-xs text-primary flex items-center gap-1">View all <ChevronRight size={14} /></Link>
          </div>
          <div className="space-y-3">
            <AchievementRow icon={Flame} iconColor="text-orange-500" iconBg="bg-orange-500/10" title="Streak Master" description={`${data.currentStreak} day streak`} progress={Math.min(100, (data.currentStreak / 30) * 100)} target="30 days" />
            <AchievementRow icon={Trophy} iconColor="text-amber-500" iconBg="bg-amber-500/10" title="Best Streak" description={`${data.longestStreak} days record`} progress={100} completed />
            <AchievementRow icon={Star} iconColor="text-purple-500" iconBg="bg-purple-500/10" title="Level Up" description={`Level ${data.rewards.level}`} progress={Math.min(100, (data.rewards.xp % 1000) / 10)} target="Next level" />
            <AchievementRow icon={Award} iconColor="text-green-500" iconBg="bg-green-500/10" title="Perfect Days" description={`${data.monthlyStats.perfectDays} this month`} progress={Math.min(100, (data.monthlyStats.perfectDays / 10) * 100)} target="10 days" />
          </div>
        </div>
      </div>

      {/* Pro Upsell */}
      {!isPro && (
        <div className="bg-purple-500/5 border border-purple-500/20 rounded-2xl p-5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center"><Crown size={24} className="text-purple-500" /></div>
            <div className="flex-1">
              <h3 className="font-semibold text-foreground">Unlock Pro Analytics</h3>
              <p className="text-sm text-foreground-muted">Get monthly insights, trends, and detailed reports</p>
            </div>
            <Link href="/subscription" className="px-4 py-2 bg-purple-500 text-white text-sm font-medium rounded-lg hover:bg-purple-600 transition-colors">Upgrade</Link>
          </div>
        </div>
      )}

      {/* Quick Links */}
      <div className="grid sm:grid-cols-2 gap-3">
        <QuickLink href="/history" icon={History} title="Habit History" description="View detailed completion logs" />
        <QuickLink href="/calendar" icon={Calendar} title="Calendar View" description="See habits on calendar" />
      </div>
    </div>
  )
}
