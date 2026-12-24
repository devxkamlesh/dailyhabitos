/** Reminders against the real tables, with a stand-in for the push services. */
import type { ChildProcess } from 'node:child_process'
import webpush from 'web-push'
import { getPool, query, queryOne } from '@/lib/db/pg'
import * as habits from '@/lib/habits/store'
import type { HabitInput } from '@/lib/habits/types'
import { addDevice, moveReminders, sendDueReminders } from '@/lib/reminders/store'
import { startDatabase } from './start-database'

jest.mock('web-push', () => ({ __esModule: true, default: { sendNotification: jest.fn() } }))
const send = webpush.sendNotification as jest.Mock

let server: ChildProcess
const HABIT: HabitInput = { name: 'Read', note: null, icon: null, color: null, group: null, kind: 'yes_no', unit: null, weekdays: 127, target: 1, reminders: ['08:00'] }
/** The next Monday that is far enough away, so that these tests do not depend on the day they run. */
const MONDAY = (() => {
  const day = new Date(Date.now() + 14 * 86_400_000)
  day.setUTCDate(day.getUTCDate() + ((8 - day.getUTCDay()) % 7))
  return day.toISOString().slice(0, 10)
})()
const FIRST_DAY = '2026-12-01'

let people = 0
async function person(zone = 'Asia/Kolkata') {
  const { id } = (await queryOne<{ id: string }>('insert into account (email, password_hash) values ($1, $2) returning id', [`remind${++people}@example.com`, 'x']))!
  await query('insert into profile (account_id, name, time_zone) values ($1, $2, $3)', [id, 'Asha', zone])
  await query(`insert into session (id, account_id, expires_at) values ($1, $2, now() + interval '30 days')`, [`session-${id}`, id])
  await addDevice(id, `session-${id}`, { endpoint: `https://fcm.googleapis.com/${id}`, p256dh: 'key', auth: 'auth' }, 'Test')
  return id
}
async function withHabits(inputs: Partial<HabitInput>[], zone?: string) {
  const account = await person(zone)
  await habits.createHabits(account, MONDAY, inputs.map((input) => ({ ...HABIT, startsOn: FIRST_DAY, ...input })))
  const ids = (await habits.loadHabits(account, MONDAY)).habits.map((h) => h.id)
  return { account, ids }
}
/** Pretends that every reminder of this person was planned for the Monday, whatever today is. */
const planFor = (account: string, zone = 'Asia/Kolkata', day = MONDAY) =>
  query('update reminder set next_at = ($2::date + at) at time zone $3 where account_id = $1', [account, day, zone])
const at = (clock: string, offset = '+05:30', day = MONDAY) => new Date(`${day}T${clock}:00${offset}`)
const sentTexts = () => send.mock.calls.map(([, text]) => JSON.parse(text))
const nextOf = async (account: string) => (await query<{ next_at: Date }>('select next_at from reminder where account_id = $1 order by at', [account])).map((r) => r.next_at.toISOString())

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
  await query('delete from reminder')
  jest.spyOn(console, 'error').mockImplementation(() => undefined)
})
afterEach(() => jest.restoreAllMocks())

describe('the next time on a clock', () => {
  const next = async (clock: string, zone: string, since: string) =>
    (await queryOne<{ t: Date }>('select next_time($1, $2, $3) as t', [clock, zone, since]))!.t.toISOString()
  it('is later today, or tomorrow', async () => {
    expect(await next('08:00', 'Asia/Kolkata', '2026-12-25T02:00:00Z')).toBe('2026-12-25T02:30:00.000Z')
    expect(await next('08:00', 'Asia/Kolkata', '2026-12-25T02:30:00Z')).toBe('2026-12-26T02:30:00.000Z')
    expect(await next('08:00', 'America/New_York', '2026-12-25T02:00:00Z')).toBe('2026-12-25T13:00:00.000Z')
    expect(await next('00:30', 'Pacific/Kiritimati', '2026-12-25T12:00:00Z')).toBe('2026-12-26T10:30:00.000Z')
  })
  it('stays at eight when summer time begins and ends', async () => {
    expect(await next('08:00', 'Europe/Berlin', '2027-03-27T12:00:00Z')).toBe('2027-03-28T06:00:00.000Z')
    expect(await next('08:00', 'Europe/Berlin', '2027-10-30T12:00:00Z')).toBe('2027-10-31T07:00:00.000Z')
    // 02:30 does not exist on this day, so it comes an hour later instead of never.
    expect(await next('02:30', 'Europe/Berlin', '2027-03-27T12:00:00Z')).toBe('2027-03-28T01:30:00.000Z')
  })
})

describe('sending', () => {
  it('sends once, at the time on the clock of the person, and plans the next day', async () => {
    const { account, ids } = await withHabits([{}])
    await planFor(account)
    expect((await sendDueReminders(at('07:59'))).sent).toBe(0)
    const { sent, next } = await sendDueReminders(at('08:00'))
    expect(sent).toBe(1)
    expect(sentTexts()).toEqual([expect.objectContaining({ title: 'Read', tick: { accountId: account, habitId: ids[0], day: MONDAY } })])
    expect(next!.getTime() - at('08:00').getTime()).toBe(86_400_000)
    expect((await sendDueReminders(at('08:01'))).sent).toBe(0)
  })
  it('stays silent when it is done, resting, paused, or already too late', async () => {
    const done = await withHabits([{}])
    await habits.saveTicks(done.account, [{ habitId: done.ids[0], day: MONDAY, amount: 1 }])
    const resting = await withHabits([{ weekdays: 96 }])
    const paused = await withHabits([{}])
    await habits.pauseHabit(paused.account, paused.ids[0], FIRST_DAY, true)
    for (const { account } of [done, resting, paused]) await planFor(account)
    expect((await sendDueReminders(at('08:00'))).sent).toBe(0)

    const late = await withHabits([{}])
    await planFor(late.account)
    expect((await sendDueReminders(at('09:01'))).sent).toBe(0)
    expect(send).not.toHaveBeenCalled()
    // It is planned again for tomorrow all the same.
    expect(await nextOf(late.account)).toEqual([new Date(at('08:00').getTime() + 86_400_000).toISOString()])
  })
  it('reminds when only a part is done, and says how much', async () => {
    const { account, ids } = await withHabits([{ name: 'Drink water', kind: 'number', unit: 'glasses', target: 8 }])
    await habits.saveTicks(account, [{ habitId: ids[0], day: MONDAY, amount: 3 }])
    await planFor(account)
    await sendDueReminders(at('08:00'))
    expect(sentTexts()[0]).toMatchObject({ title: 'Drink water', body: '3 of 8 glasses so far.' })
  })
  it('puts habits with the same time in one notification', async () => {
    const { account } = await withHabits([{}, { name: 'Stretch' }, { name: 'Walk', reminders: ['09:00'] }])
    await planFor(account)
    await sendDueReminders(at('08:00'))
    expect(sentTexts()).toEqual([expect.objectContaining({ title: '2 habits to do', body: 'Read, Stretch' })])
  })
  it('respects quiet hours, the switch for all, bans, and accounts that are going away', async () => {
    const changes = [
      `update profile set quiet_from = '22:00', quiet_until = '08:30' where account_id = $1`,
      'update profile set push_reminders = false where account_id = $1',
      'update account set banned_at = now() where id = $1',
      `update account set delete_at = now() + interval '7 days' where id = $1`,
    ]
    for (const change of changes) {
      const { account } = await withHabits([{}])
      await query(change, [account])
      await planFor(account)
      expect([change, (await sendDueReminders(at('08:00'))).sent]).toEqual([change, 0])
    }
  })
})

describe('changing', () => {
  it('keeps the times that stay, adds new ones, and forgets the rest', async () => {
    const { account, ids } = await withHabits([{ reminders: ['08:00', '20:00'] }])
    await planFor(account)
    const [morning] = await nextOf(account)
    await habits.updateHabit(account, ids[0], MONDAY, { ...HABIT, reminders: ['08:00', '12:00'] })
    expect((await habits.loadHabits(account, MONDAY)).habits[0].reminders).toEqual(['08:00', '12:00'])
    expect((await nextOf(account))[0]).toBe(morning)
    // A change that does not mention them leaves them alone.
    await habits.updateHabit(account, ids[0], MONDAY, { ...HABIT, name: 'Read more', reminders: undefined })
    expect((await habits.loadHabits(account, MONDAY)).habits[0].reminders).toEqual(['08:00', '12:00'])
    await habits.updateHabit(account, ids[0], MONDAY, { ...HABIT, reminders: [] })
    expect((await habits.loadHabits(account, MONDAY)).habits[0].reminders).toEqual([])
  })
  it('moves with the person to another time zone', async () => {
    const { account } = await withHabits([{}])
    await query(`update profile set time_zone = 'America/New_York' where account_id = $1`, [account])
    await moveReminders(account)
    const [next] = await nextOf(account)
    expect(new Date(next).toLocaleTimeString('en-GB', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit' })).toBe('08:00')
  })
})

describe('devices', () => {
  const devices = (account: string) => query('select endpoint, failures from device where account_id = $1', [account])
  it('are forgotten when the browser took its permission back, and after ten failures', async () => {
    const { account } = await withHabits([{}])
    send.mockRejectedValue({ statusCode: 500 })
    await planFor(account)
    await sendDueReminders(at('08:00'))
    expect(await devices(account)).toMatchObject([{ failures: 1 }])
    send.mockRejectedValue({ statusCode: 410 })
    await planFor(account)
    await sendDueReminders(at('08:00'))
    expect(await devices(account)).toEqual([])
  })
  it('stop with the login they came from', async () => {
    const { account } = await withHabits([{}])
    await query('update session set expires_at = now() where account_id = $1', [account])
    await planFor(account)
    expect((await sendDueReminders(at('08:00'))).sent).toBe(0)
    await query('delete from session where account_id = $1', [account])
    expect(await devices(account)).toEqual([])
  })
  it('belong to whoever used them last, and there are at most ten', async () => {
    const [me, other] = [await person(), await person()]
    await addDevice(other, `session-${other}`, { endpoint: `https://fcm.googleapis.com/${me}`, p256dh: 'k', auth: 'a' }, null)
    expect(await devices(me)).toEqual([])
    for (let i = 0; i < 12; i++) await addDevice(me, `session-${me}`, { endpoint: `https://fcm.googleapis.com/${me}/${i}`, p256dh: 'k', auth: 'a' }, null)
    expect(await devices(me)).toHaveLength(10)
  })
})
