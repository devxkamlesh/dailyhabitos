import { describe, expect, it } from '@jest/globals'
import { STARTER_HABITS, isDayKept, isDue, isTicked, weekdayOf } from '@/components/home/habits'
import { LAST_DAY, SAMPLE_YEAR } from '@/components/home/year'

const [stretch, read] = STARTER_HABITS

describe('home page sample habits', () => {
  it('agrees with the sample year on every past day', () => {
    for (let day = 0; day < LAST_DAY; day++) {
      expect(isDayKept(STARTER_HABITS, day, {})).toBe(SAMPLE_YEAR[day])
    }
  })

  it('skips rest days', () => {
    const saturday = SAMPLE_YEAR.findIndex((_, d) => weekdayOf(d) === 5)
    expect(isDue(stretch, saturday)).toBe(true)
    expect(isDue(read, saturday)).toBe(false)
    expect(isDayKept([read], saturday, { [`${read.id}:${saturday}`]: false })).toBe(true)
  })

  it('does not hold a new habit against earlier days', () => {
    expect(isDue({ ...stretch, id: 9, since: LAST_DAY }, LAST_DAY - 1)).toBe(false)
  })

  it('lets a changed tick win over the sample', () => {
    expect(isTicked(stretch, 0, { [`${stretch.id}:0`]: false })).toBe(false)
  })
})
