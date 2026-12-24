/** The sample year used by the home page planner. 365 days, no real user data. */

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
export const TOTAL_DAYS = 365
export const LAST_DAY = TOTAL_DAYS - 1

/** Index of the first day of each month. */
export const MONTH_STARTS = MONTH_LENGTHS.map((_, m) => MONTH_LENGTHS.slice(0, m).reduce((a, b) => a + b, 0))

const SAMPLE_MISSES: Record<number, number[]> = {
  0: [9, 19, 20, 28],
  1: [2, 14, 15],
  2: [8, 22],
  3: [5],
  4: [12, 13, 14, 15, 16, 17],
  5: [1, 21],
  6: [5, 19],
  7: [3, 15, 16],
  8: [18],
}

/** true = done, false = missed. */
export const SAMPLE_YEAR: boolean[] = (() => {
  const days = new Array<boolean>(TOTAL_DAYS).fill(true)
  for (const [month, dates] of Object.entries(SAMPLE_MISSES)) {
    for (const date of dates) days[MONTH_STARTS[Number(month)] + date - 1] = false
  }
  return days
})()

export function monthOf(index: number): number {
  let month = 11
  while (MONTH_STARTS[month] > index) month--
  return month
}

export function dateLabel(index: number): string {
  const month = monthOf(index)
  return `${index - MONTH_STARTS[month] + 1} ${MONTHS[month]}`
}

export interface DayCount {
  /** Days in a row up to and including this one. */
  streak: number
  /** Share of days done since 1 January, 0-100. */
  kept: number
}

export function countYear(days: boolean[]): DayCount[] {
  let streak = 0
  let done = 0
  return days.map((d, i) => {
    streak = d ? streak + 1 : 0
    if (d) done++
    return { streak, kept: (done / (i + 1)) * 100 }
  })
}
