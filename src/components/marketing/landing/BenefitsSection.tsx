'use client'

import { motion } from 'framer-motion'
import { TrendingUp, Repeat, Gauge, Sparkles } from 'lucide-react'
import { SectionHeading, containerVariants, itemVariants } from './primitives'

const benefits = [
  {
    icon: Repeat,
    title: 'Increase consistency',
    description: 'The Consistency Score™ rewards showing up, not perfect streaks—so you keep going even after an off day.',
    stat: '3.2x',
    statLabel: 'more likely to stick',
  },
  {
    icon: Sparkles,
    title: 'Build better habits',
    description: 'Tiny daily check-ins compound into lasting routines with smart cues and gentle accountability.',
    stat: '21 days',
    statLabel: 'to a new routine',
  },
  {
    icon: Gauge,
    title: 'Improve productivity',
    description: 'Pair habits with focus sessions and goals to turn intention into deep, distraction-free work.',
    stat: '+40%',
    statLabel: 'focused output',
  },
  {
    icon: TrendingUp,
    title: 'Track personal growth',
    description: 'Journals, analytics, and reports give you an honest mirror of how far you have come.',
    stat: '100%',
    statLabel: 'yours to own',
  },
]

export function BenefitsSection() {
  return (
    <section className="relative px-4 py-24 sm:py-28">
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          eyebrow="Why it works"
          title="Real outcomes, not just check boxes"
          description="Habitos is built on behavioral science that prioritizes momentum over perfection."
        />

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          variants={containerVariants}
          className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          {benefits.map((b) => (
            <motion.div
              key={b.title}
              variants={itemVariants}
              className="group relative overflow-hidden rounded-2xl border border-border bg-card p-6 transition-colors hover:border-border-hover sm:p-8"
            >
              <div className="flex items-start justify-between gap-4">
                <span className="grid size-11 place-items-center rounded-xl bg-gradient-brand text-white shadow-lg shadow-brand/20">
                  <b.icon className="size-5" />
                </span>
                <div className="text-right">
                  <p className="text-3xl font-bold text-gradient-brand">{b.stat}</p>
                  <p className="text-xs text-foreground-muted">{b.statLabel}</p>
                </div>
              </div>
              <h3 className="mt-5 text-lg font-semibold text-foreground">{b.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-foreground-muted">{b.description}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
