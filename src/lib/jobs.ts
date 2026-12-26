/**
 * Work the server does by itself: sending reminders, ending focus timers, and once an hour deleting the accounts whose
 * 7 days are over.
 *
 * It sleeps until the next one of these is due instead of looking every minute. A hosted database that goes to sleep
 * when nobody uses it, such as Neon, would otherwise be awake all day and use up its free hours.
 */

import { deleteDueAccounts, removeExpired } from '@/lib/auth/deletion'
import { sendDeletedEmail } from '@/lib/auth/email'
import { isDatabaseConfigured } from '@/lib/db/pg'
import { endDueTimers } from '@/lib/focus/store'
import { forgetUnconfirmed } from '@/lib/newsletter'
import { sendDueReminders } from '@/lib/reminders/store'

const HOUR = 3_600_000

// The routes and this timer can be separate copies of this file, so they meet here.
const shared = globalThis as { habitosWake?: () => void; habitosJobs?: JobsState }

/** For the health page. Times are in milliseconds since 1970. */
export interface JobsState { ranAt: number | null; nextAt: number; error: string | null }

/** Null when this server does not do the work itself. */
export const jobsState = (): JobsState | null => shared.habitosJobs ?? null

/** Call after a reminder was added or moved, or a focus timer started: it may be due before this would wake up. */
export const wakeJobs = () => shared.habitosWake?.()

export async function cleanUpAccounts(): Promise<number> {
  const emails = await deleteDueAccounts()
  for (const email of emails) await sendDeletedEmail(email)
  await removeExpired()
  await forgetUnconfirmed()
  return emails.length
}

export function startJobs(): void {
  if (shared.habitosWake || !isDatabaseConfigured()) return
  let timer: NodeJS.Timeout
  let running = false
  let again = false
  let cleaned = 0

  const run = async () => {
    if (running) return void (again = true)
    running = true
    let wait = HOUR
    let failed: string | null = null
    try {
      if (Date.now() - cleaned >= HOUR) {
        cleaned = Date.now()
        await cleanUpAccounts()
      }
      for (const { next } of [await sendDueReminders(), await endDueTimers()]) {
        if (next) wait = Math.min(wait, Math.max(1000, next.getTime() - Date.now()))
      }
    } catch (error) {
      failed = error instanceof Error ? error.message : String(error)
      console.error('[jobs] Will try again in five minutes.', failed)
      wait = 5 * 60_000
    }
    running = false
    shared.habitosJobs = { ranAt: Date.now(), nextAt: 0, error: failed }
    schedule(again ? 1000 : wait)
    again = false
  }
  const schedule = (wait: number) => {
    clearTimeout(timer)
    shared.habitosJobs = { ranAt: null, error: null, ...shared.habitosJobs, nextAt: Date.now() + wait }
    timer = setTimeout(run, wait)
    timer.unref()
  }
  shared.habitosWake = () => (running ? void (again = true) : schedule(1000))
  schedule(5000)
}
