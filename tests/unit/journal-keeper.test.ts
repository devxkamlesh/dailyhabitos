/** Saving the journal while somebody writes: nothing may be lost, and nothing written over in silence. */
import { AFTER_TYPING, createKeeper, wordsIn } from '@/lib/journal/keeper'
import { emptyEntry, isEmpty, type Entry } from '@/lib/journal/types'

const DAY = '2026-12-25'
const flush = () => jest.advanceTimersByTimeAsync(0)

/** A server with one table, whose connection can be cut before or after a save. */
function setup() {
  const table = new Map<string, Entry>()
  let versions = 0
  const line = { cut: null as null | 'before' | 'after', status: 0, slow: 0 }
  const save = jest.fn(async (entry: Entry) => {
    if (line.slow) await new Promise((done) => setTimeout(done, line.slow))
    if (line.cut === 'before') return { success: false, error: 'No answer', status: line.status }
    const there = table.get(entry.day) ?? emptyEntry(entry.day)
    if (there.version !== entry.version) return { success: true, data: { saved: false, entry: there } }
    const next = isEmpty(entry) ? emptyEntry(entry.day) : { ...entry, version: String(++versions) }
    table.set(entry.day, next)
    return line.cut === 'after' ? { success: false, error: 'No answer', status: 0 } : { success: true, data: { saved: true, entry: next } }
  })
  const load = jest.fn(async (day: string) => (line.cut ? { success: false, error: 'No answer', status: 0 } : { success: true, data: table.get(day) ?? emptyEntry(day) }))
  const onSaved = jest.fn()
  const keeper = createKeeper({ load, save }, onSaved)
  /** Another device writes. */
  const elsewhere = (reflection: string) => table.set(DAY, { ...emptyEntry(DAY), reflection, version: String(++versions) })
  return { table, line, save, load, keeper, elsewhere, onSaved, text: () => table.get(DAY)?.reflection, state: () => keeper.get(DAY)!.state }
}

beforeEach(() => void jest.useFakeTimers())
afterEach(() => void jest.useRealTimers())

it('saves once, a moment after the last letter', async () => {
  const { keeper, save, text, state, onSaved } = setup()
  await keeper.open(DAY)
  for (const reflection of ['H', 'He', 'Hello ']) {
    keeper.edit(DAY, { reflection })
    await jest.advanceTimersByTimeAsync(AFTER_TYPING - 100)
  }
  expect(save).not.toHaveBeenCalled()
  expect(keeper.unsaved()).toBe(true)
  await jest.advanceTimersByTimeAsync(200)
  expect(save).toHaveBeenCalledTimes(1)
  expect(text()).toBe('Hello ')
  expect([state(), keeper.unsaved()]).toEqual(['saved', false])
  expect(onSaved).toHaveBeenCalledTimes(1)
})

it('keeps what is typed while it saves, and saves that too', async () => {
  const { keeper, line, save, text, state } = setup()
  await keeper.open(DAY)
  line.slow = 500
  keeper.edit(DAY, { reflection: 'One' })
  await jest.advanceTimersByTimeAsync(AFTER_TYPING + 100)
  keeper.edit(DAY, { reflection: 'One two' })
  expect(keeper.get(DAY)!.entry.reflection).toBe('One two')
  await jest.advanceTimersByTimeAsync(5000)
  expect([text(), state()]).toEqual(['One two', 'saved'])
  expect(save).toHaveBeenCalledTimes(2)
})

it('goes on saving a day after another one was opened', async () => {
  const { keeper, table } = setup()
  await keeper.open(DAY)
  keeper.edit(DAY, { mood: 4 })
  await keeper.open('2026-12-24')
  keeper.edit('2026-12-24', { wins: 'Rested' })
  await jest.advanceTimersByTimeAsync(AFTER_TYPING)
  expect(table.get(DAY)!.mood).toBe(4)
  expect(table.get('2026-12-24')!.wins).toBe('Rested')
})

it('tries again until it works', async () => {
  const { keeper, line, text, state } = setup()
  await keeper.open(DAY)
  line.cut = 'before'
  keeper.edit(DAY, { reflection: 'On the train' })
  await jest.advanceTimersByTimeAsync(20_000)
  expect([state(), keeper.unsaved(), keeper.get(DAY)!.entry.reflection]).toEqual(['failed', true, 'On the train'])
  line.cut = null
  await jest.advanceTimersByTimeAsync(30_000)
  expect([text(), state()]).toEqual(['On the train', 'saved'])
})

it('does not go on asking when it is logged out', async () => {
  const { keeper, line, save, state } = setup()
  await keeper.open(DAY)
  Object.assign(line, { cut: 'before', status: 401 })
  keeper.edit(DAY, { reflection: 'Hm' })
  await jest.advanceTimersByTimeAsync(120_000)
  expect(save).toHaveBeenCalledTimes(1)
  expect(state()).toBe('failed')
})

it('knows its own words when only the answer was lost', async () => {
  const { keeper, line, text, state } = setup()
  await keeper.open(DAY)
  line.cut = 'after'
  keeper.edit(DAY, { reflection: 'One' })
  await jest.advanceTimersByTimeAsync(AFTER_TYPING)
  line.cut = null
  keeper.edit(DAY, { reflection: 'One two' })
  await jest.advanceTimersByTimeAsync(AFTER_TYPING * 3)
  expect([text(), state()]).toEqual(['One two', 'saved'])
})

it('asks when another device changed the same day', async () => {
  for (const mine of [true, false]) {
    const { keeper, elsewhere, text, state } = setup()
    await keeper.open(DAY)
    elsewhere('From the phone')
    keeper.edit(DAY, { reflection: 'From here' })
    await jest.advanceTimersByTimeAsync(60_000)
    expect([state(), text(), keeper.get(DAY)!.other!.reflection]).toEqual(['conflict', 'From the phone', 'From the phone'])
    // Writing goes on, but is not saved before somebody chose.
    keeper.edit(DAY, { reflection: 'From here!' })
    await jest.advanceTimersByTimeAsync(60_000)
    expect(text()).toBe('From the phone')
    keeper.choose(DAY, mine)
    await flush()
    const expected = mine ? 'From here!' : 'From the phone'
    expect([state(), text(), keeper.get(DAY)!.entry.reflection]).toEqual(['saved', expected, expected])
  }
})

it('shows what another device wrote when nothing was changed here', async () => {
  const { keeper, elsewhere, line, state } = setup()
  await keeper.open(DAY)
  elsewhere('From the phone')
  await keeper.open(DAY)
  expect(keeper.get(DAY)!.entry.reflection).toBe('From the phone')
  // A day that could not be loaded cannot be written on: it may have words already.
  line.cut = 'before'
  await keeper.open('2026-12-20')
  keeper.edit('2026-12-20', { mood: 1 })
  expect(keeper.get('2026-12-20')).toMatchObject({ state: 'missing', entry: { mood: null } })
  expect(state()).toBe('saved')
})

it('removes an entry when everything is wiped', async () => {
  const { keeper, table, state } = setup()
  await keeper.open(DAY)
  keeper.edit(DAY, { mood: 3 })
  await jest.advanceTimersByTimeAsync(AFTER_TYPING)
  keeper.edit(DAY, { mood: null })
  keeper.saveAll()
  await flush()
  expect(table.get(DAY)!.version).toBeNull()
  expect(state()).toBe('saved')
})

it('gives up some time after the page is gone', async () => {
  const { keeper, line, save } = setup()
  await keeper.open(DAY)
  line.cut = 'before'
  keeper.edit(DAY, { reflection: 'Bye' })
  keeper.close(true)
  keeper.saveAll()
  await jest.advanceTimersByTimeAsync(600_000)
  expect(save).toHaveBeenCalledTimes(5)
})

it('counts words', () => {
  expect(wordsIn({ ...emptyEntry(DAY), reflection: ' one  two\nthree', wins: 'four' })).toBe(4)
})
