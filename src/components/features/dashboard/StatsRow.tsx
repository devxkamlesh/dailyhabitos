'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { CheckCircle2, Target, Flame, LucideIcon } from 'lucide-react'

interface StatCardProps {
  label: string
  animatedNumber: number
  suffix?: string
  icon: LucideIcon
}

function AnimatedNumber({ value }: { value: number }) {
  const [displayValue, setDisplayValue] = useState(value)
  const [isUpdating, setIsUpdating] = useState(false)
  const isFirstRender = useRef(true)

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      setDisplayValue(value)
      return
    }

    if (value !== displayValue) {
      setIsUpdating(true)
      const timer = setTimeout(() => {
        setDisplayValue(value)
        setIsUpdating(false)
      }, 150)
      return () => clearTimeout(timer)
    }
  }, [value, displayValue])

  return (
    <span className={`transition-opacity duration-150 ${isUpdating ? 'opacity-50' : 'opacity-100'}`}>
      {displayValue}
    </span>
  )
}

function StatCard({ label, animatedNumber, suffix, icon: Icon }: StatCardProps) {
  return (
    <div className="bg-card p-6 rounded-2xl border border-border hover:border-primary/30 transition">
      <div className="text-foreground-muted text-sm mb-2">{label}</div>
      <div className="text-3xl font-semibold flex items-center justify-between">
        <span className="flex items-baseline">
          <AnimatedNumber value={animatedNumber} />
          {suffix && <span className="text-foreground-muted text-xl ml-1">{suffix}</span>}
        </span>
        <Icon size={28} className="text-primary flex-shrink-0" />
      </div>
    </div>
  )
}

interface StatsRowProps {
  habitsCompleted: number
  habitsTotal: number
  focusMinutes: number
  streak: number
}

export function StatsRow({ habitsCompleted, habitsTotal, focusMinutes, streak }: StatsRowProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <StatCard 
        label="Habits Done" 
        animatedNumber={habitsCompleted}
        suffix={` / ${habitsTotal}`}
        icon={CheckCircle2}
      />
      <StatCard 
        label="Focus Time" 
        animatedNumber={focusMinutes}
        suffix=" min"
        icon={Target}
      />
      <StatCard 
        label="Streak" 
        animatedNumber={streak}
        suffix=" days"
        icon={Flame}
      />
    </div>
  )
}
