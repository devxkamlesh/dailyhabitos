/** Habits and ticks against the real tables, in a throwaway database in memory. */
import type { ChildProcess } from 'node:child_process'
import { getPool, query, queryOne } from '@/lib/db/pg'
import { addDays } from '@/lib/habits/day'
import { consistency, streaks } from '@/lib/habits/rules'
import * as store from '@/lib/habits/store'
import { unpackHabit, type HabitInput } from '@/lib/habits/types'
import { startDatabase } from './start-database'

let server: ChildProcess
const MONDAY = '2026-12-07'
const DAILY: HabitInput = { name: 'Read', note: null, icon: 'book', color: '#6366f1', group: 'Evening', kind: 'yes_no', unit: null, weekdays: 127, target: 1 }
const WATER: HabitInput = { ...DAILY, name: 'Drink water', kind: 'number', unit: 'glasses', target: 8 }

/** One change to one day, made just now. False when there is no such habit. */
async function setTick(account: string, habitId: string, day: string, change: { amount: number } | { note: string }) {
  if ('note' in change) return store.saveNote(account, habitId, day, change.note)
  return (await store.saveTicks(account, [{ habitId, day, amount: change.amount }])).length > 0
}

let people = 0
async function person() {
  const { id } = (await queryOne<{ id: string }>('insert into account (email, password_hash) values ($1, $2) returning id', [`habits${++people}@example.com`, 'x']))!
  await query('insert into profile (account_id, name) values ($1, $2)', [id, 'Asha'])
  return id
}
const load = async (account: string, today: string) => (await store.loadHabits(account, today)).habits.map(unpackHabit)
async function withHabit(input: HabitInput = DAILY, today = MONDAY) {
  const account = await person()
  await store.createHabits(account, today, [input])
  return { account, id: (await load(account, today))[0].id }
}
const tickDays = async (account: string, id: string, from: string, count: number, amount = 1) => {
  for (let i = 0; i < count; i++) await setTick(account, id, addDays(from, i), { amount })
}

beforeAll(async () => {
  const started = await startDatabase()
  server = started.server
  process.env.DATABASE_URL = `${started.address}?sslmode=disable&pool_max=1`
}, 60_000)
afterAll(async () => {
  await getPool().end()
  server?.kill()
})

describe('adding', () => {
  it('keeps the order, starts today and notes the first day', async () => {
    const account = await person()
    await store.createHabits(account, MONDAY, [DAILY, WATER])
    await store.createHabits(account, MONDAY, [{ ...DAILY, name: 'Walk' }])
    const habits = await load(account, MONDAY)
    expect(habits.map((h) => h.name)).toEqual(['Read', 'Drink water', 'Walk'])
    expect(habits[1]).toMatchObject({ kind: 'number', unit: 'glasses', group: 'Evening', schedule: [{ startsOn: MONDAY, weekdays: 127, target: 8, paused: false }] })
    expect((await queryOne('select onboarded_at from profile where account_id = $1', [account]))?.onboarded_at).toBeInstanceOf(Date)
  })
  it('may start earlier, but not in the future', async () => {
    const early = await withHabit({ ...DAILY, startsOn: '2026-11-01' })
    expect((await load(early.account, MONDAY))[0].schedule[0].startsOn).toBe('2026-11-01')
    const late = await withHabit({ ...DAILY, startsOn: '2027-01-01' })
    expect((await load(late.account, MONDAY))[0].schedule[0].startsOn).toBe(MONDAY)
  })
  it('stops at the limit, and adds none of a list that is too long', async () => {
    const account = await person()
    for (let i = 0; i < 4; i++) await store.createHabits(account, MONDAY, Array(20).fill(DAILY))
    expect(await store.createHabits(account, MONDAY, Array(19).fill(DAILY))).toBe(true)
    expect(await store.createHabits(account, MONDAY, [DAILY, DAILY])).toBe(false)
    expect(await load(account, MONDAY)).toHaveLength(99)
  })
})

describe('ticking', () => {
  it('ticks, undoes, and keeps the note', async () => {
    const { account, id } = await withHabit()
    await setTick(account, id, MONDAY, { amount: 1 })
    await setTick(account, id, MONDAY, { note: 'Ten pages' })
    expect((await load(account, MONDAY))[0].amounts.get(MONDAY)).toBe(1)
    await setTick(account, id, MONDAY, { amount: 0 })
    expect((await load(account, MONDAY))[0].amounts.size).toBe(0)
    expect(await store.listNotes(account, id)).toEqual([{ day: MONDAY, note: 'Ten pages' }])
    await setTick(account, id, MONDAY, { note: '' })
    expect(await store.listNotes(account, id)).toEqual([])
  })
  it('puts the streak right when yesterday is fixed', async () => {
    const { account, id } = await withHabit()
    await tickDays(account, id, MONDAY, 3)
    await setTick(account, id, '2026-12-11', { amount: 1 })
    expect(streaks(await load(account, '2026-12-11'), '2026-12-11').current).toBe(1)
    await setTick(account, id, '2026-12-10', { amount: 1 })
    expect(streaks(await load(account, '2026-12-11'), '2026-12-11').current).toBe(5)
  })
})

describe('ticks that arrive late', () => {
  const HOUR = 3_600_000
  const amountOf = async (account: string) => (await load(account, MONDAY))[0].amounts.get(MONDAY) ?? 0
  it('do not undo what another device did since, and hear what is saved', async () => {
    const { account, id } = await withHabit(WATER)
    const tick = { habitId: id, day: MONDAY }
    expect(await store.saveTicks(account, [{ ...tick, amount: 5 }])).toEqual([{ ...tick, amount: 5 }])
    // Made two hours ago, on a phone that only now has internet.
    expect(await store.saveTicks(account, [{ ...tick, amount: 2, ago: 2 * HOUR }])).toEqual([{ ...tick, amount: 5 }])
    expect(await amountOf(account)).toBe(5)
  })
  it('count when nothing newer is there', async () => {
    const { account, id } = await withHabit(WATER)
    const tick = { habitId: id, day: MONDAY }
    await store.saveTicks(account, [{ ...tick, amount: 2, ago: 5 * HOUR }])
    await store.saveTicks(account, [{ ...tick, amount: 4, ago: 2 * HOUR }])
    await store.saveTicks(account, [{ ...tick, amount: 3, ago: 3 * HOUR }])
    expect(await amountOf(account)).toBe(4)
    // An undo is a change like any other.
    await store.saveTicks(account, [{ ...tick, amount: 0 }])
    await store.saveTicks(account, [{ ...tick, amount: 8, ago: HOUR }])
    expect(await amountOf(account)).toBe(0)
  })
  it('are not held back by a note', async () => {
    const { account, id } = await withHabit()
    await store.saveNote(account, id, MONDAY, 'Written on another device')
    await store.saveTicks(account, [{ habitId: id, day: MONDAY, amount: 1, ago: HOUR }])
    expect(await amountOf(account)).toBe(1)
    expect(await store.listNotes(account, id)).toHaveLength(1)
  })
  it('take the last of two for one day, and leave out habits that are gone', async () => {
    const { account, id } = await withHabit(WATER)
    const gone = '0193f000-0000-7000-8000-000000000000'
    expect(await store.saveTicks(account, [
      { habitId: id, day: MONDAY, amount: 1 }, { habitId: gone, day: MONDAY, amount: 1 }, { habitId: id, day: MONDAY, amount: 2 },
    ])).toEqual([{ habitId: id, day: MONDAY, amount: 2 }])
  })
})

describe('other people', () => {
  it('cannot see, tick, change, pause, move or delete a habit', async () => {
    const { account, id } = await withHabit()
    const other = await person()
    expect(await load(other, MONDAY)).toEqual([])
    expect(await setTick(other, id, MONDAY, { amount: 1 })).toBe(false)
    expect(await store.updateHabit(other, id, MONDAY, { ...DAILY, name: 'Mine now' })).toBe(false)
    expect(await store.pauseHabit(other, id, MONDAY, true)).toBe(false)
    expect(await store.deleteHabit(other, id)).toBe(false)
    await store.orderHabits(other, [id])
    expect(await store.listNotes(other, id)).toEqual([])
    const [habit] = await load(account, MONDAY)
    expect(habit).toMatchObject({ name: 'Read', schedule: [{ startsOn: MONDAY, weekdays: 127, target: 1, paused: false }] })
    expect(habit.amounts.size).toBe(0)
  })
})

describe('changing', () => {
  it('leaves the past as it was lived', async () => {
    const { account, id } = await withHabit()
    await tickDays(account, id, MONDAY, 5) // Monday to Friday
    const nextMonday = addDays(MONDAY, 7)
    await store.updateHabit(account, id, nextMonday, { ...DAILY, name: 'Read more', weekdays: 31 })
    const habits = await load(account, nextMonday)
    expect(habits[0]).toMatchObject({ name: 'Read more', schedule: [{ startsOn: MONDAY, weekdays: 127 }, { startsOn: nextMonday, weekdays: 31 }] })
    // The missed weekend was due back then, so it is still a miss.
    expect(streaks(habits, nextMonday)).toMatchObject({ current: 0, longest: 5 })
  })
  it('keeps one set of rules for one day, and adds none when only the name changed', async () => {
    const { account, id } = await withHabit()
    await store.updateHabit(account, id, MONDAY, { ...DAILY, weekdays: 31 })
    await store.updateHabit(account, id, MONDAY, { ...DAILY, weekdays: 21 })
    await store.updateHabit(account, id, addDays(MONDAY, 3), { ...DAILY, weekdays: 21, name: 'New name' })
    expect((await load(account, MONDAY))[0].schedule).toEqual([{ startsOn: MONDAY, weekdays: 21, target: 1, paused: false }])
  })
  it('does not take away a day that is already done', async () => {
    const { account, id } = await withHabit(WATER)
    await setTick(account, id, MONDAY, { amount: 8 })
    await store.updateHabit(account, id, MONDAY, { ...WATER, target: 10 })
    let [habit] = await load(account, MONDAY)
    expect(habit.schedule).toEqual([{ startsOn: MONDAY, weekdays: 127, target: 8, paused: false }, { startsOn: '2026-12-08', weekdays: 127, target: 10, paused: false }])
    // Changing your mind the same day replaces what was waiting for tomorrow.
    await store.updateHabit(account, id, MONDAY, WATER)
    ;[habit] = await load(account, MONDAY)
    expect(habit.schedule).toEqual([{ startsOn: MONDAY, weekdays: 127, target: 8, paused: false }])
  })
  it('moves the first day in both directions', async () => {
    const { account, id } = await withHabit()
    await store.updateHabit(account, id, addDays(MONDAY, 2), { ...DAILY, weekdays: 31, startsOn: MONDAY })
    await store.updateHabit(account, id, addDays(MONDAY, 2), { ...DAILY, weekdays: 31, startsOn: '2026-12-01' })
    expect((await load(account, MONDAY))[0].schedule).toEqual([
      { startsOn: '2026-12-01', weekdays: 127, target: 1, paused: false }, { startsOn: '2026-12-09', weekdays: 31, target: 1, paused: false },
    ])
    await store.updateHabit(account, id, addDays(MONDAY, 5), { ...DAILY, weekdays: 31, startsOn: '2026-12-10' })
    expect((await load(account, MONDAY))[0].schedule).toEqual([{ startsOn: '2026-12-10', weekdays: 31, target: 1, paused: false }])
  })
  it('changes the order', async () => {
    const account = await person()
    await store.createHabits(account, MONDAY, ['A', 'B', 'C'].map((name) => ({ ...DAILY, name })))
    const [a, b, c] = (await load(account, MONDAY)).map((h) => h.id)
    await store.orderHabits(account, [c, a, b])
    expect((await load(account, MONDAY)).map((h) => h.name)).toEqual(['C', 'A', 'B'])
  })
})

describe('pausing', () => {
  it('rests, without breaking the streak, and starts again with the days it has', async () => {
    const { account, id } = await withHabit({ ...DAILY, weekdays: 31 })
    await tickDays(account, id, MONDAY, 3)
    await store.pauseHabit(account, id, '2026-12-10', true)
    // Saving other changes while it is paused does not start it.
    await store.updateHabit(account, id, '2026-12-14', { ...DAILY, name: 'Renamed', weekdays: 21 })
    expect(streaks(await load(account, '2026-12-20'), '2026-12-20').current).toBe(3)
    await store.pauseHabit(account, id, '2026-12-21', false)
    await setTick(account, id, '2026-12-21', { amount: 1 })
    const habits = await load(account, '2026-12-21')
    expect(habits[0].schedule.map((s) => [s.startsOn, s.weekdays, s.paused])).toEqual([
      [MONDAY, 31, false], ['2026-12-10', 31, true], ['2026-12-14', 21, true], ['2026-12-21', 21, false],
    ])
    expect(streaks(habits, '2026-12-21').current).toBe(4)
    expect(consistency(habits, '2026-12-21').percent).toBe(100)
  })
  it('remembers the days, also when it is paused on its first day', async () => {
    const { account, id } = await withHabit({ ...DAILY, weekdays: 21 })
    await store.pauseHabit(account, id, MONDAY, true)
    await store.pauseHabit(account, id, MONDAY, false)
    expect((await load(account, MONDAY))[0].schedule).toEqual([{ startsOn: MONDAY, weekdays: 21, target: 1, paused: false }])
  })
  it('counts today when today was done before the pause', async () => {
    const { account, id } = await withHabit()
    await setTick(account, id, MONDAY, { amount: 1 })
    await store.pauseHabit(account, id, MONDAY, true)
    expect(streaks(await load(account, MONDAY), MONDAY).current).toBe(1)
    await store.pauseHabit(account, id, MONDAY, false)
    expect((await load(account, MONDAY))[0].schedule).toEqual([{ startsOn: MONDAY, weekdays: 127, target: 1, paused: false }])
  })
})

describe('badges', () => {
  it('are written down once reached, and stay after the habit is gone', async () => {
    const { account, id } = await withHabit()
    await tickDays(account, id, MONDAY, 6)
    expect((await store.loadHabits(account, '2026-12-12')).badges).toEqual([])
    await setTick(account, id, '2026-12-13', { amount: 1 })
    expect((await store.loadHabits(account, '2026-12-20')).badges).toEqual([[7, '2026-12-13']])
    expect(await store.deleteHabit(account, id)).toBe(true)
    expect(await store.loadHabits(account, '2026-12-20')).toMatchObject({ habits: [], badges: [[7, '2026-12-13']] })
    expect(await query('select 1 from tick where account_id = $1', [account])).toEqual([])
  })
})
