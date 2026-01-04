'use client'

import { Users, Activity, Trophy, TrendingUp } from 'lucide-react'
import { motion } from 'framer-motion'
import NumberFlow from '@number-flow/react'

interface ActivityStatusBarProps {
  activeToday: number
  totalFriends: number
  userRank: number
}

export function ActivityStatusBar({ activeToday, totalFriends, userRank }: ActivityStatusBarProps) {
  const activePercentage = totalFriends > 0 ? Math.round((activeToday / totalFriends) * 100) : 0

  const cards = [
    {
      icon: Trophy,
      label: 'Your Rank',
      value: userRank,
      prefix: '#',
      color: 'primary',
      bgColor: 'bg-primary/20',
      textColor: 'text-primary',
    },
    {
      icon: Activity,
      label: 'Active Today',
      value: activeToday,
      suffix: ` (${activePercentage}%)`,
      color: 'green',
      bgColor: 'bg-green-500/20',
      textColor: 'text-green-500',
    },
    {
      icon: Users,
      label: 'Total Friends',
      value: totalFriends - 1,
      color: 'blue',
      bgColor: 'bg-blue-500/20',
      textColor: 'text-blue-500',
    },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {cards.map((card, index) => (
        <motion.div
          key={card.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className="group relative overflow-hidden rounded-xl border border-border bg-card p-4 transition-all hover:border-border/80 hover:shadow-lg"
        >
          {/* Background gradient effect */}
          <div className={`absolute inset-0 ${card.bgColor} opacity-0 transition-opacity group-hover:opacity-100`} />
          
          <div className="relative flex items-center gap-4">
            <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${card.bgColor} transition-transform group-hover:scale-110`}>
              <card.icon className={`h-6 w-6 ${card.textColor}`} />
            </div>
            <div>
              <p className="text-sm text-foreground-muted">{card.label}</p>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold text-foreground">
                  {card.prefix}
                  <NumberFlow value={card.value} />
                </span>
                {card.suffix && (
                  <span className="text-sm font-normal text-foreground-muted">
                    {card.suffix}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Rank indicator */}
          {card.label === 'Your Rank' && userRank <= 3 && (
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.3, type: 'spring' }}
              className="absolute right-2 top-2"
            >
              <TrendingUp className="h-5 w-5 text-green-500" />
            </motion.div>
          )}
        </motion.div>
      ))}
    </div>
  )
}
