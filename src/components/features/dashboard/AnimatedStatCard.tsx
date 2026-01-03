'use client'

import NumberFlow from '@number-flow/react'
import { CheckCircle, Target, Flame, Timer } from 'lucide-react'

interface AnimatedStatCardProps {
  label: string
  value: number
  suffix: string
  iconName: 'check' | 'target' | 'flame' | 'timer'
  color: string
  bgColor: string
  index: number
}

const iconMap = {
  check: CheckCircle,
  target: Target,
  flame: Flame,
  timer: Timer,
}

export function AnimatedStatCard({ label, value, suffix, iconName, color, bgColor, index }: AnimatedStatCardProps) {
  const Icon = iconMap[iconName]
  
  return (
    <div 
      className="p-4 bg-card rounded-2xl border border-border group hover:border-border/80 hover:shadow-lg transition-all"
      style={{ 
        animation: `fadeInUp 0.5s ease-out ${index * 0.1}s both`,
      }}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-foreground-muted font-medium">{label}</span>
        <div className={`p-1.5 rounded-lg ${bgColor} transition-transform group-hover:scale-110`}>
          <Icon size={14} className={color} />
        </div>
      </div>
      <div className={`text-2xl font-bold ${color}`}>
        <NumberFlow value={value} />
        <span className="text-sm font-normal text-foreground-muted">{suffix}</span>
      </div>
    </div>
  )
}
