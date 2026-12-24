import { isPushService, pushKey } from '@/lib/reminders/push'
import { noticeFor } from '@/lib/reminders/store'
import { isClock, isQuiet } from '@/lib/reminders/times'
import { habitInput, tickChanges } from '@/lib/habits/input'

describe('times', () => {
  it('are hours and minutes', () => {
    expect(['00:00', '08:05', '23:59'].every(isClock)).toBe(true)
    expect(['24:00', '8:05', '08:60', '08:00:00', '', null, 800].some(isClock)).toBe(false)
  })
  it('are quiet over midnight, up to the last minute', () => {
    const night = { from: '22:00', until: '07:00' }
    expect(['22:00', '23:30', '00:00', '06:59'].every((at) => isQuiet(at, night))).toBe(true)
    expect(['07:00', '12:00', '21:59'].some((at) => isQuiet(at, night))).toBe(false)
    expect(isQuiet('13:00', { from: '12:00', until: '14:00' })).toBe(true)
    expect(isQuiet('14:00', { from: '12:00', until: '14:00' })).toBe(false)
    expect(isQuiet('13:00', null)).toBe(false)
  })
  it('of a habit are sorted, each once, and stay out when they were not sent', () => {
    const habit = { name: 'Read', kind: 'yes_no', weekdays: 127 }
    expect(habitInput.parse({ ...habit, reminders: ['21:00', '08:00', '21:00'] }).reminders).toEqual(['08:00', '21:00'])
    expect(habitInput.parse(habit).reminders).toBeUndefined()
    expect(habitInput.safeParse({ ...habit, reminders: ['25:00'] }).success).toBe(false)
    expect(habitInput.safeParse({ ...habit, reminders: ['01:00', '02:00', '03:00', '04:00', '05:00', '06:00'] }).success).toBe(false)
  })
})

describe('where notifications may be sent', () => {
  it('is only a push service', () => {
    for (const good of [
      'https://fcm.googleapis.com/fcm/send/abc', 'https://web.push.apple.com/abc',
      'https://updates.push.services.mozilla.com/wpush/v2/abc', 'https://wns2-by3p.notify.windows.com/w/?token=abc',
    ]) expect([good, isPushService(good)]).toEqual([good, true])
    for (const bad of [
      'http://fcm.googleapis.com/x', 'https://localhost/x', 'https://10.0.0.1/x', 'https://fcm.googleapis.com.evil.example/x',
      'https://evilfcm.googleapis.com.example/x', 'https://evilpush.apple.com/x', 'https://fcm.googleapis.com:8080/x', 'not an address',
    ]) expect([bad, isPushService(bad)]).toEqual([bad, false])
  })
  it('has a key that follows from the private one', () => {
    delete process.env.VAPID_PRIVATE_KEY
    expect(pushKey()).toBeNull()
    // The example pair from the standard, RFC 8291.
    process.env.VAPID_PRIVATE_KEY = 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw'
    expect(pushKey()).toBe('BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8')
    delete process.env.VAPID_PRIVATE_KEY
  })
})

describe('what a reminder says', () => {
  const read = { accountId: 'a', habitId: 'h', name: 'Read', kind: 'yes_no' as const, unit: null, day: '2026-12-25', amount: 0, step: { startsOn: '2026-12-01', weekdays: 127, target: 1 } }
  it('is about one habit, which can be ticked from it', () => {
    expect(noticeFor([read])).toMatchObject({ title: 'Read', tick: { accountId: 'a', habitId: 'h', day: '2026-12-25' } })
  })
  it('says how far a number is', () => {
    const water = { ...read, name: 'Drink water', kind: 'number' as const, unit: 'glasses', amount: 3, step: { ...read.step, target: 8 } }
    expect(noticeFor([water])).toMatchObject({ title: 'Drink water', body: '3 of 8 glasses so far.' })
    expect(noticeFor([water]).tick).toBeUndefined()
    expect(noticeFor([{ ...water, unit: null }]).body).toBe('3 of 8 so far.')
  })
  it('is one for several habits', () => {
    const names = (n: number) => ['A', 'B', 'C', 'D', 'E', 'F'].slice(0, n).map((name) => ({ ...read, name }))
    expect(noticeFor(names(2))).toMatchObject({ title: '2 habits to do', body: 'A, B' })
    expect(noticeFor(names(6))).toMatchObject({ title: '6 habits to do', body: 'A, B, C, D and 2 more' })
  })
})

describe('ticks that were sent', () => {
  const id = '0193f000-0000-7000-8000-000000000000'
  const tick = { habitId: id, day: '2026-12-25', amount: 1 }
  it('are at most a year old and never from the future', () => {
    expect(tickChanges.parse({ accountId: id, ticks: [{ ...tick, ago: 1e15 }] }).ticks[0].ago).toBe(366 * 86_400_000)
    expect(tickChanges.safeParse({ accountId: id, ticks: [{ ...tick, ago: -5 }] }).success).toBe(false)
    expect(tickChanges.safeParse({ accountId: id, ticks: [] }).success).toBe(false)
  })
})
