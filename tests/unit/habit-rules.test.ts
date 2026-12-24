import { addDays, canTick, dayIn, isDay, isTimeZone, isTodaySomewhere, weekdayOf } from '@/lib/habits/day'
import {
  consistency, dayResult, daySummary, EVERY_DAY, fromWeekdays, PAUSED, streaks, toWeekdays, WEEKDAYS, WEEKENDS,
  type HabitHistory, type ScheduleStep,
} from '@/lib/habits/rules'

// 7 December 2026 is a Monday.
const MONDAY = '2026-12-07'
const range = (from: string, count: number) => Array.from({ length: count }, (_, i) => addDays(from, i))

function habit(ticked: string[], schedule: Partial<ScheduleStep>[] = [{}], amount = 1): HabitHistory {
  return {
    schedule: schedule.map((s) => ({ startsOn: MONDAY, weekdays: EVERY_DAY, target: 1, ...s })),
    amounts: new Map(ticked.map((d) => [d, amount])),
  }
}
const current = (h: HabitHistory, today: string) => streaks([h], today).current

describe('days', () => {
  it('knows the weekday, with Monday as 0', () => {
    expect(weekdayOf(MONDAY)).toBe(0)
    expect(weekdayOf('2026-12-13')).toBe(6)
    expect(weekdayOf('1969-12-29')).toBe(0)
  })

  it('steps over months, years and leap days', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01')
    // The clocks change on this day in Europe. A day is still one day.
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30')
  })

  it('refuses dates that do not exist', () => {
    for (const bad of ['2026-02-30', '2026-13-01', '2026-1-1', '24-12-2026', '', null, 5]) expect(isDay(bad)).toBe(false)
    expect(isDay('2028-02-29')).toBe(true)
  })

  it('changes at midnight where the person is, not where the server is', () => {
    const justBefore = new Date('2026-12-24T18:29:59Z')
    const midnightInIndia = new Date('2026-12-24T18:30:00Z')
    expect(dayIn('Asia/Kolkata', justBefore)).toBe('2026-12-24')
    expect(dayIn('Asia/Kolkata', midnightInIndia)).toBe('2026-12-25')
    expect(dayIn('America/New_York', midnightInIndia)).toBe('2026-12-24')
    expect(dayIn('Pacific/Kiritimati', new Date('2026-12-31T10:00:00Z'))).toBe('2027-01-01')
  })

  it('accepts the day a phone reports only if it is that day somewhere', () => {
    const now = new Date('2026-12-24T12:00:00Z')
    expect(isTodaySomewhere('2026-12-24', now)).toBe(true)
    expect(isTodaySomewhere('2026-12-25', now)).toBe(true)
    expect(isTodaySomewhere('2026-12-22', now)).toBe(false)
    expect(isTodaySomewhere('2026-12-26', now)).toBe(false)
    expect(canTick('2020-01-01', now)).toBe(true)
    expect(canTick('2026-12-26', now)).toBe(false)
    expect(canTick('2026-02-30', now)).toBe(false)
  })

  it('knows a real time zone', () => {
    expect(isTimeZone('Asia/Kolkata')).toBe(true)
    expect(isTimeZone('Mars/Base')).toBe(false)
  })
})

describe('schedules', () => {
  it('turns weekdays into one number and back', () => {
    expect(toWeekdays([0, 1, 2, 3, 4])).toBe(WEEKDAYS)
    expect(toWeekdays([5, 6])).toBe(WEEKENDS)
    expect(toWeekdays([0, 1, 2, 3, 4, 5, 6])).toBe(EVERY_DAY)
    expect(fromWeekdays(toWeekdays([0, 2, 4]))).toEqual([0, 2, 4])
  })

  it('has nothing due before the first day', () => {
    expect(dayResult(habit([]), addDays(MONDAY, -1))).toBe('rest')
    expect(dayResult(habit([]), MONDAY)).toBe('missed')
  })
})

describe('streaks', () => {
  it('counts days in a row', () => {
    expect(current(habit(range(MONDAY, 5)), addDays(MONDAY, 4))).toBe(5)
  })

  it('does not break because today is not done yet', () => {
    const h = habit(range(MONDAY, 5))
    expect(current(h, addDays(MONDAY, 5))).toBe(5)
    expect(current(h, addDays(MONDAY, 6))).toBe(0)
  })

  it('carries a weekday habit over the weekend', () => {
    const h = habit([...range(MONDAY, 5), addDays(MONDAY, 7)], [{ weekdays: WEEKDAYS }])
    expect(current(h, addDays(MONDAY, 5))).toBe(5)
    expect(current(h, addDays(MONDAY, 6))).toBe(5)
    expect(current(h, addDays(MONDAY, 7))).toBe(6)
  })

  it('does not count a tick on a rest day', () => {
    const h = habit(range(MONDAY, 7), [{ weekdays: WEEKDAYS }])
    expect(current(h, addDays(MONDAY, 6))).toBe(5)
  })

  it('is right again as soon as a missed day is fixed', () => {
    const days = range(MONDAY, 10)
    const today = days[9]
    expect(streaks([habit(days.filter((_, i) => i !== 6))], today)).toMatchObject({ current: 3, longest: 6 })
    expect(streaks([habit(days)], today)).toMatchObject({ current: 10, longest: 10 })
  })

  it('needs the whole target on a habit with a number', () => {
    const today = addDays(MONDAY, 2)
    expect(current(habit(range(MONDAY, 3), [{ target: 8 }], 8), today)).toBe(3)
    expect(current(habit(range(MONDAY, 3), [{ target: 8 }], 7), today)).toBe(0)
  })

  it('leaves the past alone when the schedule changes', () => {
    // Every day for a week, then only weekends.
    const change = addDays(MONDAY, 7)
    const ticks = [...range(MONDAY, 7), addDays(MONDAY, 12), addDays(MONDAY, 13)]
    const h = habit(ticks, [{}, { startsOn: change, weekdays: WEEKENDS }])
    expect(current(h, addDays(MONDAY, 13))).toBe(9)
  })

  it('leaves the past alone when the target goes up, whatever order the changes are in', () => {
    const raise = { startsOn: addDays(MONDAY, 3), target: 10 }
    expect(current(habit(range(MONDAY, 3), [raise, { target: 5 }], 5), addDays(MONDAY, 3))).toBe(3)
  })

  it('keeps a streak through a pause', () => {
    const steps = [{}, { startsOn: addDays(MONDAY, 5), weekdays: PAUSED }, { startsOn: addDays(MONDAY, 20) }]
    const h = habit([...range(MONDAY, 5), addDays(MONDAY, 20)], steps)
    expect(current(h, addDays(MONDAY, 15))).toBe(5)
    expect(current(h, addDays(MONDAY, 20))).toBe(6)
  })

  it('counts a day for everything only when every habit due was done', () => {
    const daily = habit(range(MONDAY, 7))
    const weekdays = habit(range(MONDAY, 4), [{ weekdays: WEEKDAYS }])
    expect(daySummary([daily, weekdays], addDays(MONDAY, 3))).toBe('kept')
    expect(daySummary([daily, weekdays], addDays(MONDAY, 4))).toBe('missed')
    expect(daySummary([daily, weekdays], addDays(MONDAY, 5))).toBe('kept')
    expect(streaks([daily, weekdays], addDays(MONDAY, 6))).toMatchObject({ current: 2, longest: 4 })
  })

  it('says on which day a badge was reached', () => {
    const { reached } = streaks([habit(range(MONDAY, 20))], addDays(MONDAY, 25))
    expect([...reached]).toEqual([[7, addDays(MONDAY, 6)], [14, addDays(MONDAY, 13)]])
  })

  it('copes with no habits', () => {
    expect(streaks([], MONDAY)).toMatchObject({ current: 0, longest: 0 })
    expect(consistency([], MONDAY).percent).toBeNull()
  })

  it('stays fast after ten years with 20 habits', () => {
    const start = '2017-01-01'
    const many = Array.from({ length: 20 }, () => habit(range(start, 3640), [{ startsOn: start }]))
    const before = performance.now()
    expect(streaks(many, addDays(start, 3639)).current).toBe(3640)
    expect(performance.now() - before).toBeLessThan(1000)
  })
})

describe('consistency', () => {
  it('is due days done out of due days', () => {
    const today = addDays(MONDAY, 9)
    expect(consistency([habit(range(MONDAY, 8))], today)).toEqual({ done: 8, due: 9, percent: 89 })
  })

  it('starts a new habit from its first day, and looks back 30 days at most', () => {
    expect(consistency([habit([MONDAY])], MONDAY)).toEqual({ done: 1, due: 1, percent: 100 })
    const today = addDays(MONDAY, 99)
    expect(consistency([habit(range(MONDAY, 70))], today)).toEqual({ done: 0, due: 29, percent: 0 })
  })

  it('ignores rest days', () => {
    const h = habit(range(MONDAY, 5), [{ weekdays: WEEKDAYS }])
    expect(consistency([h], addDays(MONDAY, 6))).toEqual({ done: 5, due: 5, percent: 100 })
  })
})
