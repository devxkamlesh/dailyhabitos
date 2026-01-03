'use client'

import { motion } from 'framer-motion'
import NumberFlow from '@number-flow/react'
import { TrendingUp, Target, Award } from 'lucide-react'
import { ComposedChart, Line, Area, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Scatter } from 'recharts'

interface TrendData {
  label: string
  totalHabits: number
  completed: number
  completionRate: number
  xpEarned: number
  hasMilestone?: boolean
}

interface HabitTrendsChartProps {
  data: TrendData[]
  title?: string
  period?: string
}

export function HabitTrendsChart({ 
  data = [], 
  title = "Habit Completion Trends",
  period = "Last 7 Days"
}: HabitTrendsChartProps) {
  // Handle empty data
  if (!data || data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <TrendingUp size={48} className="text-foreground-muted mb-3" />
        <p className="font-medium text-foreground">No trend data available</p>
        <p className="text-sm text-foreground-muted">Complete more habits to see your trends</p>
      </div>
    )
  }

  // Calculate totals
  const totalCompleted = data.reduce((sum, d) => sum + d.completed, 0)
  const totalXp = data.reduce((sum, d) => sum + d.xpEarned, 0)
  const avgRate = Math.round(data.reduce((sum, d) => sum + d.completionRate, 0) / data.length)

  // Custom tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="bg-card border border-border rounded-xl shadow-xl p-4 min-w-[200px]">
          <p className="text-sm font-bold text-foreground mb-2">{data.label}</p>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Target size={12} className="text-primary" />
                <span className="text-xs text-foreground-muted">Completed</span>
              </div>
              <span className="text-sm font-bold text-foreground">
                {data.completed}/{data.totalHabits}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-xs text-foreground-muted">Rate</span>
              </div>
              <span className="text-sm font-bold text-emerald-500">{data.completionRate}%</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-amber-500" />
                <span className="text-xs text-foreground-muted">XP</span>
              </div>
              <span className="text-sm font-bold text-amber-500">{data.xpEarned}</span>
            </div>
            {data.hasMilestone && (
              <div className="flex items-center gap-2 pt-1.5 border-t border-border">
                <Award size={12} className="text-yellow-500" />
                <span className="text-xs text-yellow-500 font-medium">Perfect Day!</span>
              </div>
            )}
          </div>
        </div>
      )
    }
    return null
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <motion.div
            className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center"
            whileHover={{ scale: 1.1, rotate: 5 }}
          >
            <TrendingUp size={22} className="text-primary" />
          </motion.div>
          <div>
            <h3 className="text-lg font-bold text-foreground">{title}</h3>
            <p className="text-xs text-foreground-muted">{period}</p>
          </div>
        </div>

        {/* Stats Summary */}
        <div className="flex items-center gap-6">
          <div className="text-right">
            <p className="text-xs text-foreground-muted">Completed</p>
            <NumberFlow value={totalCompleted} className="text-2xl font-bold text-primary" />
          </div>
          <div className="text-right">
            <p className="text-xs text-foreground-muted">Avg Rate</p>
            <div className="flex items-baseline gap-0.5">
              <NumberFlow value={avgRate} className="text-2xl font-bold text-emerald-500" />
              <span className="text-sm text-foreground-muted">%</span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-foreground-muted">Total XP</p>
            <NumberFlow value={totalXp} className="text-2xl font-bold text-amber-500" />
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-surface rounded-2xl p-6 border border-border">
        <ResponsiveContainer width="100%" height={350}>
          <ComposedChart
            data={data}
            margin={{ top: 20, right: 20, bottom: 20, left: 0 }}
          >
            <defs>
              <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgb(99, 102, 241)" stopOpacity={0.2} />
                <stop offset="100%" stopColor="rgb(99, 102, 241)" stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.1} />
            <XAxis 
              dataKey="label" 
              stroke="currentColor" 
              strokeOpacity={0.5}
              style={{ fontSize: '12px' }}
            />
            <YAxis 
              stroke="currentColor" 
              strokeOpacity={0.5}
              style={{ fontSize: '12px' }}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(99, 102, 241, 0.1)' }} />
            <Legend 
              wrapperStyle={{ fontSize: '12px', paddingTop: '20px' }}
              iconType="circle"
            />
            
            {/* Background area - Total possible habits */}
            <Area 
              type="monotone" 
              dataKey="totalHabits" 
              fill="url(#areaGradient)" 
              stroke="rgb(99, 102, 241)" 
              strokeWidth={0}
              name="Total Habits"
              animationDuration={800}
            />
            
            {/* Bars - Completed habits */}
            <Bar 
              dataKey="completed" 
              fill="rgb(99, 102, 241)" 
              fillOpacity={0.8}
              radius={[4, 4, 0, 0]}
              name="Completed"
              animationDuration={800}
            />
            
            {/* Line 1 - Completion rate */}
            <Line 
              type="monotone" 
              dataKey="completionRate" 
              stroke="rgb(16, 185, 129)" 
              strokeWidth={2.5}
              dot={{ fill: 'rgb(16, 185, 129)', r: 4 }}
              activeDot={{ r: 6 }}
              name="Completion Rate (%)"
              animationDuration={1000}
            />
            
            {/* Line 2 - XP earned */}
            <Line 
              type="monotone" 
              dataKey="xpEarned" 
              stroke="rgb(245, 158, 11)" 
              strokeWidth={2.5}
              dot={{ fill: 'rgb(245, 158, 11)', r: 4 }}
              activeDot={{ r: 6 }}
              name="XP Earned"
              animationDuration={1200}
            />
            
            {/* Scatter - Milestones */}
            <Scatter 
              dataKey={(entry: TrendData) => entry.hasMilestone ? entry.completed : null}
              fill="rgb(234, 179, 8)"
              shape="star"
              name="Perfect Day"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-6 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-8 h-3 bg-primary/60 rounded" />
          <span className="text-xs text-foreground-muted">Completed Habits</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-0.5 bg-emerald-500 rounded" />
          <span className="text-xs text-foreground-muted">Completion Rate</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-0.5 bg-amber-500 rounded" />
          <span className="text-xs text-foreground-muted">XP Earned</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-primary/20 rounded" />
          <span className="text-xs text-foreground-muted">Total Habits (Area)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-yellow-500 rounded-full" />
          <span className="text-xs text-foreground-muted">Perfect Day</span>
        </div>
      </div>
    </div>
  )
}
