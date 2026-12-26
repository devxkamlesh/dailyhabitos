/** The focus timer against the real tables. Time passes by moving the moment a timer ends. */
import type { ChildProcess } from 'node:child_process'
import webpush from 'web-push'
import { getPool, query, queryOne } from '@/lib/db/pg'
import * as focus from '@/lib/focus/store'
import * as habits from '@/lib/habits/store'
import type { HabitInput } from '@/lib/habits/types'
import { unpackHabit } from '@/lib/habits/types'
import { addDevice } from '@/lib/reminders/store'
import { startDatabase } from './start-database'

jest.mock('web-push', () => ({ __esModule: true, default: { sendNotification: jest.fn() } }))
const send = webpush.sendNotification as jest.Mock

let server: ChildProcess
const TODAY = '2026-12-25'
const READ: HabitInput = { name: 'Read', note: null, icon: null, color: null, group: null, kind: 'number', unit: 'minutes', weekdays: 127, target: 30 }
const MEDITATE: HabitInput = { ...READ, name: 'Meditate', kind: 'yes_no', unit: null, target: 1 }
const WATER: HabitInput = { ...READ, name: 'Drink water', unit: 'glasses', target: 8 }

let people = 0
async function person() {
  const { id } = (await queryOne<{ id: string }>('insert into account (email, password_hash) values ($1, $2) returning id', [`focus${++people}@example.com`, 'x']))!
  await query('insert into profile (account_id, name) values ($1, $2)', [id, 'Asha'])
  await habits.createHabits(id, TODAY, [READ, MEDITATE, WATER])
  const [read, meditate, water] = (await habits.loadHabits(id, TODAY)).habits.map((h) => h.id)
  return { id, read, meditate, water }
}
const amount = async (account: string, habitId: string, day = TODAY) =>
  (await habits.loadHabits(account, TODAY)).habits.map(unpackHabit).find((h) => h.id === habitId)!.amounts.get(day) ?? 0
/** As if this much time went by. */
const pass = (account: string, minutes: number) =>
  query('update focus_session set ends_at = ends_at - make_interval(secs => $2::float8 * 60) where account_id = $1 and ends_at is not null', [account, minutes])
const load = (account: string) => focus.loadFocus(account, TODAY)
const start = async (account: string, minutes: number, habitId: string | null = null) => {
  expect(await focus.startTimer(account, TODAY, minutes, habitId)).toBe('started')
  return (await load(account)).timer!
}

beforeAll(async () => {
  const started = await startDatabase()
  server = started.server
  process.env.DATABASE_URL = `${started.address}?sslmode=disable&pool_max=1`
  process.env.VAPID_PRIVATE_KEY = 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw'
}, 60_000)
afterAll(async () => {
  await getPool().end()
  server?.kill()
})
beforeEach(async () => {
  send.mockReset().mockResolvedValue({ statusCode: 201 })
  await query('delete from focus_session')
})

describe('a timer', () => {
  it('goes on while nobody looks, and gives its minutes to the habit once', async () => {
    const me = await person()
    const timer = await start(me.id, 25, me.read)
    expect(timer).toMatchObject({ habitId: me.read, minutes: 25, paused: false })
    expect(timer.left).toBeGreaterThan(24.9 * 60_000)
    await pass(me.id, 10)
    expect((await load(me.id)).timer!.left / 60_000).toBeCloseTo(15, 1)
    expect(await amount(me.id, me.read)).toBe(0)
    await pass(me.id, 15)
    // Several devices and the server notice at the same moment.
    await Promise.all([load(me.id), load(me.id), focus.endDueTimers(), load(me.id)])
    const after = await load(me.id)
    expect(after).toMatchObject({ timer: null, today: { minutes: 25, sessions: 1 }, week: 25, usual: 25 })
    expect(after.sessions).toEqual([expect.objectContaining({ habitId: me.read, minutes: 25, finished: true, day: TODAY })])
    expect(await amount(me.id, me.read)).toBe(25)
    await start(me.id, 15, me.read)
    await pass(me.id, 15)
    await load(me.id)
    expect(await amount(me.id, me.read)).toBe(40)
  })
  it('ticks a yes-or-no habit when it is over, and leaves one that was done already', async () => {
    const me = await person()
    for (let i = 0; i < 2; i++) {
      await start(me.id, 15, me.meditate)
      await pass(me.id, 15)
      await load(me.id)
      expect(await amount(me.id, me.meditate)).toBe(1)
    }
  })
  it('works without a habit, and only for habits that count minutes', async () => {
    const [me, other] = [await person(), await person()]
    expect(await focus.startTimer(me.id, TODAY, 25, me.water)).toBe('no habit')
    expect(await focus.startTimer(me.id, TODAY, 25, other.read)).toBe('no habit')
    expect((await start(me.id, 45)).habitId).toBeNull()
    expect((await load(me.id)).usual).toBe(45)
  })
  it('is only one at a time', async () => {
    const me = await person()
    await start(me.id, 25)
    expect(await focus.startTimer(me.id, TODAY, 15, null)).toBe('busy')
    await pass(me.id, 25)
    expect(await focus.startTimer(me.id, TODAY, 15, null)).toBe('started')
  })
  it('stands still while it is paused', async () => {
    const me = await person()
    const { id } = await start(me.id, 25, me.read)
    await pass(me.id, 10)
    await focus.pauseTimer(me.id, id)
    await pass(me.id, 60)
    const paused = (await load(me.id)).timer!
    expect(paused.paused).toBe(true)
    expect(paused.left / 60_000).toBeCloseTo(15, 1)
    // Goes on the next morning, and then belongs to that day.
    await focus.resumeTimer(me.id, id, '2026-12-26')
    expect((await load(me.id)).timer).toMatchObject({ paused: false })
    await pass(me.id, 15)
    expect((await focus.loadFocus(me.id, '2026-12-26')).today).toEqual({ minutes: 25, sessions: 1 })
    expect(await amount(me.id, me.read, '2026-12-26')).toBe(25)
  })
  it('can be stopped early: whole minutes count', async () => {
    const me = await person()
    let { id } = await start(me.id, 25, me.read)
    await pass(me.id, 12.5)
    await focus.stopTimer(me.id, id)
    await focus.stopTimer(me.id, id)
    expect(await load(me.id)).toMatchObject({ timer: null, today: { minutes: 12, sessions: 1 }, sessions: [{ minutes: 12, finished: false }] })
    expect(await amount(me.id, me.read)).toBe(12)
    // A yes-or-no habit is not done after half of it.
    ;({ id } = await start(me.id, 25, me.meditate))
    await pass(me.id, 5)
    await focus.pauseTimer(me.id, id)
    await focus.stopTimer(me.id, id)
    expect(await amount(me.id, me.meditate)).toBe(0)
    // Pressed by mistake.
    ;({ id } = await start(me.id, 25, me.read))
    await focus.stopTimer(me.id, id)
    expect((await load(me.id)).sessions).toHaveLength(2)
  })
  it('belongs to one person, and outlives its habit', async () => {
    const [me, other] = [await person(), await person()]
    const { id } = await start(me.id, 25, me.read)
    await focus.stopTimer(other.id, id)
    await focus.pauseTimer(other.id, id)
    expect((await load(me.id)).timer).toMatchObject({ id, paused: false })
    await habits.deleteHabit(me.id, me.read)
    await pass(me.id, 25)
    expect(await load(me.id)).toMatchObject({ timer: null, today: { minutes: 25 }, sessions: [{ habitId: null }] })
  })
})

describe('the server', () => {
  const withDevice = async () => {
    const me = await person()
    await query(`insert into session (id, account_id, expires_at) values ($1, $2, now() + interval '1 day')`, [`focus-${me.id}`, me.id])
    await addDevice(me.id, `focus-${me.id}`, { endpoint: `https://fcm.googleapis.com/${me.id}`, p256dh: 'k', auth: 'a' }, null)
    return me
  }
  const notices = () => send.mock.calls.map(([, text]) => JSON.parse(text))
  it('ends a timer when no app is open, and says so once', async () => {
    const me = await withDevice()
    await start(me.id, 25, me.read)
    const { next } = await focus.endDueTimers()
    expect((next!.getTime() - Date.now()) / 60_000).toBeCloseTo(25, 0)
    await pass(me.id, 25.2)
    expect(await focus.endDueTimers()).toEqual({ ended: 1, next: null })
    await focus.endDueTimers()
    expect(notices()).toEqual([{ title: 'Your focus time is over', body: '25 minutes for Read. Well done.', tag: 'focus', page: '/focus' }])
    expect(await amount(me.id, me.read)).toBe(25)
  })
  it('leaves the first seconds to an open app, and stays silent when that came first, much later, or when all is switched off', async () => {
    const me = await withDevice()
    await start(me.id, 25)
    await pass(me.id, 25.02)
    expect((await focus.endDueTimers()).ended).toBe(0)
    await load(me.id)
    await start(me.id, 25)
    await pass(me.id, 25 + 90)
    expect((await focus.endDueTimers()).ended).toBe(1)
    await query('update profile set push_reminders = false where account_id = $1', [me.id])
    await start(me.id, 25)
    await pass(me.id, 26)
    expect((await focus.endDueTimers()).ended).toBe(1)
    expect(send).not.toHaveBeenCalled()
  })
})

it('adds up days', async () => {
  const me = await person()
  for (const [day, seconds] of [['2026-12-24', 90], ['2026-12-24', 90], ['2026-12-25', 1500], ['2026-11-01', 600]] as const) {
    await query(`insert into focus_session (account_id, day, planned_minutes, focused_seconds, status, ended_at) values ($1, $2, 25, $3, 'done', now())`, [me.id, day, seconds])
  }
  expect(await focus.loadFocusDays(me.id, '2026-12-01')).toEqual([{ day: '2026-12-24', minutes: 3, sessions: 2 }, { day: '2026-12-25', minutes: 25, sessions: 1 }])
  expect(await load(me.id)).toMatchObject({ week: 28, today: { minutes: 25 }, days: [{ day: '2026-12-24', minutes: 3 }, { day: '2026-12-25', minutes: 25 }] })
})
