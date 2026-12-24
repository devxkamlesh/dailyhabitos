/**
 * What this browser keeps for days without internet: a copy of the habits, and the ticks that still have to be
 * sent. `public/sw.js` opens the same database, so change both together.
 *
 * Nothing here throws. In a browser that refuses to store anything, waiting ticks are kept until the tab closes.
 */

import type { Day } from './day'
import type { HabitsAnswer } from './types'

export interface WaitingTick {
  /** Account, habit and day, so that a newer tick takes the place of the older one. */
  key: string
  accountId: string
  habitId: string
  day: Day
  amount: number
  /** When it was ticked, by this device. */
  at: number
}

export interface SavedCopy extends HabitsAnswer {
  name: string
  timeZone: string
}

const NAME = 'habitos'
const VERSION = 1
/** Says that there is a copy, so that visitors who never logged in get no database. */
const FLAG = 'habitos:copy'
const memory = new Map<string, WaitingTick>()

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(NAME, VERSION)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('ticks', { keyPath: 'key' })
      request.result.createObjectStore('copy')
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('blocked'))
  })
}

/** Runs one step and waits until it is really written. */
async function inStore<T>(store: 'ticks' | 'copy', mode: IDBTransactionMode, step: (store: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await open()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(store, mode)
      const request = step(transaction.objectStore(store))
      transaction.oncomplete = () => resolve(request?.result)
      transaction.onabort = transaction.onerror = () => reject(transaction.error)
    })
  } finally {
    db.close()
  }
}

export async function keepTick(tick: WaitingTick): Promise<void> {
  try {
    await inStore('ticks', 'readwrite', (store) => store.put(tick))
  } catch {
    memory.set(tick.key, tick)
  }
}

export async function waitingTicks(accountId: string): Promise<WaitingTick[]> {
  const stored = await inStore<WaitingTick[]>('ticks', 'readonly', (store) => store.getAll()).catch(() => [])
  return [...(stored ?? []), ...memory.values()].filter((tick) => tick.accountId === accountId)
}

/** Forgets ticks that were sent, except those that were changed again in the meantime. */
export async function forgetTicks(ticks: readonly WaitingTick[]): Promise<void> {
  for (const { key, at } of ticks) if (memory.get(key)?.at === at) memory.delete(key)
  await inStore('ticks', 'readwrite', (store) => {
    for (const { key, at } of ticks) {
      const found = store.get(key)
      found.onsuccess = () => {
        if ((found.result as WaitingTick | undefined)?.at === at) store.delete(key)
      }
    }
  }).catch(() => undefined)
}

export async function saveCopy(copy: SavedCopy): Promise<void> {
  try {
    await inStore('copy', 'readwrite', (store) => store.put(copy, 'habits'))
    localStorage.setItem(FLAG, '1')
  } catch {
    // Without a copy the app simply does not open without internet.
  }
}

export const readCopy = (): Promise<SavedCopy | undefined> =>
  inStore<SavedCopy>('copy', 'readonly', (store) => store.get('habits')).catch(() => undefined)

/** After logging out, so that the next person on this device sees nothing. Ticks that wait are kept: they have no names. */
export async function forgetCopy(): Promise<void> {
  try {
    if (!localStorage.getItem(FLAG)) return
    await inStore('copy', 'readwrite', (store) => store.clear())
    localStorage.removeItem(FLAG)
  } catch {
    // Nothing was stored.
  }
}
