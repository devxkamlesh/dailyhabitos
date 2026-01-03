'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import NumberFlow from '@number-flow/react'
import { Target, Clock, CheckCircle, Zap, Layers } from 'lucide-react'
import type { FocusStats } from '../types'

interface FocusRadarProps {
  stats: FocusStats
}

export function FocusRadar({ stats }: FocusRadarProps) {
  const [hoveredAxis, setHoveredAxis] = useState<number | null>(null)
  
  const axes = [
    { label: 'Duration', value: Math.min(100, (stats.avgDuration / 45) * 100), desc: `${stats.avgDuration}m avg`, icon: Clock, tip: 'Average session length', color: 'bg-blue-500', textColor: 'text-blue-500' },
    { label: 'Completion', value: stats.completionRate, desc: `${stats.completionRate}%`, icon: CheckCircle, tip: 'Sessions completed fully', color: 'bg-emerald-500', textColor: 'text-emerald-500' },
    { label: 'Consistency', value: Math.min(100, (stats.sessionsThisWeek / 7) * 100), desc: `${stats.sessionsThisWeek}/week`, icon: Zap, tip: 'Weekly session frequency', color: 'bg-purple-500', textColor: 'text-purple-500' },
    { label: 'Peak Time', value: stats.peakHour >= 6 && stats.peakHour <= 18 ? 80 : 50, desc: `${stats.peakHour}:00`, icon: Target, tip: 'Most productive hour', color: 'bg-amber-500', textColor: 'text-amber-500' },
    { label: 'Depth', value: Math.min(100, (stats.avgDuration / 25) * 80), desc: stats.avgDuration >= 25 ? 'Deep' : 'Light', icon: Layers, tip: 'Focus intensity level', color: 'bg-pink-500', textColor: 'text-pink-500' },
  ]

  const avgScore = Math.round(axes.reduce((sum, a) => sum + a.value, 0) / axes.length)
  const profile = avgScore >= 70 ? { name: 'Deep Diver', emoji: '🎯', color: 'text-purple-500', bg: 'bg-purple-500/10' }
    : avgScore >= 50 ? { name: 'Steady Focuser', emoji: '⚡', color: 'text-blue-500', bg: 'bg-blue-500/10' }
    : avgScore >= 30 ? { name: 'Building Focus', emoji: '🌱', color: 'text-emerald-500', bg: 'bg-emerald-500/10' }
    : { name: 'Getting Started', emoji: '🚀', color: 'text-amber-500', bg: 'bg-amber-500/10' }

  if (stats.totalSessions === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <Target size={48} className="text-foreground-muted mb-3" />
        <p className="font-medium text-foreground">No focus sessions yet</p>
        <p className="text-sm text-foreground-muted">Start a session to see your profile</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <motion.div
            className="w-11 h-11 rounded-xl bg-purple-500/10 flex items-center justify-center"
            whileHover={{ scale: 1.1, rotate: 5 }}
          >
            <Target size={22} className="text-purple-500" />
          </motion.div>
          <div>
            <h3 className="text-lg font-bold text-foreground">Focus Profile</h3>
            <p className="text-xs text-foreground-muted">{stats.totalSessions} sessions analyzed</p>
          </div>
        </div>
        <span className={`px-3 py-1.5 ${profile.bg} ${profile.color} text-xs font-semibold rounded-full`}>
          {profile.emoji} {profile.name}
        </span>
      </div>

      {/* Overall Score Card */}
      <div className="bg-gradient-to-br from-purple-500/10 to-purple-500/5 rounded-2xl p-6 border border-purple-500/20">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-foreground-muted mb-2">Overall Score</p>
            <div className="flex items-baseline gap-2">
              <NumberFlow value={avgScore} className="text-5xl font-bold text-purple-500" />
              <span className="text-2xl text-purple-500/60">/100</span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-foreground-muted mb-2">This Week</p>
            <div className="flex items-baseline gap-1">
              <NumberFlow value={stats.minutesThisWeek} className="text-3xl font-bold text-foreground" />
              <span className="text-sm text-foreground-muted">min</span>
            </div>
          </div>
        </div>
      </div>

      {/* Horizontal Bar Chart */}
      <div className="space-y-4">
        {axes.map((axis, i) => {
          const Icon = axis.icon
          const isHovered = hoveredAxis === i
          
          return (
            <motion.div
              key={axis.label}
              className="relative"
              onMouseEnter={() => setHoveredAxis(i)}
              onMouseLeave={() => setHoveredAxis(null)}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <div className="flex items-center gap-4 mb-2">
                <div className={`w-9 h-9 rounded-lg ${axis.color}/10 flex items-center justify-center flex-shrink-0`}>
                  <Icon size={18} className={axis.textColor} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-foreground">{axis.label}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-foreground-muted">{axis.desc}</span>
                      <NumberFlow 
                        value={Math.round(axis.value)} 
                        className="text-base font-bold text-foreground min-w-[2ch]"
                      />
                    </div>
                  </div>
                  {/* Progress Bar */}
                  <div className="h-2.5 bg-surface rounded-full overflow-hidden">
                    <motion.div 
                      className={`h-full ${axis.color} rounded-full`}
                      initial={{ width: 0 }}
                      animate={{ width: `${axis.value}%` }}
                      transition={{ duration: 0.8, delay: i * 0.05 + 0.2, ease: 'easeOut' }}
                    />
                  </div>
                </div>
              </div>
              
              {/* Tooltip on hover only */}
              {isHovered && (
                <motion.div
                  className="absolute left-12 -top-2 px-3 py-2 bg-card border border-border rounded-lg shadow-xl z-10 whitespace-nowrap"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <p className="text-xs text-foreground-muted">{axis.tip}</p>
                </motion.div>
              )}
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
