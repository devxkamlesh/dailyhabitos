'use client'

import { memo, useEffect, useState } from 'react'
import NumberFlow from '@number-flow/react'

interface ProgressRingProps {
  percentage: number
  size?: number
  strokeWidth?: number
  completed: number
  total: number
}

export const ProgressRing = memo(function ProgressRing({ 
  percentage, 
  size = 140, 
  strokeWidth = 10,
  completed,
  total
}: ProgressRingProps) {
  const [animatedPercentage, setAnimatedPercentage] = useState(0)
  
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const offset = circumference - (animatedPercentage / 100) * circumference

  useEffect(() => {
    const timer = setTimeout(() => setAnimatedPercentage(percentage), 100)
    return () => clearTimeout(timer)
  }, [percentage])

  const getColor = () => {
    if (percentage === 100) return 'var(--accent-success)'
    if (percentage >= 75) return 'var(--primary)'
    if (percentage >= 50) return 'var(--accent-warning)'
    return 'var(--accent-error)'
  }

  return (
    <div className="relative" style={{ width: size, height: size }}>
      {/* Background glow */}
      <div 
        className="absolute inset-0 rounded-full blur-xl opacity-30"
        style={{ backgroundColor: getColor() }}
      />
      
      <svg width={size} height={size} className="transform -rotate-90 relative z-10">
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--border)"
          strokeWidth={strokeWidth}
        />
        {/* Progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={getColor()}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-1000 ease-out"
          style={{
            filter: `drop-shadow(0 0 6px ${getColor()})`,
          }}
        />
      </svg>
      
      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center z-20">
        <div className="text-3xl font-bold" style={{ color: getColor() }}>
          <NumberFlow value={percentage} />
          <span className="text-lg">%</span>
        </div>
        <p className="text-xs text-foreground-muted mt-0.5">
          {completed}/{total} done
        </p>
      </div>
    </div>
  )
})
