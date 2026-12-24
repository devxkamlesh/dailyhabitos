/** Every number on the Insights page against a slow count, day by day and habit by habit, that shares no code with it. */
import { extremes, insights, PERIODS, slicesOf } from '@/lib/habits/insights'
import type { Habit } from '@/lib/habits/types'
import type { Mood } from '@/lib/journal/types'

const TODAY = '2026-12-25' // A Friday
const DAY = 86_400_000
const plus = (day: string, n: number) => new Date(Date.parse(day) + n * DAY).toISOString().slice(0, 10)
/** Monday is 0. */
const weekday = (day: string) => (new Date(day).getUTCDay() + 6) % 7
const between = (from: string, to: string) => {
  const days: string[] = []
  for (let d = from; d <= to; d = plus(d, 1)) days.push(d)
  return days
}

// The same numbers every time.
let seed = 7
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

function habit(id: string, group: string | null, schedule: Habit['schedule'], chance: number): Habit {
  const amounts = new Map<string, number>()
  for (const day of between(schedule[0].startsOn, TODAY)) if (random() < chance) amounts.set(day, Math.ceil(random() * 12))
  return { id, name: id, note: null, icon: null, color: null, group, kind: 'number', unit: 'pages', reminders: [], schedule, amounts }
}
const habits = [
  habit('read', 'Mind', [{ startsOn: '2025-03-10', weekdays: 127, target: 5 }, { startsOn: '2026-06-01', weekdays: 31, target: 10 }], 0.8),
  habit('run', 'Body', [{ startsOn: '2026-01-15', weekdays: 0b0010101, target: 3 }, { startsOn: '2026-08-03', weekdays: 0b0010101, target: 3, paused: true }, { startsOn: '2026-11-02', weekdays: 0b1000000, target: 1 }], 0.6),
  habit('stretch', null, [{ startsOn: '2026-12-20', weekdays: 127, target: 1 }], 0.5),
]
const focus = between('2026-01-01', TODAY).filter(() => random() < 0.4).map((day) => ({ day, minutes: Math.ceil(random() * 90), sessions: 1 + Math.floor(random() * 3) }))
const moods = between('2026-01-01', TODAY).filter(() => random() < 0.5).map((day) => ({ day, mood: Math.ceil(random() * 5) as Mood }))

/** By hand: look at each habit on each day. */
function count(list: Habit[], days: string[]) {
  let [done, due] = [0, 0]
  for (const h of list) for (const day of days) {
    if (day > TODAY) continue
    const rules = h.schedule.filter((s) => s.startsOn <= day).pop()
    if (!rules || rules.paused || !((rules.weekdays >> weekday(day)) % 2)) continue
    const kept = (h.amounts.get(day) ?? 0) >= rules.target
    if (day === TODAY && !kept) continue
    due++
    if (kept) done++
  }
  return { done, due, percent: due ? Math.round((100 * done) / due) : null }
}

describe.each(PERIODS.map((p) => p.id))('over %s', (period) => {
  const from = { days: '2026-11-26', weeks: '2026-10-05', months: '2026-01-01' }[period]
  const before = { days: ['2026-10-27', '2026-11-25'], weeks: ['2026-07-13', '2026-10-04'], months: ['2025-01-01', '2025-12-31'] }[period]
  const days = between(from, TODAY)
  const shown = insights(habits, TODAY, period, focus, moods)
  const all = habits

  it('counts the score', () => {
    expect(shown.from).toBe(from)
    expect(shown.score).toEqual(count(all, days))
    expect(shown.score.due).toBeGreaterThan(20)
  })
  it('compares with a time only when the habits were there for all of it', () => {
    expect(shown.before).toEqual(period === 'months' ? { done: 0, due: 0, percent: null } : count(all, between(before[0], before[1])))
  })
  it('makes bars that cover every day once', () => {
    expect(shown.bars[0].from).toBe(from)
    shown.bars.slice(1).forEach((bar, i) => expect(bar.from).toBe(plus(shown.bars[i].to, 1)))
    expect(shown.bars[shown.bars.length - 1].to >= TODAY).toBe(true)
    for (const bar of shown.bars) expect(bar).toMatchObject(count(all, between(bar.from, bar.to)))
    expect(shown.bars.reduce((sum, b) => sum + b.done, 0)).toBe(shown.score.done)
  })
  it('counts weekdays, habits and groups', () => {
    for (const w of shown.weekdays) expect(w).toMatchObject(count(all, days.filter((d) => weekday(d) === w.weekday)))
    for (const h of shown.habits) expect(h.score).toEqual(count([h.habit], days))
    expect(shown.groups.map((g) => g.name)).toEqual(['Mind', 'Body', null])
    for (const g of shown.groups) expect(g).toMatchObject(count(all.filter((h) => h.group === g.name), days))
  })
  it('counts focus and moods', () => {
    const mine = focus.filter((f) => days.includes(f.day))
    expect(shown.focus.minutes).toBe(mine.reduce((s, f) => s + f.minutes, 0))
    expect(shown.focus.sessions).toBe(mine.reduce((s, f) => s + f.sessions, 0))
    expect(shown.focus.bars.reduce((s, b) => s + b.minutes, 0)).toBe(shown.focus.minutes)
    for (const m of shown.moods) {
      const on = days.filter((d) => moods.some((x) => x.day === d && x.mood === m.mood))
      expect(m).toMatchObject({ days: on.length, ...count(all, on) })
    }
  })
})

it('names the bars', () => {
  expect(slicesOf('days', TODAY).at(-1)).toEqual({ from: TODAY, to: TODAY, label: '25', name: 'Fri, Dec 25' })
  expect(slicesOf('weeks', TODAY).at(-1)).toEqual({ from: '2026-12-21', to: '2026-12-27', label: 'Dec 21', name: 'Dec 21 to Dec 27' })
  expect(slicesOf('months', '2028-02-29').at(-1)).toEqual({ from: '2028-02-01', to: '2028-02-29', label: 'Feb', name: 'February 2028' })
  for (const period of ['days', 'weeks', 'months'] as const) expect(slicesOf(period, TODAY)).toHaveLength(period === 'days' ? 30 : 12)
})

it('finds the best and the hardest, but not among equals', () => {
  const c = (done: number, due: number) => ({ done, due, percent: due ? Math.round((100 * done) / due) : null })
  expect(extremes([c(1, 2), c(3, 3), c(0, 0), c(1, 4)])).toEqual({ best: c(3, 3), hardest: c(1, 4) })
  expect(extremes([c(1, 2), c(2, 4)])).toBeNull()
  expect(extremes([c(1, 2), c(0, 0)])).toBeNull()
})

it('has nothing to say without habits', () => {
  expect(insights([], TODAY, 'days', [], [])).toMatchObject({ score: { percent: null }, habits: [], groups: [], focus: { minutes: 0 } })
})
