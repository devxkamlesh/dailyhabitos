/** The journal against the real tables. */
import type { ChildProcess } from 'node:child_process'
import { getPool, query, queryOne } from '@/lib/db/pg'
import * as journal from '@/lib/journal/store'
import type { EntryInput, Mood } from '@/lib/journal/types'
import { startDatabase } from './start-database'

let server: ChildProcess
const DAY = '2026-12-25'
const entry = (over: Partial<EntryInput> = {}): EntryInput => ({ mood: null, reflection: '', gratitude: '', wins: '', challenges: '', ...over })

let people = 0
async function person() {
  const { id } = (await queryOne<{ id: string }>('insert into account (email, password_hash) values ($1, $2) returning id', [`journal${++people}@example.com`, 'x']))!
  return id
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

it('keeps one entry for each day, which can be changed later and removed', async () => {
  const me = await person()
  expect(await journal.loadEntry(me, DAY)).toMatchObject({ day: DAY, mood: null, reflection: '', version: null })
  const first = await journal.saveEntry(me, DAY, entry({ mood: 4, reflection: 'Walked home.' }), null)
  expect(first).toMatchObject({ saved: true, entry: { mood: 4, reflection: 'Walked home.', gratitude: '' } })
  const second = await journal.saveEntry(me, DAY, entry({ mood: 5, wins: 'Finished.' }), first.entry.version)
  expect(second.saved).toBe(true)
  expect(await journal.loadEntry(me, DAY)).toEqual(second.entry)
  expect(second.entry).toMatchObject({ mood: 5, reflection: '', wins: 'Finished.' })
  // Nothing left of it.
  expect(await journal.saveEntry(me, DAY, entry(), second.entry.version)).toMatchObject({ saved: true, entry: { version: null } })
  expect((await journal.loadOverview(me)).days).toEqual([])
  expect((await journal.saveEntry(me, DAY, entry(), null)).saved).toBe(true)
})

it('never writes over what another device wrote in the meantime', async () => {
  const me = await person()
  const { entry: seen } = await journal.saveEntry(me, DAY, entry({ reflection: 'One' }), null)
  await journal.saveEntry(me, DAY, entry({ reflection: 'Two, on the phone' }), seen.version)
  for (const late of [entry({ reflection: 'Three' }), entry()]) {
    const result = await journal.saveEntry(me, DAY, late, seen.version)
    expect(result).toMatchObject({ saved: false, entry: { reflection: 'Two, on the phone' } })
  }
  // Also when both thought the day was empty.
  const clash = await journal.saveEntry(me, DAY, entry({ reflection: 'Three' }), null)
  expect(clash.saved).toBe(false)
  expect((await journal.saveEntry(me, DAY, entry({ reflection: 'Three' }), clash.entry.version)).saved).toBe(true)
})

it('finds words in any box, and days with a mood', async () => {
  const [me, other] = [await person(), await person()]
  await journal.saveEntry(other, DAY, entry({ reflection: 'Rain' }), null)
  await journal.saveEntry(me, '2026-12-01', entry({ gratitude: 'The RAIN on the roof', mood: 3 }), null)
  await journal.saveEntry(me, '2026-12-02', entry({ challenges: '100% tired, a_b' }), null)
  await journal.saveEntry(me, '2026-12-03', entry({ wins: 'बारिश में चला', mood: 3 }), null)
  const find = async (search: { q?: string; mood?: Mood }) => (await journal.searchEntries(me, search)).entries.map((e) => e.day)
  expect(await find({})).toEqual(['2026-12-03', '2026-12-02', '2026-12-01'])
  expect(await find({ q: 'rain' })).toEqual(['2026-12-01'])
  expect(await find({ q: '100%' })).toEqual(['2026-12-02'])
  // These have a meaning of their own in a database search. Here they are just letters.
  expect(await find({ q: 'a%' })).toEqual([])
  expect(await find({ q: "'" })).toEqual([])
  expect(await find({ q: 'बारिश' })).toEqual(['2026-12-03'])
  expect(await find({ mood: 3 })).toEqual(['2026-12-03', '2026-12-01'])
  expect(await journal.loadMoods(me, '2026-12-02')).toEqual([{ day: '2026-12-03', mood: 3 }])
})

it('comes in pages, and counts days and words', async () => {
  const me = await person()
  await query(
    `insert into journal_entry (account_id, day, mood, reflection) select $1, date '2026-01-01' + n, 4, 'Two  words' from generate_series(0, 44) n`, [me])
  const days: string[] = []
  let page = await journal.searchEntries(me, {})
  for (;;) {
    days.push(...page.entries.map((e) => e.day))
    if (!page.more) break
    page = await journal.searchEntries(me, { before: days.at(-1) })
  }
  expect(new Set(days).size).toBe(45)
  expect(await journal.loadOverview(me)).toMatchObject({ words: 90, days: expect.objectContaining({ length: 45 }) })
})
