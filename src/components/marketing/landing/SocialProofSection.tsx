'use client'

import { motion } from 'framer-motion'
import { Users, Target, CheckCircle2, Award, Flame, Crown, Medal, Zap, ShieldCheck } from 'lucide-react'
import { containerVariants, itemVariants } from './primitives'

const stats = [
  { icon: Users, value: '20+', label: 'Active builders' },
  { icon: Target, value: '95+', label: 'Habits tracked' },
  { icon: CheckCircle2, value: '2K+', label: 'Check-ins logged' },
  { icon: ShieldCheck, value: '100%', label: 'Privacy-first' },
]

const trustedBy = [
  'Beta Testers', 'Early Users', 'Indie Builders', 'Solo Founders',
]

const badges = [
  { icon: Flame, label: '30-Day Streak' },
  { icon: Crown, label: 'Habit Master' },
  { icon: Medal, label: 'Goal Crusher' },
  { icon: Zap, label: 'Focus Hero' },
  { icon: Award, label: 'Early Bird' },
]

export function SocialProofSection() {
  return (
    <section className="relative px-4 py-16 sm:py-20">
      <div className="mx-auto max-w-6xl">
        {/* Stats */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          variants={containerVariants}
          className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-4"
        >
          {stats.map((s) => (
            <motion.div
              key={s.label}
              variants={itemVariants}
              className="flex flex-col items-center gap-1 bg-background px-6 py-8 text-center"
            >
              <s.icon className="mb-1 size-5 text-brand" />
              <span className="text-3xl font-bold tracking-tight text-foreground">{s.value}</span>
              <span className="text-sm text-foreground-muted">{s.label}</span>
            </motion.div>
          ))}
        </motion.div>

        {/* Trusted by marquee */}
        <div className="mt-14">
          <p className="text-center text-sm font-medium text-foreground-muted">
            Trusted by a growing community of habit builders
          </p>
          <div className="marquee-pause relative mt-6 overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)]">
            <div className="marquee-track flex w-max animate-marquee items-center gap-12 pr-12">
              {/* repeat the labels to fill wide screens, doubled for a seamless loop */}
              {[...trustedBy, ...trustedBy, ...trustedBy, ...trustedBy].map((name, i) => (
                <span
                  key={`${name}-${i}`}
                  className="whitespace-nowrap text-xl font-semibold tracking-tight text-foreground-muted/60 transition-colors hover:text-foreground"
                >
                  {name}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Achievement badges */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          variants={containerVariants}
          className="mt-12 flex flex-wrap items-center justify-center gap-3"
        >
          {badges.map((b) => (
            <motion.div
              key={b.label}
              variants={itemVariants}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-4 py-2 text-sm font-medium text-foreground backdrop-blur"
            >
              <b.icon className="size-4 text-primary" />
              {b.label}
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
