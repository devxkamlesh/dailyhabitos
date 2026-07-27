/**
 * Interview Prep - presentation metadata for confidence states.
 *
 * Uses the app's existing semantic tokens (accent-warning / accent-cyan /
 * accent-success) rather than introducing new colours, so the feature inherits
 * both light and dark themes for free.
 */

import type { ProgressStatus } from '@/types/interview-prep'

interface StatusMeta {
  label: string
  /** Text colour class. */
  text: string
  /** Solid fill for dots and bars. */
  fill: string
  /** CSS variable, for charts that should follow the active theme. */
  color: string
  description: string
}

export const STATUS_META: Record<ProgressStatus, StatusMeta> = {
  not_started: {
    label: 'Not started',
    text: 'text-foreground-muted',
    fill: 'bg-foreground-muted',
    color: 'var(--foreground-muted)',
    description: 'Never opened.',
  },
  learning: {
    label: 'Learning',
    text: 'text-accent-warning',
    fill: 'bg-accent-warning',
    color: 'var(--accent-warning)',
    description: 'Read it, cannot explain it cleanly yet.',
  },
  confident: {
    label: 'Confident',
    text: 'text-accent-cyan',
    fill: 'bg-accent-cyan',
    color: 'var(--accent-cyan)',
    description: 'Can explain it unprompted.',
  },
  mastered: {
    label: 'Mastered',
    text: 'text-accent-success',
    fill: 'bg-accent-success',
    color: 'var(--accent-success)',
    description: 'Can explain it and handle the follow-ups.',
  },
}

export const DIFFICULTY_LABEL: Record<string, string> = {
  core: 'Core',
  intermediate: 'Mid',
  advanced: 'Hard',
}

/** Next status when the inline control is clicked. Wraps back to the start. */
export function nextStatus(current: ProgressStatus): ProgressStatus {
  const order: ProgressStatus[] = ['not_started', 'learning', 'confident', 'mastered']
  return order[(order.indexOf(current) + 1) % order.length]
}

/**
 * "today", "in 3d", "5d ago" for a due date.
 *
 * Compares calendar days in local time, not elapsed hours: a card due in nine
 * hours should read "tomorrow" if that crosses midnight, which is how the user
 * thinks about it.
 */
export function formatDue(due: string | null, now: Date = new Date()): string {
  if (!due) return 'unscheduled'

  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  const target = new Date(due)
  target.setHours(0, 0, 0, 0)

  const days = Math.round((target.getTime() - start.getTime()) / 86_400_000)

  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  if (days === -1) return 'yesterday'
  return days > 0 ? `in ${days}d` : `${Math.abs(days)}d ago`
}
