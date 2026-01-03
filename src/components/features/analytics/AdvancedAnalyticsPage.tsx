'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import NumberFlow from '@number-flow/react'
import { 
  Target, Flame, Star, Coins, TrendingUp, TrendingDown, 
  Calendar, History, ChevronRight, RefreshCw, Zap,
  BarChart3, Brain, Heart, Activity, Sparkles
} from 'lucide-react'
import { ConsistencyHeatmap } from './charts/ConsistencyHeatmap'
import { MoodJourneyLine } from './charts/MoodJourneyLine'
import { WeeklyRhythm } from './charts/WeeklyRhythm'
import { EnergyTimeline } from './charts/EnergyTimeline'
import { FocusRadar } from './charts/FocusRadar'
import { HabitTrendsChart } from './charts/HabitTrendsChart'
import { InsightList } from './cards/InsightCard'
import type { AdvancedAnalyticsData } from './types'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20, filter: 'blur(8px)' },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: {
      type: 'spring' as const,
      stiffness: 100,
      damping: 15,
    },
  },
}

export function AdvancedAnalyticsPage() {
  const [data, setData] = useState<AdvancedAnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => { fetchData() }, [])

  async function fetchData() {
    setRefreshing(true)
    setLoading(true)
    try {
      const res = await fetch('/api/analytics/advanced')
      const json = await res.json()
      setData(json)
    } catch (error) {
      console.error('Failed to fetch analytics:', error)
    } finally {
      setLoading(false)
      setTimeout(() => setRefreshing(false), 500)
    }
  }

  if (loading) return <AnalyticsSkeleton />
  if (!data) return <ErrorState onRetry={fetchData} />

  const trendUp = data.weeklyTrend >= 0

  return (
    <motion.div 
      className="space-y-6 pb-8"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
            <motion.div
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary/60"
              whileHover={{ scale: 1.1, rotate: 5 }}
              transition={{ type: 'spring', stiffness: 300 }}
            >
              <BarChart3 className="h-5 w-5 text-white" />
            </motion.div>
            Analytics
          </h1>
          <p className="text-sm text-foreground-muted mt-1">Your personal performance dashboard</p>
        </div>
        <motion.button 
          onClick={fetchData}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface hover:bg-surface-secondary transition-all shadow-sm hover:shadow-md"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <RefreshCw size={16} className={`text-foreground-muted ${refreshing ? 'animate-spin' : ''}`} />
          <span className="text-sm font-medium text-foreground">Refresh</span>
        </motion.button>
      </motion.div>

      {/* Stats Grid */}
      <motion.div variants={itemVariants} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          icon={<Target size={20} />} 
          label="Today" 
          value={data.completionRate} 
          sub={`${data.activeHabits} habits`}
          color="blue"
        />
        <StatCard 
          icon={<Flame size={20} />} 
          label="Streak" 
          value={data.currentStreak} 
          sub="days"
          color="orange"
          highlight={data.currentStreak >= 7}
        />
        <StatCard 
          icon={<Star size={20} />} 
          label="Level" 
          value={data.rewards.level} 
          sub={`${data.rewards.xp.toLocaleString()} XP`}
          color="purple"
        />
        <StatCard 
          icon={<Coins size={20} />} 
          label="Coins" 
          value={data.rewards.coins} 
          sub="earned"
          color="amber"
        />
      </motion.div>

      {/* Consistency Score */}
      <motion.div variants={itemVariants}>
        <Card className="relative overflow-hidden">
          <motion.div 
            className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 transition-opacity group-hover:opacity-100"
            initial={false}
          />
          <div className="relative">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <motion.div 
                  className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center"
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  transition={{ type: 'spring', stiffness: 300 }}
                >
                  <Zap size={28} className="text-primary" />
                </motion.div>
                <div>
                  <h2 className="text-xl font-bold text-foreground">Consistency Score</h2>
                  <p className="text-sm text-foreground-muted">Overall performance this week</p>
                </div>
              </div>
              <div className="flex items-center gap-6">
                {/* Mini Sparkline Graph */}
                <ConsistencySparkline data={data.weeklyData} />
                <div className="text-right">
                  <div className="flex items-baseline gap-1">
                    <NumberFlow 
                      value={data.consistencyScore} 
                      className="text-5xl font-bold text-foreground"
                    />
                    <span className="text-2xl text-foreground-muted">%</span>
                  </div>
                  <div className={`flex items-center justify-end gap-1.5 text-sm font-medium mt-1 ${trendUp ? 'text-emerald-500' : 'text-red-500'}`}>
                    {trendUp ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                    <span>{Math.abs(data.weeklyTrend)}% vs last week</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="relative h-4 bg-surface rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-gradient-to-r from-primary to-primary/80 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${data.consistencyScore}%` }}
                transition={{ duration: 1, ease: 'easeOut', delay: 0.3 }}
              />
            </div>
            <div className="flex justify-between mt-2 text-xs font-medium text-foreground-muted">
              <span>Beginner</span>
              <span>Consistent</span>
              <span>Master</span>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Weekly Progress */}
      <motion.div variants={itemVariants}>
        <Card>
          <div className="flex items-center gap-2 mb-6">
            <motion.div
              className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center"
              whileHover={{ scale: 1.1, rotate: 5 }}
            >
              <BarChart3 size={20} className="text-primary" />
            </motion.div>
            <div>
              <h3 className="text-lg font-bold text-foreground">Weekly Progress</h3>
              <p className="text-xs text-foreground-muted">Last 7 days performance</p>
            </div>
          </div>
          <WeeklyBarChart data={data.weeklyData} />
        </Card>
      </motion.div>

      {/* Category Performance & Heatmap - Side by Side */}
      <motion.div variants={itemVariants} className="grid lg:grid-cols-2 gap-4">
        {/* Category Performance */}
        {data.categoryBreakdown.length > 0 && (
          <Card>
            <div className="flex items-center gap-2 mb-6">
              <motion.div
                className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center"
                whileHover={{ scale: 1.1, rotate: 5 }}
              >
                <Activity size={20} className="text-emerald-500" />
              </motion.div>
              <div>
                <h3 className="text-lg font-bold text-foreground">Category Performance</h3>
                <p className="text-xs text-foreground-muted">Completion by category</p>
              </div>
            </div>
            <CategoryDonutChart data={data.categoryBreakdown} />
          </Card>
        )}

        {/* Heatmap */}
        <Card>
          <ConsistencyHeatmap data={data.heatmapData} />
        </Card>
      </motion.div>

      {/* Habit Completion Trends - Full Width */}
      {data.trendData && data.trendData.length > 0 && (
        <motion.div variants={itemVariants}>
          <Card>
            <HabitTrendsChart data={data.trendData} />
          </Card>
        </motion.div>
      )}

      {/* Two Column Layout */}
      <motion.div variants={itemVariants} className="grid lg:grid-cols-2 gap-4">
        {/* Weekly Rhythm */}
        <Card>
          <WeeklyRhythm 
            data={data.weeklyRhythm} 
            powerDays={data.powerDays}
            recoveryDays={data.recoveryDays}
          />
        </Card>

        {/* Focus Radar */}
        <Card>
          <FocusRadar stats={data.focusStats} />
        </Card>
      </motion.div>

      {/* Energy Timeline */}
      <motion.div variants={itemVariants}>
        <Card>
          <EnergyTimeline data={data.energyFlow} peakHours={data.peakEnergyHours} />
        </Card>
      </motion.div>

      {/* Mood Journey */}
      <motion.div variants={itemVariants}>
        <Card>
          <MoodJourneyLine data={data.moodData} trend={data.moodTrend} />
        </Card>
      </motion.div>

      {/* Score Cards */}
      <motion.div variants={itemVariants} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <ScoreCard icon={<BarChart3 size={18} />} label="Consistency" value={data.consistencyScore} color="primary" />
        <ScoreCard icon={<Target size={18} />} label="Focus" value={data.focusScore} color="purple" />
        <ScoreCard icon={<Heart size={18} />} label="Wellness" value={data.wellnessScore} color="emerald" />
        <ScoreCard icon={<TrendingUp size={18} />} label="Growth" value={data.growthVelocity} color={data.growthVelocity >= 0 ? 'emerald' : 'amber'} showSign />
      </motion.div>

      {/* Insights & Streak Watch */}
      <motion.div variants={itemVariants} className="grid lg:grid-cols-2 gap-4">
        {/* Insights */}
        {data.insights.length > 0 && (
          <Card>
            <div className="flex items-center gap-2 mb-4">
              <motion.div
                className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center"
                whileHover={{ scale: 1.1, rotate: 5 }}
              >
                <Brain size={20} className="text-purple-500" />
              </motion.div>
              <div>
                <h3 className="text-lg font-bold text-foreground">Insights</h3>
                <p className="text-xs text-foreground-muted">Personalized recommendations</p>
              </div>
            </div>
            <InsightList insights={data.insights} />
          </Card>
        )}

        {/* Streak Predictions */}
        {data.streakPredictions.length > 0 && (
          <Card>
            <div className="flex items-center gap-2 mb-4">
              <motion.div
                className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center"
                whileHover={{ scale: 1.1, rotate: 5 }}
              >
                <Flame size={20} className="text-orange-500" />
              </motion.div>
              <div>
                <h3 className="text-lg font-bold text-foreground">Streak Watch</h3>
                <p className="text-xs text-foreground-muted">Habits that need attention</p>
              </div>
            </div>
            <StreakWatchChart predictions={data.streakPredictions} />
          </Card>
        )}
      </motion.div>

      {/* Quick Links */}
      <motion.div variants={itemVariants} className="grid grid-cols-2 gap-4">
        <QuickLink href="/history" icon={<History size={20} />} label="Habit History" sub="View detailed logs" />
        <QuickLink href="/calendar" icon={<Calendar size={20} />} label="Calendar View" sub="See habits on calendar" />
      </motion.div>
    </motion.div>
  )
}

// ============================================
// Weekly Bar Chart - FIXED
// ============================================

function WeeklyBarChart({ data }: { data: AdvancedAnalyticsData['weeklyData'] }) {
  const totalCompleted = data.reduce((s, d) => s + d.completed, 0)
  const totalXp = data.reduce((s, d) => s + d.xpEarned, 0)
  const avgRate = Math.round(data.reduce((s, d) => s + d.percentage, 0) / 7)

  return (
    <div>
      {/* Bars */}
      <div className="flex items-end gap-3 h-48 mb-6">
        {data.map((day, i) => {
          const percentage = day.total > 0 ? (day.completed / day.total) * 100 : 0
          const isToday = i === data.length - 1
          const isPerfect = day.completed === day.total && day.total > 0
          
          return (
            <motion.div 
              key={i} 
              className="flex-1 flex flex-col items-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              {/* Percentage label */}
              {percentage > 0 && (
                <motion.span 
                  className={`text-xs font-bold mb-2 ${isPerfect ? 'text-emerald-500' : isToday ? 'text-primary' : 'text-foreground-muted'}`}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.05 + 0.3 }}
                >
                  {Math.round(percentage)}%
                </motion.span>
              )}
              {/* Bar container */}
              <div className="w-full h-32 bg-surface rounded-xl flex items-end justify-center p-1.5 relative group">
                <motion.div 
                  className={`w-full rounded-lg transition-all duration-300 ${
                    isPerfect 
                      ? 'bg-gradient-to-t from-emerald-500 to-emerald-400 shadow-lg shadow-emerald-500/30' 
                      : isToday 
                      ? 'bg-gradient-to-t from-primary to-primary/80 shadow-lg shadow-primary/30' 
                      : percentage > 0 
                      ? 'bg-gradient-to-t from-primary/60 to-primary/40' 
                      : 'bg-surface-secondary'
                  }`}
                  initial={{ height: 0 }}
                  animate={{ height: percentage > 0 ? `${Math.max(percentage, 10)}%` : '4px' }}
                  transition={{ duration: 0.6, delay: i * 0.05 + 0.2, ease: 'easeOut' }}
                />
                {/* Tooltip on hover */}
                <div className="absolute -top-12 left-1/2 -translate-x-1/2 px-3 py-1.5 bg-card border border-border rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                  <p className="text-xs font-medium text-foreground">{day.completed}/{day.total} completed</p>
                </div>
              </div>
              {/* Labels */}
              <span className={`text-sm font-semibold mt-3 ${isToday ? 'text-primary' : 'text-foreground'}`}>
                {day.day}
              </span>
              <span className="text-xs text-foreground-muted">{day.completed}/{day.total}</span>
            </motion.div>
          )
        })}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 pt-5 border-t border-border">
        <motion.div 
          className="text-center"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <NumberFlow value={totalCompleted} className="text-3xl font-bold text-foreground" />
          <p className="text-xs text-foreground-muted mt-1">Completions</p>
        </motion.div>
        <motion.div 
          className="text-center"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <div className="flex items-baseline justify-center gap-0.5">
            <span className="text-xl text-primary font-medium">+</span>
            <NumberFlow value={totalXp} className="text-3xl font-bold text-primary" />
          </div>
          <p className="text-xs text-foreground-muted mt-1">XP Earned</p>
        </motion.div>
        <motion.div 
          className="text-center"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
        >
          <div className="flex items-baseline justify-center gap-0.5">
            <NumberFlow value={avgRate} className="text-3xl font-bold text-foreground" />
            <span className="text-xl text-foreground-muted">%</span>
          </div>
          <p className="text-xs text-foreground-muted mt-1">Avg Rate</p>
        </motion.div>
      </div>
    </div>
  )
}

// ============================================
// Consistency Sparkline - Mini Graph
// ============================================

function ConsistencySparkline({ data }: { data: AdvancedAnalyticsData['weeklyData'] }) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  
  const values = data.map(d => d.total > 0 ? (d.completed / d.total) * 100 : 0)
  const maxVal = Math.max(...values, 100)
  const minVal = Math.min(...values, 0)
  const range = maxVal - minVal || 1
  
  const width = 120
  const height = 48
  const padding = 4
  
  const points = values.map((v, i) => ({
    x: padding + (i / (values.length - 1)) * (width - padding * 2),
    y: height - padding - ((v - minVal) / range) * (height - padding * 2),
    value: Math.round(v),
    day: data[i].day
  }))
  
  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
  
  // Area fill path
  const areaD = `${pathD} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`
  
  const hoveredPoint = hoveredIndex !== null ? points[hoveredIndex] : null

  return (
    <div className="relative">
      {/* Tooltip with fade animation */}
      <div 
        className={`absolute -top-10 z-10 px-2.5 py-1.5 bg-card border border-border rounded-lg shadow-lg whitespace-nowrap transition-all duration-200 ${
          hoveredPoint ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1 pointer-events-none'
        }`}
        style={{ left: hoveredPoint ? hoveredPoint.x - 24 : 0 }}
      >
        <p className="text-xs font-medium text-foreground">{hoveredPoint?.day}: {hoveredPoint?.value}%</p>
      </div>
      
      <svg width={width} height={height} className="overflow-visible">
        {/* Area fill */}
        <path d={areaD} fill="rgb(99, 102, 241)" fillOpacity={0.1} />
        
        {/* Line */}
        <path d={pathD} fill="none" stroke="rgb(99, 102, 241)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        
        {/* Points with hover */}
        {points.map((p, i) => (
          <g key={i}>
            {/* Invisible hit area */}
            <circle 
              cx={p.x} 
              cy={p.y} 
              r="10" 
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
            />
            {/* Visible point */}
            <circle 
              cx={p.x} 
              cy={p.y} 
              r={hoveredIndex === i ? 5 : 3} 
              fill={i === points.length - 1 ? 'rgb(99, 102, 241)' : 'white'}
              stroke="rgb(99, 102, 241)" 
              strokeWidth="2"
              className="transition-all duration-150"
            />
          </g>
        ))}
      </svg>
    </div>
  )
}

// ============================================
// Category Donut Chart
// ============================================

function CategoryDonutChart({ data }: { data: AdvancedAnalyticsData['categoryBreakdown'] }) {
  const colors = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']
  const total = data.reduce((sum, c) => sum + c.totalCompletions, 0) || 1
  
  let currentAngle = -90
  const segments = data.slice(0, 6).map((cat, i) => {
    const percentage = (cat.totalCompletions / total) * 100
    const angle = (percentage / 100) * 360
    const startAngle = currentAngle
    currentAngle += angle
    return { ...cat, percentage, startAngle, angle, color: colors[i % colors.length] }
  })

  const size = 160
  const strokeWidth = 28
  const radius = (size - strokeWidth) / 2
  const center = size / 2

  const createArc = (startAngle: number, endAngle: number) => {
    const start = polarToCartesian(center, center, radius, endAngle)
    const end = polarToCartesian(center, center, radius, startAngle)
    const largeArcFlag = endAngle - startAngle <= 180 ? 0 : 1
    return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`
  }

  const polarToCartesian = (cx: number, cy: number, r: number, angle: number) => {
    const rad = (angle * Math.PI) / 180
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
  }

  const avgRate = data.length > 0 ? Math.round(data.reduce((s, c) => s + c.completionRate, 0) / data.length) : 0

  return (
    <div className="flex items-center gap-8">
      {/* Donut */}
      <div className="relative flex-shrink-0">
        <svg width={size} height={size} className="transform -rotate-90">
          <circle cx={center} cy={center} r={radius} fill="none" stroke="currentColor" strokeOpacity={0.1} strokeWidth={strokeWidth} />
          {segments.map((seg, i) => (
            <path key={i} d={createArc(seg.startAngle, seg.startAngle + Math.max(seg.angle - 2, 0))}
              fill="none" stroke={seg.color} strokeWidth={strokeWidth} strokeLinecap="round" />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold text-foreground">{avgRate}%</span>
          <span className="text-xs text-foreground-muted">avg rate</span>
        </div>
      </div>

      {/* Legend */}
      <div className="flex-1 space-y-3">
        {segments.map((seg, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: seg.color }} />
            <span className="flex-1 text-sm text-foreground capitalize">{seg.category}</span>
            <span className="text-sm font-semibold text-foreground">{seg.completionRate}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ============================================
// UI Components
// ============================================

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-card border border-border rounded-2xl p-5 ${className}`}>
      {children}
    </div>
  )
}

function StatCard({ icon, label, value, sub, color, highlight = false }: { 
  icon: React.ReactNode; label: string; value: string | number; sub: string; color: string; highlight?: boolean 
}) {
  const colors: Record<string, string> = {
    blue: 'text-blue-500 bg-blue-500/10',
    orange: 'text-orange-500 bg-orange-500/10',
    purple: 'text-purple-500 bg-purple-500/10',
    amber: 'text-amber-500 bg-amber-500/10',
  }
  
  return (
    <motion.div 
      className={`relative overflow-hidden bg-card border rounded-2xl p-5 group ${highlight ? 'border-orange-500/40 shadow-lg shadow-orange-500/10' : 'border-border'}`}
      whileHover={{ scale: 1.02, y: -2 }}
      transition={{ type: 'spring', stiffness: 300 }}
    >
      {highlight && (
        <motion.div
          className="absolute inset-0 bg-gradient-to-br from-orange-500/10 to-transparent"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        />
      )}
      <div className="relative">
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm font-medium text-foreground-muted">{label}</span>
          <motion.div 
            className={`w-10 h-10 rounded-xl flex items-center justify-center ${colors[color]}`}
            whileHover={{ scale: 1.1, rotate: 5 }}
            transition={{ type: 'spring', stiffness: 300 }}
          >
            {icon}
          </motion.div>
        </div>
        <div className="flex items-baseline gap-1">
          <NumberFlow 
            value={typeof value === 'number' ? value : parseInt(value) || 0} 
            className="text-3xl font-bold text-foreground"
          />
          {typeof value === 'string' && value.includes('%') && (
            <span className="text-xl text-foreground-muted">%</span>
          )}
        </div>
        <p className="text-xs text-foreground-muted mt-1">{sub}</p>
      </div>
      {highlight && (
        <motion.div
          className="absolute top-2 right-2"
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: 0.2, type: 'spring' }}
        >
          <Sparkles className="h-4 w-4 text-orange-500" />
        </motion.div>
      )}
    </motion.div>
  )
}

function ScoreCard({ icon, label, value, color, showSign = false }: { 
  icon: React.ReactNode; label: string; value: number; color: string; showSign?: boolean 
}) {
  const colors: Record<string, string> = {
    primary: 'text-primary bg-primary/10',
    purple: 'text-purple-500 bg-purple-500/10',
    emerald: 'text-emerald-500 bg-emerald-500/10',
    amber: 'text-amber-500 bg-amber-500/10',
  }
  const textColors: Record<string, string> = {
    primary: 'text-primary',
    purple: 'text-purple-500',
    emerald: 'text-emerald-500',
    amber: 'text-amber-500',
  }
  const bgColors: Record<string, string> = {
    primary: 'bg-primary',
    purple: 'bg-purple-500',
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
  }
  
  return (
    <motion.div 
      className="bg-card border border-border rounded-2xl p-5 group"
      whileHover={{ scale: 1.02, y: -2 }}
      transition={{ type: 'spring', stiffness: 300 }}
    >
      <div className="flex items-center gap-2 mb-3">
        <motion.div 
          className={`w-9 h-9 rounded-xl flex items-center justify-center ${colors[color]}`}
          whileHover={{ scale: 1.1, rotate: 5 }}
        >
          {icon}
        </motion.div>
        <span className="text-sm font-medium text-foreground-muted">{label}</span>
      </div>
      <div className="flex items-baseline gap-1 mb-3">
        <NumberFlow 
          value={value} 
          className={`text-3xl font-bold ${textColors[color]}`}
        />
        {showSign && value > 0 && <span className={`text-xl ${textColors[color]}`}>+</span>}
      </div>
      <div className="h-2 bg-surface rounded-full overflow-hidden">
        <motion.div 
          className={`h-full rounded-full ${bgColors[color]}`}
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(Math.abs(value), 100)}%` }}
          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
        />
      </div>
    </motion.div>
  )
}

function StreakWatchChart({ predictions }: { predictions: AdvancedAnalyticsData['streakPredictions'] }) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  
  const maxRisk = Math.max(...predictions.map(p => p.breakProbability), 100)
  const sortedPredictions = [...predictions].sort((a, b) => b.breakProbability - a.breakProbability)
  
  const getColor = (risk: 'high' | 'medium' | 'low') => {
    return { high: '#ef4444', medium: '#f59e0b', low: '#10b981' }[risk]
  }

  return (
    <div className="space-y-4">
      {/* Visual Bar Chart */}
      <div className="space-y-3">
        {sortedPredictions.slice(0, 5).map((pred, i) => {
          const isHovered = hoveredIndex === i
          const color = getColor(pred.riskLevel)
          const width = (pred.breakProbability / maxRisk) * 100
          
          return (
            <div 
              key={pred.habitId}
              className={`relative cursor-pointer transition-all duration-150 ${isHovered ? 'scale-[1.02]' : ''}`}
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {/* Tooltip with fade animation */}
              <div className={`absolute -top-10 left-1/2 -translate-x-1/2 z-10 px-3 py-2 bg-card border border-border rounded-lg shadow-lg whitespace-nowrap transition-all duration-200 ${
                isHovered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1 pointer-events-none'
              }`}>
                <p className="text-xs font-medium text-foreground">{pred.habitName}</p>
                <p className="text-xs text-foreground-muted">{pred.currentStreak} day streak • {pred.breakProbability}% risk</p>
              </div>
              
              {/* Bar container */}
              <div className="flex items-center gap-3">
                <div className="w-20 truncate">
                  <p className={`text-sm font-medium truncate transition-colors ${isHovered ? 'text-foreground' : 'text-foreground-muted'}`}>
                    {pred.habitName}
                  </p>
                </div>
                <div className="flex-1 h-8 bg-surface rounded-lg overflow-hidden relative">
                  <div 
                    className="h-full rounded-lg transition-all duration-300 flex items-center justify-end pr-2"
                    style={{ 
                      width: `${Math.max(width, 15)}%`,
                      backgroundColor: `${color}20`,
                      borderLeft: `3px solid ${color}`
                    }}
                  >
                    <span className="text-xs font-bold" style={{ color }}>{pred.breakProbability}%</span>
                  </div>
                  {/* Streak indicator */}
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    <Flame size={12} className="text-orange-500" />
                    <span className="text-xs text-foreground-muted">{pred.currentStreak}d</span>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
      
      {/* Risk Legend */}
      <div className="flex items-center justify-center gap-4 pt-2 border-t border-border">
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
          <span className="text-xs text-foreground-muted">High</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
          <span className="text-xs text-foreground-muted">Medium</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          <span className="text-xs text-foreground-muted">Low</span>
        </div>
      </div>
    </div>
  )
}

function QuickLink({ href, icon, label, sub }: { href: string; icon: React.ReactNode; label: string; sub: string }) {
  return (
    <Link href={href}>
      <motion.div 
        className="flex items-center gap-4 p-5 bg-card border border-border rounded-2xl group"
        whileHover={{ scale: 1.02, borderColor: 'rgb(99, 102, 241, 0.3)' }}
        transition={{ type: 'spring', stiffness: 300 }}
      >
        <motion.div 
          className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary"
          whileHover={{ scale: 1.1, rotate: 5 }}
        >
          {icon}
        </motion.div>
        <div className="flex-1">
          <p className="font-semibold text-foreground group-hover:text-primary transition-colors">{label}</p>
          <p className="text-xs text-foreground-muted">{sub}</p>
        </div>
        <ChevronRight size={20} className="text-foreground-muted group-hover:text-primary transition-colors" />
      </motion.div>
    </Link>
  )
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <motion.div 
      className="flex flex-col items-center justify-center py-20"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
    >
      <motion.div
        className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center mb-6"
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ delay: 0.1, type: 'spring' }}
      >
        <BarChart3 size={40} className="text-red-500" />
      </motion.div>
      <h3 className="text-xl font-bold text-foreground mb-2">Unable to load analytics</h3>
      <p className="text-sm text-foreground-muted mb-6">Please try again or check your connection</p>
      <motion.button 
        onClick={onRetry} 
        className="px-6 py-3 bg-primary text-white font-semibold rounded-xl shadow-lg shadow-primary/20"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        Try Again
      </motion.button>
    </motion.div>
  )
}

function AnalyticsSkeleton() {
  return (
    <div className="space-y-6 pb-8">
      {/* Header Skeleton */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-10 w-48 bg-surface rounded-xl animate-pulse" />
          <div className="h-4 w-64 bg-surface rounded-lg animate-pulse" />
        </div>
        <div className="h-10 w-24 bg-surface rounded-xl animate-pulse" />
      </div>

      {/* Stats Grid Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-32 bg-surface rounded-2xl animate-pulse" />
        ))}
      </div>

      {/* Consistency Score Skeleton */}
      <div className="h-40 bg-surface rounded-2xl animate-pulse" />

      {/* Weekly Progress Skeleton */}
      <div className="h-64 bg-surface rounded-2xl animate-pulse" />

      {/* Category Performance Skeleton */}
      <div className="h-56 bg-surface rounded-2xl animate-pulse" />

      {/* Heatmap Skeleton */}
      <div className="h-48 bg-surface rounded-2xl animate-pulse" />

      {/* Two Column Skeleton */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="h-64 bg-surface rounded-2xl animate-pulse" />
        <div className="h-64 bg-surface rounded-2xl animate-pulse" />
      </div>
    </div>
  )
}
