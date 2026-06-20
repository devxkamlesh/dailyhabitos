'use client'

import Link from 'next/link'
import NumberFlow from '@number-flow/react'
import { motion } from 'framer-motion'
import { Zap, Timer, BookOpen, CheckCircle2, Sparkles } from 'lucide-react'

interface DailyProgressCardProps {
  level: number
  title: string
  progress: number
  xpInLevel: number
  xpForNext: number
  totalXp: number
  focusMinutes: number
  focusSessions: number
  journaledToday: boolean
}

/**
 * Compact "Daily Progress" header strip. Pulls the SAME canonical numbers the
 * Progress page / profile use:
 *  - Level / XP from reward_balance.total_xp (shared level formula)
 *  - Focus minutes from real focus_session data
 *  - Journal status from journal_entry
 */
export function DailyProgressCard({
  level, title, progress, xpInLevel, xpForNext, totalXp, focusMinutes, focusSessions, journaledToday,
}: DailyProgressCardProps) {
  const almostThere = progress >= 80
  const xpToNext = Math.max(0, xpForNext - xpInLevel)

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-card px-4 py-3">
      {/* Ambient glow */}
      <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-primary/10 blur-3xl" />

      <div className="relative flex flex-wrap items-center gap-x-5 gap-y-3">
        {/* Level + XP */}
        <div className="flex min-w-[220px] flex-1 items-center gap-3">
          <div className="relative flex-shrink-0">
            <motion.div
              className="absolute inset-0 rounded-xl bg-primary/30 blur"
              animate={{ opacity: [0.35, 0.7, 0.35] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            />
            <div className="relative flex h-11 w-11 flex-col items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary/70 text-white shadow-md shadow-primary/30">
              <span className="text-[8px] font-medium uppercase leading-none opacity-80">Lvl</span>
              <span className="text-base font-bold leading-none"><NumberFlow value={level} /></span>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 truncate text-xs font-semibold text-foreground">
                {title}
                {almostThere && (
                  <motion.span
                    className="inline-flex items-center gap-0.5 rounded-full bg-accent-warning/15 px-1.5 py-0.5 text-[8px] font-bold text-accent-warning"
                    animate={{ scale: [1, 1.08, 1] }}
                    transition={{ duration: 1.4, repeat: Infinity }}
                  >
                    <Sparkles size={8} /> Almost!
                  </motion.span>
                )}
              </span>
              <span className="flex flex-shrink-0 items-center gap-1 text-[11px] font-medium text-foreground-muted">
                <Zap size={11} className="text-primary" /><NumberFlow value={totalXp} /> XP
              </span>
            </div>
            <div className="relative h-2 overflow-hidden rounded-full bg-surface">
              <motion.div
                className="relative h-full overflow-hidden rounded-full bg-gradient-to-r from-primary to-primary/60"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
              >
                <motion.div
                  className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent"
                  animate={{ x: ['-100%', '300%'] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut', repeatDelay: 1.2 }}
                />
              </motion.div>
            </div>
            <p className="mt-1 text-[10px] text-foreground-muted"><span className="font-medium text-foreground">{xpToNext} XP</span> to level {level + 1}</p>
          </div>
        </div>

        {/* Divider */}
        <div className="hidden h-9 w-px bg-border sm:block" />

        {/* Focus + Journal compact */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl bg-surface px-2.5 py-1.5" title={`${focusSessions} focus session${focusSessions === 1 ? '' : 's'} today`}>
            <Timer size={14} className="text-accent-purple" />
            <span className="text-xs font-bold text-foreground">{focusMinutes}<span className="font-normal text-foreground-muted">m</span></span>
          </div>
          <Link href="/journal" className="flex items-center gap-2 rounded-xl bg-surface px-2.5 py-1.5 transition-colors hover:bg-surface-secondary" title={journaledToday ? 'Journaled today' : 'Write today\'s entry'}>
            {journaledToday ? <CheckCircle2 size={14} className="text-accent-success" /> : <BookOpen size={14} className="text-foreground-muted" />}
            <span className="text-xs font-semibold text-foreground">{journaledToday ? 'Journaled' : 'Journal'}</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
