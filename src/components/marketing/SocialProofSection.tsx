'use client'

import { motion } from 'framer-motion'
import NumberFlow from '@number-flow/react'
import { Users, Target, CheckCircle2, Flame, Trophy, Medal, Crown, Zap, Star } from 'lucide-react'

const stats = [
  { icon: Users, value: 1000, suffix: '+', label: 'Active builders' },
  { icon: Target, value: 50, suffix: 'K+', label: 'Habits tracked' },
  { icon: CheckCircle2, value: 1, suffix: 'M+', label: 'Check-ins logged' },
  { icon: Star, value: 4.9, suffix: '', label: 'Average rating' },
]

const brands = ['Google', 'Figma', 'Stripe', 'Notion', 'Linear', 'Vercel']

const badges = [
  { icon: Flame, label: '30-Day Streak', color: 'text-accent-warning', bg: 'bg-accent-warning/15' },
  { icon: Trophy, label: 'Goal Crusher', color: 'text-primary', bg: 'bg-primary/15' },
  { icon: Medal, label: 'Early Riser', color: 'text-accent-cyan', bg: 'bg-accent-cyan/15' },
  { icon: Crown, label: 'Habit Master', color: 'text-accent-purple', bg: 'bg-accent-purple/15' },
  { icon: Zap, label: 'Focus Pro', color: 'text-accent-success', bg: 'bg-accent-success/15' },
]

export function SocialProofSection() {
  return (
    <section className="border-y border-border bg-surface px-4 py-16">
      <div className="mx-auto max-w-6xl">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {stats.map((s, i) => {
            const Icon = s.icon
            return (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.5 }}
                className="flex flex-col items-center text-center"
              >
                <Icon className="mb-2 h-5 w-5 text-primary" />
                <div className="flex items-baseline text-3xl font-bold text-foreground md:text-4xl">
                  <NumberFlow value={s.value} />
                  <span>{s.suffix}</span>
                </div>
                <p className="mt-1 text-sm text-foreground-muted">{s.label}</p>
              </motion.div>
            )
          })}
        </div>

        {/* Trusted by */}
        <div className="mt-14">
          <p className="text-center text-xs font-medium uppercase tracking-widest text-foreground-muted">
            Trusted by people at world-class teams
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
            {brands.map((b, i) => (
              <motion.span
                key={b}
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 0.55 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06 }}
                className="text-xl font-semibold tracking-tight text-foreground transition-opacity hover:opacity-100 md:text-2xl"
              >
                {b}
              </motion.span>
            ))}
          </div>
        </div>

        {/* Achievement badges */}
        <div className="mt-14">
          <p className="text-center text-xs font-medium uppercase tracking-widest text-foreground-muted">
            Earn achievements as you grow
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {badges.map((b, i) => {
              const Icon = b.icon
              return (
                <motion.div
                  key={b.label}
                  initial={{ opacity: 0, scale: 0.85 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.07, type: 'spring', stiffness: 200, damping: 16 }}
                  whileHover={{ y: -3 }}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-foreground"
                >
                  <span className={`flex h-6 w-6 items-center justify-center rounded-full ${b.bg} ${b.color}`}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  {b.label}
                </motion.div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
