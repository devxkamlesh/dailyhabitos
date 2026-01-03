'use client'

import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface ScoreCardProps {
  label: string
  score: number
  maxScore?: number
  trend?: number
  icon: string
  description?: string
  color?: 'primary' | 'green' | 'amber' | 'purple' | 'blue'
}

const colorConfig = {
  primary: { text: 'text-primary', bg: 'bg-primary', light: 'bg-primary/10' },
  green: { text: 'text-emerald-500', bg: 'bg-emerald-500', light: 'bg-emerald-500/10' },
  amber: { text: 'text-amber-500', bg: 'bg-amber-500', light: 'bg-amber-500/10' },
  purple: { text: 'text-purple-500', bg: 'bg-purple-500', light: 'bg-purple-500/10' },
  blue: { text: 'text-blue-500', bg: 'bg-blue-500', light: 'bg-blue-500/10' },
}

export function ScoreCard({ 
  label, 
  score, 
  maxScore = 100, 
  trend, 
  icon, 
  description,
  color = 'primary' 
}: ScoreCardProps) {
  const percentage = Math.min(100, (score / maxScore) * 100)
  const config = colorConfig[color]

  return (
    <div className="bg-card border border-border rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div className={`w-9 h-9 rounded-xl ${config.light} flex items-center justify-center`}>
            <span className="text-lg">{icon}</span>
          </div>
          <span className="text-sm font-medium text-foreground">{label}</span>
        </div>
        {trend !== undefined && (
          <div className={`flex items-center gap-1 text-xs font-medium ${
            trend > 0 ? 'text-emerald-500' : trend < 0 ? 'text-red-500' : 'text-foreground-muted'
          }`}>
            {trend > 0 ? <TrendingUp size={14} /> : trend < 0 ? <TrendingDown size={14} /> : <Minus size={14} />}
            <span>{trend > 0 ? '+' : ''}{trend}%</span>
          </div>
        )}
      </div>

      <div className="flex items-end gap-2 mb-3">
        <span className={`text-3xl font-bold ${config.text}`}>{score}</span>
        <span className="text-sm text-foreground-muted mb-1">/ {maxScore}</span>
      </div>

      <div className="h-2.5 bg-surface rounded-full overflow-hidden">
        <div 
          className={`h-full rounded-full transition-all duration-700 ${config.bg}`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      {description && (
        <p className="text-xs text-foreground-muted mt-2.5">{description}</p>
      )}
    </div>
  )
}

interface ScoreGridProps {
  consistencyScore: number
  focusScore: number
  wellnessScore: number
  growthVelocity: number
}

export function ScoreGrid({ consistencyScore, focusScore, wellnessScore, growthVelocity }: ScoreGridProps) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <ScoreCard
        label="Consistency"
        score={consistencyScore}
        icon="📊"
        color="primary"
        description="Based on streaks & completion"
      />
      <ScoreCard
        label="Focus"
        score={focusScore}
        icon="🎯"
        color="purple"
        description="Session quality & depth"
      />
      <ScoreCard
        label="Wellness"
        score={wellnessScore}
        icon="💚"
        color="green"
        description="Mood & journaling"
      />
      <ScoreCard
        label="Growth"
        score={Math.abs(growthVelocity)}
        maxScore={100}
        trend={growthVelocity}
        icon={growthVelocity >= 0 ? '📈' : '📉'}
        color={growthVelocity >= 0 ? 'green' : 'amber'}
        description="Week over week change"
      />
    </div>
  )
}
