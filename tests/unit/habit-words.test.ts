import { dayCount, fullDays, isDone, rulesOn, streaks } from '@/lib/habits/rules'
import { habitChange, habitInput } from '@/lib/habits/input'
import { packTicks, unpackHabit, type HabitData } from '@/lib/habits/types'
import { addMonths, dayName, daysInWords, daysOf, stepFor } from '@/lib/habits/words'

const data: HabitData = {
  id: 'a', name: 'Read', note: null, icon: null, color: null, group: null, kind: 'number', unit: 'pages',
  schedule: [{ startsOn: '2026-12-01', weekdays: 31, target: 10 }, { startsOn: '2026-12-15', weekdays: 127, target: 20 }], reminders: [], ticks: null,
}

describe('ticks on their way to the browser', () => {
  it('come out as they went in, over a gap and a new year', () => {
    const ticks = { '2027-01-02': 3, '2026-12-30': 1, '2026-12-31': 12 }
    const packed = packTicks(ticks)
    expect(packed).toEqual({ from: '2026-12-30', amounts: [1, 12, 0, 3] })
    expect(Object.fromEntries(unpackHabit({ ...data, ticks: packed }).amounts)).toEqual(ticks)
  })
  it('are nothing when there are none', () => {
    expect(packTicks(null)).toBeNull()
    expect(unpackHabit(data).amounts.size).toBe(0)
  })
})

describe('the rules on a day', () => {
  const habit = unpackHabit({ ...data, ticks: { from: '2026-12-13', amounts: [10, 10, 10] } })
  it('are the ones that held then', () => {
    expect(rulesOn(habit, '2026-11-30')).toBeUndefined()
    expect(rulesOn(habit, '2026-12-14')).toMatchObject({ weekdays: 31, target: 10 })
    expect(rulesOn(habit, '2026-12-15')).toMatchObject({ weekdays: 127, target: 20 })
  })
  it('show an extra tick on a rest day without counting it', () => {
    expect(isDone(habit, '2026-12-13')).toBe(true) // a Sunday, when only weekdays were due
    expect(dayCount([habit], '2026-12-13')).toEqual({ done: 0, due: 0 })
    expect(dayCount([habit], '2026-12-14')).toEqual({ done: 1, due: 1 })
    expect(dayCount([habit], '2026-12-15')).toEqual({ done: 0, due: 1 })
    expect(fullDays([habit], '2026-12-15')).toBe(1)
  })
  it('do not mix up a habit with its older self', () => {
    const later = { ...habit, amounts: new Map([...habit.amounts, ['2026-12-15', 20]]) }
    expect(streaks([habit], '2026-12-15').current).toBe(1)
    expect(streaks([later], '2026-12-15').current).toBe(2)
  })
})

describe('words', () => {
  it('names days and months', () => {
    expect(dayName('2026-12-24', '2026-12-24')).toBe('Today')
    expect(dayName('2026-12-31', '2027-01-01')).toBe('Yesterday')
    expect(dayName('2026-12-22', '2026-12-24')).toBe('Tue, Dec 22')
    expect([addMonths('2026-12', 1), addMonths('2027-01', -1), addMonths('2026-12', -12)]).toEqual(['2027-01', '2026-12', '2025-12'])
    expect([daysOf('2028-02').length, daysOf('2026-12').at(-1)]).toEqual([29, '2026-12-31'])
  })
  it('says which days', () => {
    expect([127, 31, 96, 21, 64].map(daysInWords)).toEqual(['Every day', 'Weekdays', 'Weekends', 'Mon, Wed, Fri', 'Sundays'])
  })
  it('adds a sensible amount for each press', () => {
    expect([1, 8, 20, 30, 60, 100, 500, 10_000].map(stepFor)).toEqual([1, 1, 1, 5, 10, 10, 50, 1000])
  })
})

describe('what the browser may send', () => {
  const good = { name: ' Read ', kind: 'number', unit: 'pages', target: 10, weekdays: 127, color: '#ABCDEF', group: ' ' }
  it('is tidied', () => {
    expect(habitInput.parse(good)).toMatchObject({ name: 'Read', color: '#abcdef', group: null, note: null, target: 10 })
    expect(habitInput.parse({ ...good, kind: 'yes_no' })).toMatchObject({ unit: null, target: 1 })
  })
  it('is refused when it makes no sense', () => {
    for (const bad of [{ name: ' ' }, { weekdays: 0 }, { weekdays: 128 }, { target: 0 }, { target: 1.5 }, { color: 'red' }, { startsOn: '2026-02-30' }, { kind: 'x' }]) {
      expect(habitInput.safeParse({ ...good, ...bad }).success).toBe(false)
    }
  })
  it('is either a pause or a whole habit', () => {
    expect(habitChange.parse({ paused: true })).toEqual({ paused: true })
    expect(habitChange.parse(good)).toMatchObject({ name: 'Read' })
    expect(habitChange.safeParse({ paused: 'yes' }).success).toBe(false)
  })
})
