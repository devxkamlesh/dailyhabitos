/** Is everything the app needs there, and does it work? Server only. */

import { readdir } from 'node:fs/promises'
import path from 'node:path'
import { googleConfig } from '@/lib/auth/google'
import { query, queryOne } from '@/lib/db/pg'
import { jobsState } from '@/lib/jobs'
import { pushKey } from '@/lib/reminders/push'

export interface Check {
  name: string
  /** What stops working without it: the app itself, or reaching the people who use it. */
  part: 'app' | 'people'
  /** `off` is a choice, such as no Google login. `bad` needs somebody. */
  state: 'good' | 'off' | 'bad'
  text: string
}

const MINUTE = 60_000
const ago = (time: number) => {
  const minutes = Math.round((Date.now() - time) / MINUTE)
  return minutes < 1 ? 'less than a minute ago' : minutes === 1 ? '1 minute ago' : `${minutes} minutes ago`
}

export interface Health {
  checks: Check[]
  /** Null when the database does not answer. */
  database: { took: number; megabytes: number } | null
}

async function database(): Promise<Health> {
  const started = performance.now()
  try {
    await queryOne('select 1 as one')
    const took = Math.round(performance.now() - started)
    const row = (await queryOne<{ megabytes: number; late: number }>(
      `select (pg_database_size(current_database()) / 1048576.0)::float8 as megabytes,
              (select count(*)::int from reminder where next_at < now() - interval '10 minutes') as late`
    ))!
    const checks: Check[] = [{ name: 'Database', part: 'app', state: 'good', text: 'Answers, and lets the app in.' }]

    const applied = new Set((await query<{ name: string }>('select name from schema_migration')).map((r) => r.name))
    // Not there in the finished Docker image, and then there is nothing to compare with.
    const files = await readdir(path.join(process.cwd(), 'db', 'migrations')).catch(() => [])
    const missing = files.filter((file) => file.endsWith('.sql') && !applied.has(file))
    checks.push(missing.length
      ? { name: 'Database tables', part: 'app', state: 'bad', text: `Behind by ${missing.length}. Run "npm run db:setup".` }
      : { name: 'Database tables', part: 'app', state: 'good', text: `Up to date with ${[...applied].sort().at(-1)}.` })
    if (row.late) checks.push({ name: 'Reminders', part: 'people', state: 'bad', text: `${row.late} should have been sent more than 10 minutes ago.` })
    return { checks, database: { took, megabytes: row.megabytes } }
  } catch (error) {
    console.error('Health: the database does not answer.', error instanceof Error ? error.message : error)
    return { checks: [{ name: 'Database', part: 'app', state: 'bad', text: 'Does not answer. The server log says why.' }], database: null }
  }
}

function jobs(): Check {
  const state = jobsState()
  if (!state) return { name: 'Timed work', part: 'app', state: 'off', text: 'This server does not send reminders or delete accounts by itself. A scheduler has to call /api/cron.' }
  if (state.error) return { name: 'Timed work', part: 'app', state: 'bad', text: `The last try failed: ${state.error}` }
  if (state.nextAt < Date.now() - 5 * MINUTE) return { name: 'Timed work', part: 'app', state: 'bad', text: `Should have run ${ago(state.nextAt)}. Restart the app.` }
  return { name: 'Timed work', part: 'app', state: 'good', text: state.ranAt ? `Reminders, focus timers and account deletion. Last ran ${ago(state.ranAt)}.` : 'Starts within a few seconds.' }
}

export async function checkHealth(): Promise<Health> {
  const sender = process.env.RESEND_FROM_EMAIL
  const email: Check = !process.env.RESEND_API_KEY
    ? { name: 'Email', part: 'people', state: 'bad', text: 'RESEND_API_KEY is empty, so no email is sent.' }
    : !sender
      ? { name: 'Email', part: 'people', state: 'bad', text: 'RESEND_FROM_EMAIL is empty, so only you get emails.' }
      : { name: 'Email', part: 'people', state: 'good', text: `Set up, and sends as ${sender}.` }
  const secrets = (['SESSION_SECRET', 'TWO_FACTOR_ENCRYPTION_KEY', 'CRON_SECRET'] as const).filter((name) => !process.env[name])
  const url = process.env.NEXT_PUBLIC_APP_URL
  const { checks, database: numbers } = await database()
  checks.push(
    jobs(),
    email,
    pushKey()
      ? { name: 'Phone notifications', part: 'people', state: 'good', text: 'The key is there.' }
      : { name: 'Phone notifications', part: 'people', state: 'bad', text: 'VAPID_PRIVATE_KEY is missing or not a key, so reminders cannot be turned on.' },
    googleConfig()
      ? { name: 'Login with Google', part: 'people', state: 'good', text: 'The id and the secret are there.' }
      : { name: 'Login with Google', part: 'people', state: 'off', text: 'Not set up. People log in with email and password.' },
    secrets.length
      ? { name: 'Secrets', part: 'app', state: 'bad', text: `Missing: ${secrets.join(', ')}.` }
      : { name: 'Secrets', part: 'app', state: 'good', text: 'All of them are set.' },
    url
      ? { name: 'Address of the website', part: 'app', state: 'good', text: `Links in emails go to ${url}.` }
      : { name: 'Address of the website', part: 'app', state: 'bad', text: 'NEXT_PUBLIC_APP_URL is empty, so links in emails go to localhost.' },
  )
  return { checks, database: numbers }
}
