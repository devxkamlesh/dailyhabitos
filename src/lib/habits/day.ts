/**
 * A day on somebody's calendar, as `2026-12-24`. Never a moment in time: "did I read on Thursday" has nothing
 * to do with clocks, so days are only turned into numbers and back, and no time zone can shift them.
 */
export type Day = string

const MS_PER_DAY = 86_400_000

export function dayToNumber(day: Day): number {
  return Date.parse(`${day}T00:00:00Z`) / MS_PER_DAY
}

export function numberToDay(n: number): Day {
  return new Date(n * MS_PER_DAY).toISOString().slice(0, 10)
}

/** A real date written the right way. `2026-02-30` is not one. */
export function isDay(value: unknown): value is Day {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const n = dayToNumber(value)
  return Number.isFinite(n) && numberToDay(n) === value
}

export const addDays = (day: Day, count: number): Day => numberToDay(dayToNumber(day) + count)

/** 0 is Monday, 6 is Sunday. 1 January 1970 was a Thursday. */
export const weekdayOfNumber = (n: number) => (((n + 3) % 7) + 7) % 7
export const weekdayOf = (day: Day) => weekdayOfNumber(dayToNumber(day))

/** A place, such as `Asia/Kolkata`. Not `+05:30`: that ignores summer time, and Postgres reads the sign backwards. */
export function isTimeZone(value: string): boolean {
  if (!/^[A-Za-z]/.test(value) || value.length > 64) return false
  try {
    new Intl.DateTimeFormat('en', { timeZone: value })
    return true
  } catch {
    return false
  }
}

/** Which day it is somewhere at a given moment. */
export function dayIn(timeZone: string, now: Date = new Date()): Day {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, calendar: 'gregory', numberingSystem: 'latn', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now)
  const get = (type: string) => parts.find((p) => p.type === type)!.value
  return `${get('year').padStart(4, '0')}-${get('month')}-${get('day')}`
}

/**
 * Could it be this day somewhere on Earth right now? The phone says what day it is, and this catches a phone
 * with a wrong clock. Clocks run from 12 hours behind UTC to 14 ahead.
 */
export function isTodaySomewhere(day: Day, now: Date = new Date()): boolean {
  return day >= dayIn('Etc/GMT+12', now) && day <= dayIn('Etc/GMT-14', now)
}

/** Any real day that has begun somewhere can be ticked. The future cannot. */
export function canTick(day: unknown, now: Date = new Date()): day is Day {
  return isDay(day) && day <= dayIn('Etc/GMT-14', now)
}
