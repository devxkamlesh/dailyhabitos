/**
 * Builds and updates the database from db/migrations.
 *
 *   npm run db:setup     apply every file that has not been applied yet
 *   npm run db:status    list what has and has not been applied
 *
 * Reads DATABASE_URL from .env.local and never prints it. Files run in order, all in one transaction, so a
 * failure changes nothing. A database that has tables but was not built by this script is left alone.
 */
const { createHash } = require('node:crypto')
const { readdirSync, readFileSync } = require('node:fs')
const path = require('node:path')

const DIR = path.join(__dirname, 'migrations')
/** Any number, as long as it is always the same: it keeps two setups from running at once. */
const LOCK = 7263541

function readMigrations(dir = DIR) {
  return readdirSync(dir)
    .filter((name) => /^\d{3}_\w+\.sql$/.test(name))
    .sort()
    .map((name) => {
      // Windows and Linux checkouts must give the same fingerprint.
      const sql = readFileSync(path.join(dir, name), 'utf8').replace(/\r\n/g, '\n')
      return { name, sql, hash: createHash('sha256').update(sql).digest('hex') }
    })
}

/** Which migrations are applied. Throws when this is not a database this script may touch. */
async function readApplied(client, migrations) {
  const { rows: tables } = await client.query(
    `select table_schema || '.' || table_name as name from information_schema.tables
      where table_type = 'BASE TABLE' and table_schema not in ('pg_catalog', 'information_schema')
        and table_schema not like 'pg\\_%'`
  )
  if (!tables.some((t) => t.name === 'public.schema_migration')) {
    const own = tables.filter((t) => t.name.startsWith('public.') || t.name.startsWith('auth.'))
    if (own.length > 0) throw new Error(`this database already has ${own.length} other tables, so nothing was changed`)
    return null
  }

  const { rows } = await client.query('select name, hash from schema_migration order by name')
  for (const row of rows) {
    const file = migrations.find((m) => m.name === row.name)
    if (!file) throw new Error(`${row.name} was applied, but the file is missing`)
    if (file.hash !== row.hash) throw new Error(`${row.name} was changed after it was applied. Add a new file instead.`)
  }
  return new Set(rows.map((r) => r.name))
}

/** Applies what is missing and returns the names. `client` is one connected `pg` client, or already in a transaction of its own. */
async function migrate(client, migrations = readMigrations(), { inTransaction = false } = {}) {
  if (!inTransaction) await client.query('begin')
  try {
    await client.query('select pg_advisory_xact_lock($1)', [LOCK])
    const applied = await readApplied(client, migrations)
    if (!applied) {
      await client.query(
        'create table schema_migration (name text primary key, hash text not null, applied_at timestamptz not null default now())'
      )
    }
    const pending = migrations.filter((m) => !applied?.has(m.name))
    for (const m of pending) {
      try {
        await client.query(m.sql)
      } catch (error) {
        throw new Error(`${m.name}: ${error.message}`)
      }
      await client.query('insert into schema_migration (name, hash) values ($1, $2)', [m.name, m.hash])
    }
    if (!inTransaction) await client.query('commit')
    return pending.map((m) => m.name)
  } catch (error) {
    if (!inTransaction) await client.query('rollback').catch(() => undefined)
    throw error
  }
}

function connect(raw) {
  const { Client } = require('pg')
  if (!URL.canParse(raw)) throw new Error('DATABASE_URL is not a database address. It should start with postgresql://')
  const url = new URL(raw)
  const sslmode = url.searchParams.get('sslmode')
  // pg reads these itself and would then ignore the `ssl` option below.
  url.searchParams.delete('sslmode')
  url.searchParams.delete('channel_binding')
  return new Client({
    connectionString: url.toString(),
    connectionTimeoutMillis: 15_000,
    ssl: sslmode === 'disable' ? false : { rejectUnauthorized: true },
  })
}

async function main() {
  require('dotenv').config({ path: path.join(__dirname, '..', '.env.local'), quiet: true })
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is empty. Put your database address in .env.local.')

  const client = connect(process.env.DATABASE_URL)
  await client.connect()
  try {
    if (process.argv[2] === 'status') {
      const migrations = readMigrations()
      const applied = await readApplied(client, migrations)
      for (const m of migrations) console.log(`${applied?.has(m.name) ? 'applied ' : 'missing '} ${m.name}`)
      return
    }
    const done = await migrate(client)
    for (const name of done) console.log(`applied  ${name}`)
    console.log(done.length ? 'The database is ready.' : 'Nothing to do. The database is up to date.')
  } finally {
    await client.end()
  }
}

module.exports = { connect, migrate, readMigrations }

if (require.main === module) {
  main().catch((error) => {
    console.error(`Stopped: ${error.message}`)
    process.exitCode = 1
  })
}
