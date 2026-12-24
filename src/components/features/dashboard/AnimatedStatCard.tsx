'use client'

import { memo } from 'react'
import NumberFlow from '@number-flow/react'
import { CheckCircle, Target, Flame, Timer, Trophy } from 'lucide-react'

interface AnimatedStatCardProps {
  label: string
  /** Null when there is nothing to count yet. */
  value: number | null
  suffix: string
  iconName: 'check' | 'target' | 'flame' | 'timer' | 'trophy'
  color: string
  bgColor: string
  index: number
}

const iconMap = {
  check: CheckCircle,
  target: Target,
  flame: Flame,
  timer: Timer,
  trophy: Trophy,
}

const gradientMap = {
  check: 'from-accent-success/15 via-accent-success/5 to-transparent',
  target: 'from-primary/15 via-primary/5 to-transparent',
  flame: 'from-accent-warning/15 via-accent-warning/5 to-transparent',
  timer: 'from-accent-purple/15 via-accent-purple/5 to-transparent',
  trophy: 'from-accent-purple/15 via-accent-purple/5 to-transparent',
}

export const AnimatedStatCard = memo(function AnimatedStatCard({ 
  label, 
  value, 
  suffix, 
  iconName, 
  color, 
  bgColor, 
  index 
}: AnimatedStatCardProps) {
  const Icon = iconMap[iconName]
  const gradient = gradientMap[iconName]
  
  return (
    <div 
      className={`relative overflow-hidden p-4 rounded-2xl border border-border group hover:border-border/80 hover:shadow-lg transition-all bg-gradient-to-br ${gradient}`}
      style={{ 
        animation: `fadeInUp 0.5s ease-out ${index * 0.1}s both`,
      }}
    >
      {/* Subtle glow effect on hover */}
      <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br ${gradient}`} />
      
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-foreground-muted font-medium">{label}</span>
          <div className={`p-1.5 rounded-lg ${bgColor} transition-transform group-hover:scale-110 group-hover:shadow-md`}>
            <Icon size={14} className={color} />
          </div>
        </div>
        <div className={`text-2xl font-bold ${color}`}>
          {value === null ? '–' : <NumberFlow value={value} />}
          {value !== null && <span className="text-sm font-normal text-foreground-muted">{suffix}</span>}
        </div>
      </div>
    </div>
  )
})
