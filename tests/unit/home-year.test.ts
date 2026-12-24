import { describe, expect, it } from '@jest/globals'
import { LAST_DAY, SAMPLE_YEAR, TOTAL_DAYS, countYear, dateLabel, monthOf } from '@/components/home/year'

describe('home page sample year', () => {
  it('covers 365 days', () => {
    expect(SAMPLE_YEAR).toHaveLength(TOTAL_DAYS)
  })

  it('maps a day number to its date', () => {
    expect(dateLabel(0)).toBe('1 Jan')
    expect(dateLabel(30)).toBe('31 Jan')
    expect(dateLabel(31)).toBe('1 Feb')
    expect(dateLabel(LAST_DAY)).toBe('31 Dec')
    expect(monthOf(LAST_DAY)).toBe(11)
  })

  it('resets the streak on a miss but only dents the score', () => {
    const counts = countYear([true, true, false, true])
    expect(counts.map((c) => c.streak)).toEqual([1, 2, 0, 1])
    expect(counts.map((c) => Math.round(c.kept))).toEqual([100, 100, 67, 75])
  })
})
