/** Is everything the app needs there, and does it work? Server only. */

import { readdir } from 'node:fs/promises'
import path from 'node:path'
import { googleConfig } from '@/lib/auth/google'
import { query, queryOne } from '@/lib/db/pg'
import { jobsState } from '@/lib/jobs'
import { pushKey } from '@/lib/reminders/push'

export interface Check {
  name: string
  /** `off` is a choice, such as no Google login. `bad` needs somebody. */
  state: 'good' | 'off' | 'bad'
  text: string
}

const MINUTE = 60_000
const ago = (time: number) => {
  const minutes = Math.round((Date.now() - time) / MINUTE)
  return minutes < 1 ? 'less than a minute ago' : minutes === 1 ? '1 minute ago' : `${minutes} minutes ago`
}

async function database(): Promise<Check[]> {
  const started = performance.now()
  try {
    await queryOne('select 1 as one')
    const took = Math.round(performance.now() - started)
    const row = (await queryOne<{ size: string; late: number }>(
      `select pg_size_pretty(pg_database_size(current_database())) as size,
              (select count(*)::int from reminder where next_at < now() - interval '10 minutes') as late`
    ))!
    const checks: Check[] = [{ name: 'Database', state: 'good', text: `Answers in ${took} ms and holds ${row.size}.` }]

    const applied = new Set((await query<{ name: string }>('select name from schema_migration')).map((r) => r.name))
    // Not there in the finished Docker image, and then there is nothing to compare with.
    const files = await readdir(path.join(process.cwd(), 'db', 'migrations')).catch(() => [])
    const missing = files.filter((file) => file.endsWith('.sql') && !applied.has(file))
    checks.push(missing.length
      ? { name: 'Database tables', state: 'bad', text: `Behind by ${missing.length}. Run "npm run db:setup".` }
      : { name: 'Database tables', state: 'good', text: `Up to date with ${[...applied].sort().at(-1)}.` })
    if (row.late) checks.push({ name: 'Reminders', state: 'bad', text: `${row.late} should have been sent more than 10 minutes ago.` })
    return checks
  } catch (error) {
    console.error('Health: the database does not answer.', error instanceof Error ? error.message : error)
    return [{ name: 'Database', state: 'bad', text: 'Does not answer. The server log says why.' }]
  }
}

function jobs(): Check {
  const state = jobsState()
  if (!state) return { name: 'Timed work', state: 'off', text: 'This server does not send reminders or delete accounts by itself. A scheduler has to call /api/cron.' }
  if (state.error) return { name: 'Timed work', state: 'bad', text: `The last try failed: ${state.error}` }
  if (state.nextAt < Date.now() - 5 * MINUTE) return { name: 'Timed work', state: 'bad', text: `Should have run ${ago(state.nextAt)}. Restart the app.` }
  return { name: 'Timed work', state: 'good', text: state.ranAt ? `Reminders, focus timers and account deletion. Last ran ${ago(state.ranAt)}.` : 'Starts within a few seconds.' }
}

export async function checkHealth(): Promise<Check[]> {
  const sender = process.env.RESEND_FROM_EMAIL
  const email: Check = !process.env.RESEND_API_KEY
    ? { name: 'Email', state: 'bad', text: 'RESEND_API_KEY is empty, so no email is sent.' }
    : !sender
      ? { name: 'Email', state: 'bad', text: 'RESEND_FROM_EMAIL is empty, so only you get emails.' }
      : { name: 'Email', state: 'good', text: `Set up, and sends as ${sender}. The test below shows whether it arrives.` }
  const secrets = (['SESSION_SECRET', 'TWO_FACTOR_ENCRYPTION_KEY', 'CRON_SECRET'] as const).filter((name) => !process.env[name])
  const url = process.env.NEXT_PUBLIC_APP_URL
  return [
    ...(await database()),
    jobs(),
    email,
    pushKey()
      ? { name: 'Phone notifications', state: 'good', text: 'The key is there.' }
      : { name: 'Phone notifications', state: 'bad', text: 'VAPID_PRIVATE_KEY is missing or not a key, so reminders cannot be turned on.' },
    googleConfig()
      ? { name: 'Login with Google', state: 'good', text: 'The id and the secret are there.' }
      : { name: 'Login with Google', state: 'off', text: 'Not set up. People log in with email and password.' },
    secrets.length
      ? { name: 'Secrets', state: 'bad', text: `Missing: ${secrets.join(', ')}.` }
      : { name: 'Secrets', state: 'good', text: 'All of them are set.' },
    url
      ? { name: 'Address of the website', state: 'good', text: `Links in emails go to ${url}.` }
      : { name: 'Address of the website', state: 'bad', text: 'NEXT_PUBLIC_APP_URL is empty, so links in emails go to localhost.' },
  ]
}
