/**
 * Reports what every secret in .env.local is, where it came from, and whether it
 * actually works. Prints masked values only.
 *
 * Run: node scripts/check-env.js
 */

const fs = require('node:fs')
const path = require('node:path')

const ENV_PATH = path.join(__dirname, '..', '.env.local')

/** Where each value originated, so nothing in the file is unexplained. */
const ORIGIN = {
  DATABASE_URL: 'password generated ON vps-1; verify: ssh vps-1 "cat ~/dailyhabitos-db/.env"',
  SESSION_SECRET: 'generated locally: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'base64url\'))"',
  SUPABASE_JWT_SECRET: 'YOU must paste it: Supabase -> Project Settings -> API -> JWT Settings',
  RESEND_API_KEY: 'YOU must paste it: https://resend.com/api-keys',
  NEXT_PUBLIC_SUPABASE_URL: 'from your .env.temp',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'from your .env.temp',
  SUPABASE_SERVICE_ROLE_KEY: 'from your .env.temp',
  NEXT_PUBLIC_APP_URL: 'from your .env.temp',
  RAZORPAY_KEY_ID: 'from your .env.temp (LIVE key)',
  RAZORPAY_KEY_SECRET: 'from your .env.temp (LIVE key)',
  RAZORPAY_WEBHOOK_SECRET: 'from your .env.temp',
  NEXT_PUBLIC_RAZORPAY_KEY_ID: 'from your .env.temp (LIVE key)',
  NEXT_PUBLIC_GOOGLE_CLIENT_ID: 'from your .env.temp',
  GOOGLE_CLIENT_SECRET: 'from your .env.temp',
  NEXT_PUBLIC_GOOGLE_API_KEY: 'from your .env.temp',
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: 'from your .env.temp',
  VAPID_PRIVATE_KEY: 'from your .env.temp (was listed twice; picked by key length)',
  VAPID_SUBJECT: 'from your .env.temp',
  CRON_SECRET: 'from your .env.temp',
  RESEND_FROM_EMAIL: 'from your .env.temp',
  NEXT_PUBLIC_TRACKING_ENABLED: 'from your .env.temp',
  NEXT_PUBLIC_GA_MEASUREMENT_ID: 'from your .env.temp',
}

/** Blank here means a feature is broken, so it is called out rather than listed. */
const REQUIRED = ['DATABASE_URL', 'SESSION_SECRET', 'NEXT_PUBLIC_APP_URL']

function mask(key, value) {
  if (!value) return '(blank)'

  // Show enough of a connection string to confirm host and database without
  // printing the password.
  if (key === 'DATABASE_URL') {
    return value.replace(/:\/\/([^:]+):([^@]+)@/, (_m, user, pw) => `://${user}:${'*'.repeat(8)}[${pw.length} chars]@`)
  }

  if (/SECRET|KEY|PASSWORD|TOKEN/.test(key) && !key.startsWith('NEXT_PUBLIC_')) {
    return `${value.slice(0, 4)}...${value.slice(-4)}  (${value.length} chars)`
  }

  return value.length > 60 ? `${value.slice(0, 40)}...  (${value.length} chars)` : value
}

function parseEnv(text) {
  const out = new Map()
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const index = trimmed.indexOf('=')
    if (index === -1) continue
    out.set(trimmed.slice(0, index).trim(), trimmed.slice(index + 1).trim())
  }
  return out
}

async function main() {
  if (!fs.existsSync(ENV_PATH)) {
    console.error('.env.local not found')
    process.exitCode = 1
    return
  }

  const env = parseEnv(fs.readFileSync(ENV_PATH, 'utf8'))

  console.log('\n=== .env.local ===\n')
  const width = Math.max(...[...env.keys()].map((k) => k.length))

  for (const [key, value] of env) {
    const status = value ? 'set  ' : 'BLANK'
    console.log(`${status} ${key.padEnd(width)}  ${mask(key, value)}`)
    const origin = ORIGIN[key]
    if (origin) console.log(`      ${' '.repeat(width)}  ^ ${origin}`)
  }

  const missing = REQUIRED.filter((key) => !env.get(key))
  console.log('\n=== required-but-blank ===')
  console.log(missing.length ? missing.join(', ') : 'none')

  console.log('\n=== blank, feature disabled until you fill it ===')
  const optionalBlank = [...env.entries()].filter(([k, v]) => !v && !REQUIRED.includes(k)).map(([k]) => k)
  console.log(optionalBlank.length ? optionalBlank.join(', ') : 'none')

  // Live connection test: the only proof that the password is actually right.
  console.log('\n=== live database check ===')
  const url = env.get('DATABASE_URL')
  if (!url) {
    console.log('skipped: DATABASE_URL is blank')
    return
  }

  const { Client } = require('pg')
  const parsed = new URL(url)
  const sslmode = parsed.searchParams.get('sslmode')
  parsed.searchParams.delete('sslmode')

  const client = new Client({
    connectionString: parsed.toString(),
    ssl: sslmode === 'disable' ? false : { rejectUnauthorized: sslmode === 'verify-full' },
    connectionTimeoutMillis: 8000,
  })

  try {
    await client.connect()
    const { rows } = await client.query(
      `SELECT current_user, current_database(),
              (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public') AS public_tables,
              (SELECT count(*) FROM auth.users) AS accounts,
              (SELECT count(*) FROM auth.session) AS sessions,
              (SELECT setting FROM pg_settings WHERE name = 'server_version') AS version`
    )
    const row = rows[0]
    console.log(`connected    : yes (password in DATABASE_URL is correct)`)
    console.log(`role         : ${row.current_user}`)
    console.log(`database     : ${row.current_database}`)
    console.log(`postgres     : ${row.version}`)
    console.log(`public tables: ${row.public_tables}`)
    console.log(`accounts     : ${row.accounts}`)
    console.log(`live sessions: ${row.sessions}`)
  } catch (error) {
    console.log(`connected    : NO -> ${error.message}`)
    process.exitCode = 1
  } finally {
    await client.end().catch(() => undefined)
  }
}

main()
