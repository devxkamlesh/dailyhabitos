/**
 * Creates every table in a NEW, EMPTY database (Neon or any plain Postgres).
 *
 *   node --env-file=.env.local scripts/setup-database.mjs
 *
 * Reads DATABASE_URL and never prints it. Refuses to run when the app's tables
 * already exist, because 000_reset.sql drops the whole `public` schema. Everything
 * runs in one transaction, so a failure leaves the database as it was.
 *
 * 027 is skipped: it creates a superuser for the old self-hosted Supabase Studio,
 * which managed Postgres neither needs nor allows.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const SKIP = new Set(['027_studio_admin_role.sql'])
const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'supabase', 'migrations-v4')

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set')
  process.exit(1)
}

const url = new URL(process.env.DATABASE_URL)
const sslmode = url.searchParams.get('sslmode')
url.searchParams.delete('sslmode')
url.searchParams.delete('channel_binding')

const client = new pg.Client({
  connectionString: url.toString(),
  ssl: sslmode === 'disable' ? false : { rejectUnauthorized: true },
})

try {
  await client.connect()

  const { rows } = await client.query(
    `SELECT count(*)::int AS n FROM information_schema.tables
      WHERE table_schema IN ('public', 'auth') AND table_type = 'BASE TABLE'`
  )
  if (rows[0].n > 0) {
    throw new Error(`this database already has ${rows[0].n} tables, so nothing was changed`)
  }

  await client.query('BEGIN')
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.sql') && !SKIP.has(f)).sort()) {
    try {
      await client.query(readFileSync(join(dir, file), 'utf8'))
    } catch (error) {
      throw new Error(`${file}: ${error.message}`)
    }
    console.log(`ok  ${file}`)
  }
  await client.query('COMMIT')
  console.log('Done. All tables were created.')
} catch (error) {
  await client.query('ROLLBACK').catch(() => undefined)
  console.error(`Stopped: ${error.message}`)
  process.exitCode = 1
} finally {
  await client.end().catch(() => undefined)
}
