/**
 * Saves the journal while somebody writes. Each day has its own place here, so changing the day in the middle of a
 * sentence loses nothing: the day before goes on saving. What is on the screen always comes from here.
 */

import type { ApiResponse } from '@/types/api'
import type { Day } from '@/lib/habits/day'
import { emptyEntry, FIELDS, type Entry, type EntryInput } from './types'

/** `conflict`: another device changed the same day, and somebody has to choose. */
export type SaveState = 'loading' | 'missing' | 'saved' | 'changed' | 'saving' | 'failed' | 'conflict'

export interface Slot {
  entry: Entry
  state: SaveState
  error?: string
  /** What the other device wrote. */
  other?: Entry
}

interface Server {
  load: (day: Day) => Promise<ApiResponse<Entry>>
  save: (entry: Entry) => Promise<ApiResponse<{ saved: boolean; entry: Entry }>>
}

interface Kept extends Slot {
  /** As the server has it. */
  saved: Entry
  /** Sent, but the answer never came. It may have arrived all the same. */
  unsure?: Entry
  timer?: ReturnType<typeof setTimeout>
  busy: boolean
  tries: number
}

export const AFTER_TYPING = 1200
const RETRY = [3_000, 10_000, 30_000]
/** Tries that are left once the page is gone. */
const LAST_TRIES = 5

export const sameEntry = (a: EntryInput, b: EntryInput) => a.mood === b.mood && FIELDS.every((field) => a[field].trim() === b[field].trim())

export function createKeeper(server: Server, onSaved: (before: Entry, after: Entry) => void) {
  const days = new Map<Day, Kept>()
  const listeners = new Set<() => void>()
  let closed = false

  /** Every change makes a new object, so React sees it. */
  const set = (day: Day, change: Partial<Kept>) => {
    days.set(day, { ...days.get(day)!, ...change })
    listeners.forEach((tell) => tell())
  }
  const put = (entry: Entry, state: SaveState = 'saved') => {
    clearTimeout(days.get(entry.day)?.timer)
    days.set(entry.day, { entry, saved: entry, state, busy: false, tries: 0 })
    listeners.forEach((tell) => tell())
  }
  const plan = (day: Day, wait: number) => {
    clearTimeout(days.get(day)!.timer)
    set(day, { timer: setTimeout(() => void save(day), wait) })
  }

  async function save(day: Day): Promise<void> {
    const kept = days.get(day)
    if (!kept || kept.busy || !['changed', 'failed'].includes(kept.state)) return
    clearTimeout(kept.timer)
    if (sameEntry(kept.entry, kept.saved) && !kept.unsure) return set(day, { state: 'saved', error: undefined })
    const sent = kept.entry
    set(day, { state: 'saving', busy: true, error: undefined })
    const { success, data, error, status } = await server.save(sent)
    const now = days.get(day)!
    if (!success || !data) {
      const tries = now.tries + 1
      set(day, { state: 'failed', busy: false, error, tries, unsure: status === 0 ? sent : now.unsure })
      // No answer, too many at once, or a fault on our side can pass. Being logged out does not.
      const canPass = status === 0 || status === 429 || (status ?? 0) >= 500
      if (canPass && !(closed && tries >= LAST_TRIES)) plan(day, RETRY[Math.min(tries, RETRY.length) - 1])
      return
    }
    const before = now.saved
    // A save whose answer was lost looks like another device. It is not when the words are ours.
    const lost = !data.saved && [sent, now.unsure].some((ours) => ours && sameEntry(ours, data.entry))
    if (!data.saved && !lost) return set(day, { state: 'conflict', busy: false, other: data.entry })
    const entry = { ...now.entry, version: data.entry.version }
    const clean = sameEntry(entry, data.entry)
    set(day, { entry, saved: data.entry, busy: false, tries: 0, unsure: undefined, state: clean ? 'saved' : 'changed' })
    onSaved(before, data.entry)
    if (!clean) plan(day, closed || lost ? 0 : AFTER_TYPING)
  }

  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    get: (day: Day): Slot | undefined => days.get(day),
    put,
    /** Gets a day from the server, unless there is something here that it does not have yet. */
    async open(day: Day): Promise<void> {
      const kept = days.get(day)
      if (kept && kept.state !== 'saved' && kept.state !== 'missing') return
      if (!kept || kept.state === 'missing') put(emptyEntry(day), 'loading')
      const asked = days.get(day)!.entry
      const { success, data, error } = await server.load(day)
      const now = days.get(day)!
      if (now.entry !== asked || now.busy) return
      if (success && data) {
        if (now.state === 'loading' || data.version !== now.saved.version) put(data)
      } else if (now.state === 'loading') set(day, { state: 'missing', error })
    },
    edit(day: Day, change: Partial<EntryInput>): void {
      const kept = days.get(day)
      if (!kept || kept.state === 'loading' || kept.state === 'missing') return
      set(day, { entry: { ...kept.entry, ...change } })
      if (kept.state === 'conflict') return
      set(day, { state: kept.busy ? 'saving' : 'changed' })
      if (!kept.busy) plan(day, AFTER_TYPING)
    },
    save,
    /** Keeps the words on this screen, or takes those of the other device. */
    choose(day: Day, mine: boolean): void {
      const kept = days.get(day)
      if (!kept?.other) return
      if (!mine) return put(kept.other)
      set(day, { entry: { ...kept.entry, version: kept.other.version }, saved: kept.other, other: undefined, unsure: undefined, state: 'changed' })
      void save(day)
    },
    /** Everything at once, before the page goes away. */
    saveAll: () => [...days.keys()].forEach((day) => void save(day)),
    unsaved: () => [...days.values()].some((kept) => ['changed', 'saving', 'failed', 'conflict'].includes(kept.state)),
    close(isClosed: boolean) {
      closed = isClosed
    },
  }
}

export type Keeper = ReturnType<typeof createKeeper>

export const wordsIn = (entry: EntryInput) => FIELDS.reduce((sum, field) => sum + (entry[field].match(/\S+/g)?.length ?? 0), 0)
