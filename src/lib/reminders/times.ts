/** Reminder times as people write them: "08:00", on their own clock. Used on both sides. */

export const MAX_REMINDERS = 5
export const isClock = (value: unknown): value is string => typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)

export interface QuietHours { from: string; until: string }

/** From 22:00 until 07:00 goes past midnight. The last minute is not quiet any more. */
export const isQuiet = (at: string, quiet: QuietHours | null): boolean => {
  if (!quiet) return false
  const { from, until } = quiet
  return from <= until ? at >= from && at < until : at >= from || at < until
}
