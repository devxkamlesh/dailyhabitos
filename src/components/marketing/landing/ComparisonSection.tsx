'use client'

import { motion } from 'framer-motion'
import { Check, X } from 'lucide-react'
import { SectionHeading, itemVariants, containerVariants } from './primitives'

const rows = [
  'Rewards consistency, not perfect streaks',
  'Habits, goals, journal & focus in one app',
  'Beautiful analytics & weekly reports',
  'Flexible schedules and rest days',
  'Gamified XP, levels & achievements',
  'No streak-loss anxiety or guilt',
  'Privacy-first, full data export',
  'Generous free forever plan',
]

const traditionalRows = [
  'Punishes you for missing a single day',
  'Single-purpose: streaks only, no goals or journal',
  'No analytics — just a count of days',
  'Rigid daily schedules, no rest days',
  'No rewards, XP, or progression system',
  'Streak loss causes guilt and abandonment',
  'Data locked in — limited or no export',
  'Core features locked behind premium paywall',
]

export function ComparisonSection() {
  return (
    <section className="relative px-4 py-24 sm:py-28">
      <div className="mx-auto max-w-5xl">
        <SectionHeading
          eyebrow="The difference"
          title="Habitos vs. traditional trackers"
          description="Most habit apps punish you for slipping up. We built Habitos to keep you moving forward."
        />

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-60px' }}
          variants={containerVariants}
          className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-2"
        >
          {/* Habitos card */}
          <motion.div
            variants={itemVariants}
            className="relative overflow-hidden rounded-2xl border border-brand/40 bg-card p-6 shadow-xl shadow-brand/10 sm:p-8"
          >
            <div aria-hidden className="absolute inset-x-0 top-0 h-32 bg-[radial-gradient(ellipse_at_top,var(--brand-soft),transparent_70%)]" />
            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full bg-gradient-brand px-3 py-1 text-xs font-semibold text-white">
                Habitos
              </span>
              <ul className="mt-6 space-y-3.5">
                {rows.map((r) => (
                  <li key={r} className="flex items-start gap-3 text-sm text-foreground">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent-success/15">
                      <Check className="size-3.5 text-accent-success" />
                    </span>
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>

          {/* Traditional card */}
          <motion.div
            variants={itemVariants}
            className="rounded-2xl border border-border bg-card/60 p-6 sm:p-8"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-foreground-muted">
              Traditional trackers
            </span>
            <ul className="mt-6 space-y-3.5">
              {traditionalRows.map((r) => (
                <li
                  key={r}
                  className="flex items-start gap-3 text-sm text-foreground-muted opacity-90"
                >
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-foreground/5">
                    <X className="size-3.5 text-accent-error/70" />
                  </span>
                  {r}
                </li>
              ))}
            </ul>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
