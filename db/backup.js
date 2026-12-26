/**
 * Saves everything in the database to one file, and builds a new database from it.
 *
 *   npm run db:backup                  saves to the folder habitos-backups in your home folder
 *   npm run db:backup -- <folder>      saves somewhere else
 *   npm run db:restore -- <file>       fills the empty database in RESTORE_DATABASE_URL
 *
 * The file holds what people wrote and their email addresses. Keep it as safe as the database itself. Restoring
 * never touches DATABASE_URL, and stops when the other database is not empty.
 */
const { createHash } = require('node:crypto')
const { createReadStream, createWriteStream } = require('node:fs')
const { mkdir, rename, rm, stat } = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const { Readable } = require('node:stream')
const { pipeline } = require('node:stream/promises')
const { createGunzip, createGzip } = require('node:zlib')
const { connect, migrate, readMigrations } = require('./migrate.js')

const FORMAT = 1
const ROWS = 500
const name = (text) => `"${text.replaceAll('"', '""')}"`

/** Every table with its columns, ordered so that a table comes after the ones it points to. */
async function readTables(client) {
  const { rows } = await client.query(
    `select c.relname as table,
            json_agg(json_build_object('name', a.attname, 'type', format_type(a.atttypid, a.atttypmod)) order by a.attnum) as columns,
            (select coalesce(json_agg(distinct f.relname), '[]') from pg_constraint k join pg_class f on f.oid = k.confrelid
              where k.conrelid = c.oid and k.contype = 'f' and k.confrelid <> c.oid) as needs
       from pg_class c join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped and a.attgenerated = ''
      where c.relkind = 'r' and c.relnamespace = 'public'::regnamespace and c.relname <> 'schema_migration'
      group by c.oid, c.relname order by c.relname`
  )
  const ordered = []
  while (rows.length) {
    const next = rows.findIndex((t) => t.needs.every((need) => ordered.some((o) => o.table === need)))
    if (next < 0) throw new Error(`these tables point at each other: ${rows.map((t) => t.table).join(', ')}`)
    const [{ table, columns }] = rows.splice(next, 1)
    ordered.push({ table, columns })
  }
  return ordered
}

/** Times and numbers are written the same way on every computer. */
const SAME_WORDS = "set local timezone = 'UTC'; set local datestyle = 'ISO, YMD'; set local intervalstyle = 'postgres'; set local extra_float_digits = 1"

/** One line about the database, then its rows as lines of text, then how many there were and their fingerprint. */
async function* lines(client) {
  const hash = createHash('sha256')
  const line = (value) => {
    const text = `${JSON.stringify(value)}\n`
    hash.update(text)
    return text
  }
  const tables = await readTables(client)
  const { rows: migrations } = await client.query('select name, hash from schema_migration order by name')
  yield line({ habitos: FORMAT, at: new Date().toISOString(), migrations, tables })
  const counts = {}
  for (const { table, columns } of tables) {
    counts[table] = 0
    await client.query(`declare backup no scroll cursor for select ${columns.map((c) => `${name(c.name)}::text`).join(', ')} from public.${name(table)}`)
    for (;;) {
      const { rows } = await client.query({ text: `fetch ${ROWS} from backup`, rowMode: 'array' })
      if (!rows.length) break
      counts[table] += rows.length
      yield line([table, rows])
    }
    await client.query('close backup')
  }
  yield `${JSON.stringify({ end: true, counts, hash: hash.digest('hex') })}\n`
}

/** Saves the database as it is at one moment, also while people use it. `client` is one connected `pg` client. */
async function backup(client, folder) {
  await mkdir(folder, { recursive: true })
  const file = path.join(folder, `habitos-${new Date().toISOString().slice(0, 19).replaceAll(':', '-')}.jsonl.gz`)
  // Only a finished backup gets its real name. Readable by you alone, where the system knows that.
  const unfinished = `${file}.part`
  await client.query('begin transaction isolation level repeatable read read only')
  try {
    await client.query(SAME_WORDS)
    await pipeline(Readable.from(lines(client)), createGzip(), createWriteStream(unfinished, { mode: 0o600 }))
    await client.query('commit')
    await rename(unfinished, file)
  } catch (error) {
    await client.query('rollback').catch(() => undefined)
    await rm(unfinished, { force: true })
    throw error
  }
  return { file, ...(await check(file)) }
}

/** Only at real line ends. Node's own readline also splits at rare characters that people can paste into a note. */
async function* splitLines(stream) {
  stream.setEncoding('utf8')
  let rest = ''
  for await (const chunk of stream) {
    const parts = (rest + chunk).split('\n')
    rest = parts.pop()
    yield* parts
  }
  if (rest) yield rest
}

/** Reads a file from start to end, gives each group of rows to `each`, and throws when anything is missing or changed. */
async function check(file, start = async () => {}, each = async () => {}) {
  const hash = createHash('sha256')
  const input = createReadStream(file)
  const unzipped = input.pipe(createGunzip())
  let broken = null
  const fail = (error) => { broken = error; unzipped.destroy() }
  input.on('error', fail)
  unzipped.on('error', fail)
  let head
  let end
  const counts = {}
  try {
    for await (const text of splitLines(unzipped)) {
      const value = JSON.parse(text)
      if (value.end) { end = value; break }
      hash.update(`${text}\n`)
      if (!head) {
        if (value.habitos !== FORMAT) throw new Error('this is not a Habitos backup')
        head = value
        for (const { table } of head.tables) counts[table] = 0
        await start(head)
      } else {
        const [table, rows] = value
        counts[table] += rows.length
        await each(head.tables.find((t) => t.table === table), rows)
      }
    }
  } catch (error) {
    if (!broken) throw error
  }
  if (broken || !end) throw new Error(`the backup is not complete${broken ? ` (${broken.message})` : ''}`)
  if (end.hash !== hash.digest('hex') || JSON.stringify(end.counts) !== JSON.stringify(counts)) throw new Error('the backup was changed or damaged')
  return { at: head.at, counts }
}

/** Fills an empty database. All in one transaction: it holds everything afterwards, or nothing. */
async function restore(client, file) {
  // Looked through once before anything is written.
  await check(file)
  const { rows: [{ count }] } = await client.query("select count(*)::int as count from pg_class where relkind = 'r' and relnamespace = 'public'::regnamespace")
  if (count) throw new Error(`the other database already has ${count} tables, so nothing was changed`)

  let done
  await client.query('begin')
  try {
    done = await check(file, async (head) => {
      const files = readMigrations().filter((m) => head.migrations.some((old) => old.name === m.name))
      const same = files.length === head.migrations.length && files.every((m) => head.migrations.some((old) => old.hash === m.hash))
      if (!same) throw new Error('db/migrations is older or different from when this backup was made')
      await migrate(client, files, { inTransaction: true })
      await client.query(SAME_WORDS)
      const now = await readTables(client)
      if (JSON.stringify(now) !== JSON.stringify(head.tables)) throw new Error('the tables are not the same as in the backup')
      // Rows that a migration put there are in the backup too.
      for (const { table } of [...now].reverse()) await client.query(`delete from public.${name(table)}`)
    }, async ({ table, columns }, rows) => {
      const list = columns.map((c) => name(c.name)).join(', ')
      const values = columns.map((c, i) => `v${i}::${c.type}`).join(', ')
      const arrays = columns.map((_, i) => `$${i + 1}::text[]`).join(', ')
      await client.query(
        `insert into public.${name(table)} (${list}) overriding system value select ${values} from unnest(${arrays}) as x(${columns.map((_, i) => `v${i}`).join(', ')})`,
        columns.map((_, i) => rows.map((row) => row[i]))
      )
    })
    // Numbers that count up by themselves go on after the highest one.
    const { rows: counters } = await client.query(
      `select c.relname as table, a.attname as column from pg_attribute a join pg_class c on c.oid = a.attrelid
        where a.attidentity <> '' and c.relnamespace = 'public'::regnamespace`
    )
    for (const { table, column } of counters) {
      await client.query(`select setval(pg_get_serial_sequence($1, $2), coalesce(max(${name(column)}), 0) + 1, false) from public.${name(table)}`, [`public.${name(table)}`, column])
    }
    await client.query('commit')
  } catch (error) {
    await client.query('rollback').catch(() => undefined)
    throw error
  }
  return done
}

const show = (counts) => {
  for (const [table, count] of Object.entries(counts)) if (count) console.log(`  ${String(count).padStart(8)}  ${table}`)
}

async function main() {
  require('dotenv').config({ path: path.join(__dirname, '..', '.env.local'), quiet: true })
  const [what, where] = process.argv.slice(2)
  if (what === 'restore') {
    if (!where) throw new Error('say which file: npm run db:restore -- <file>')
    const to = process.env.RESTORE_DATABASE_URL
    if (!to) throw new Error('RESTORE_DATABASE_URL is empty. Set it to the address of a new, empty database.')
    if (to === process.env.DATABASE_URL) throw new Error('RESTORE_DATABASE_URL is the database the app uses. Make a new, empty one.')
    const client = connect(to)
    await client.connect()
    try {
      const { at, counts } = await restore(client, where)
      console.log(`Restored the backup of ${at}:`)
      show(counts)
    } finally {
      await client.end()
    }
    return
  }
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is empty. Put your database address in .env.local.')
  const client = connect(process.env.DATABASE_URL)
  await client.connect()
  try {
    const { file, counts } = await backup(client, where ?? path.join(os.homedir(), 'habitos-backups'))
    console.log(`Saved ${file} (${Math.ceil((await stat(file)).size / 1024)} kB), and read it back:`)
    show(counts)
    console.log('It holds personal data. Keep it as safe as the database.')
  } finally {
    await client.end()
  }
}

module.exports = { backup, check, restore }

if (require.main === module) {
  main().catch((error) => {
    console.error(`Stopped: ${error.message}`)
    process.exitCode = 1
  })
}
