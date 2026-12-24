/** Sends the ticks that wait on this device. In the browser only. */

import { api } from '@/lib/api/client'
import { forgetTicks, waitingTicks, type WaitingTick } from './device'

export type SendState =
  | 'sent'
  | 'offline'
  /** The server answered, but not with a yes. Trying again later can help. */
  | 'later'

/** How many go in one request. */
const BATCH = 500
/** Ticks younger than this were made just now. Older ones say how old they are, so that newer changes win. */
const JUST_NOW = 30_000

/** One tab at a time, or an older tick could overtake a newer one. The background script waits for the same lock. */
const alone = <T>(run: () => Promise<T>): Promise<T> => (navigator.locks ? (navigator.locks.request('habitos-ticks', run) as Promise<T>) : run())

/** `onSaved` gets each tick with the amount the server has now, or null when it could not be kept. */
export function sendTicks(accountId: string, onSaved: (results: { tick: WaitingTick; amount: number | null }[]) => void): Promise<SendState> {
  return alone(async () => {
    for (;;) {
      const ticks = (await waitingTicks(accountId)).slice(0, BATCH)
      if (!ticks.length) return 'sent'
      if (!navigator.onLine) return 'offline'

      const { success, data, status } = await api.habits.ticks(accountId, ticks.map(({ habitId, day, amount, at }) => {
        const ago = Date.now() - at
        return { habitId, day, amount, ...(ago > JUST_NOW && { ago }) }
      }))
      if (success && data) {
        await forgetTicks(ticks)
        onSaved(ticks.map((tick, i) => ({ tick, amount: data[i].amount })))
      } else if (status === 400) {
        // The server will never take these, so waiting would block every tick after them.
        await forgetTicks(ticks)
        onSaved(ticks.map((tick) => ({ tick, amount: null })))
      } else {
        return status ? 'later' : 'offline'
      }
    }
  })
}
