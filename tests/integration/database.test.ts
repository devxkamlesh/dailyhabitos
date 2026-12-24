/**
 * Builds the real tables in a throwaway Postgres in memory, then checks that the database itself refuses bad
 * data. Never touches DATABASE_URL.
 */
import { spawn, type ChildProcess } from 'node:child_process'
import path from 'node:path'
import { Client } from 'pg'
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { migrate, readMigrations } = require('../../db/migrate.js')

let server: ChildProcess
let db: Client

const sql = async (text: string, params: unknown[] = []) => (await db.query(text, params)).rows
/** The Postgres error code, or undefined when the statement worked. */
const errorOf = (text: string, params: unknown[] = []) =>
  db.query(text, params).then(() => undefined, (e: { code: string }) => e.code)

const UNIQUE = '23505'
const FOREIGN_KEY = '23503'
const CHECK = '23514'

let people = 0
async function newAccount() {
  const [{ id }] = await sql(`insert into account (email, password_hash) values ($1, 'x') returning id`, [`p${++people}@example.com`])
  await sql(`insert into profile (account_id, name) values ($1, 'Test')`, [id])
  return id as string
}
async function newHabit(account: string) {
  const [{ id }] = await sql(`insert into habit (account_id, name) values ($1, 'Read') returning id`, [account])
  await sql(`insert into habit_schedule (account_id, habit_id, starts_on, weekdays) values ($1, $2, '2026-12-01', 127)`, [account, id])
  return id as string
}

/** Starts the database as its own program and waits for the address it prints. */
function start(): Promise<string> {
  server = spawn(process.execPath, [path.join(__dirname, '../../db/local.js'), '--memory'])
  return new Promise((resolve, reject) => {
    let output = ''
    const read = (chunk: Buffer) => {
      output += chunk
      const address = /DATABASE_URL=(\S+)\?/.exec(output)
      if (address) resolve(address[1])
    }
    server.stdout!.on('data', read)
    server.stderr!.on('data', read)
    server.on('exit', () => reject(new Error(`The database did not start: ${output}`)))
  })
}

beforeAll(async () => {
  db = new Client({ connectionString: await start(), ssl: false })
  await db.connect()
}, 60_000)

afterAll(async () => {
  await db?.end()
  server?.kill()
})

describe('building the database', () => {
  it('applies every file once and then has nothing to do', async () => {
    expect((await sql('select name from schema_migration')).length).toBe(readMigrations().length)
    expect(await migrate(db)).toEqual([])
  })

  it('stops when an applied file was edited', async () => {
    const edited = readMigrations().map((m: { hash: string }, i: number) => (i === 0 ? { ...m, hash: 'other' } : m))
    await expect(migrate(db, edited)).rejects.toThrow('was changed after it was applied')
  })

  it('undoes everything when one file fails', async () => {
    const files = [
      ...readMigrations(),
      { name: '900_good.sql', sql: 'create table half_done (id int)', hash: 'a' },
      { name: '901_bad.sql', sql: 'create table nope (', hash: 'b' },
    ]
    await expect(migrate(db, files)).rejects.toThrow('901_bad.sql')
    expect((await sql(`select to_regclass('half_done') as t`))[0].t).toBeNull()
  })

  it('leaves a database alone when it has tables it did not make', async () => {
    await sql('alter table schema_migration rename to schema_migration_hidden')
    try {
      await expect(migrate(db)).rejects.toThrow('nothing was changed')
    } finally {
      await sql('alter table schema_migration_hidden rename to schema_migration')
    }
  })

  it('has an index behind every foreign key, so deleting an account stays quick', async () => {
    const missing = await sql(`
      select c.conrelid::regclass::text as "table", c.conname as key from pg_constraint c
       where c.contype = 'f' and not exists (
         select 1 from pg_index i where i.indrelid = c.conrelid
            and (string_to_array(i.indkey::text, ' ')::int2[])[1:cardinality(c.conkey)] @> c.conkey)`)
    expect(missing).toEqual([])
  })
})

describe('accounts', () => {
  it('keeps one account for each address, whatever the capitals', async () => {
    expect(await errorOf(`insert into account (email, password_hash) values ('Me@Example.com', 'x')`)).toBe(CHECK)
    await sql(`insert into account (email, password_hash) values ('me@example.com', 'x')`)
    expect(await errorOf(`insert into account (email, password_hash) values ('me@example.com', 'x')`)).toBe(UNIQUE)
  })

  it('needs a password or Google', async () => {
    expect(await errorOf(`insert into account (email) values ('nobody@example.com')`)).toBe(CHECK)
    expect(await errorOf(`insert into account (email, google_id) values ('g@example.com', '1')`)).toBeUndefined()
  })

  it('makes ids that sort by age', async () => {
    const ids: string[] = []
    for (let i = 0; i < 20; i++) {
      ids.push((await sql('select new_id()::text as id'))[0].id)
      await new Promise((r) => setTimeout(r, 3))
    }
    expect([...ids].sort()).toEqual(ids)
    expect(ids[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })

  it('takes everything along when it is deleted, and nothing from anyone else', async () => {
    const [me, other] = [await newAccount(), await newAccount()]
    for (const a of [me, other]) {
      const h = await newHabit(a)
      await sql(`insert into tick (account_id, habit_id, day, amount) values ($1, $2, '2026-12-24', 1)`, [a, h])
      await sql(`insert into reminder (account_id, habit_id, at) values ($1, $2, '08:00')`, [a, h])
      await sql(`insert into focus_session (account_id, habit_id, day, planned_minutes) values ($1, $2, '2026-12-24', 25)`, [a, h])
      await sql(`insert into journal_entry (account_id, day, mood) values ($1, '2026-12-24', 4)`, [a])
      await sql(`insert into badge values ($1, 7, '2026-12-24')`, [a])
      await sql(`insert into session (id, account_id, expires_at) values (md5(random()::text), $1, now())`, [a])
      await sql(`insert into email_link (id, account_id, purpose, expires_at) values (md5(random()::text), $1, 'verify_email', now())`, [a])
      await sql(`insert into two_step_login (account_id, secret) values ($1, 'x')`, [a])
      await sql(`insert into device (account_id, endpoint, p256dh, auth) values ($1, 'https://push.example/' || md5(random()::text), 'x', 'x')`, [a])
      await sql(`insert into admin (account_id, role) values ($1, 'support')`, [a])
      await sql(`insert into admin_log (admin_id, action) values ($1, 'test')`, [a])
    }
    // Every table that names an account, found by asking the database, so a new table cannot be forgotten.
    const tables = (await sql(
      `select table_name::text as t from information_schema.columns where column_name = 'account_id' and table_schema = 'public'`
    )).map((r) => r.t as string).filter((t) => t !== 'message')
    const count = async (id: string) => {
      const counts: Record<string, number> = {}
      for (const t of tables) counts[t] = (await sql(`select 1 from ${t} where account_id = $1`, [id])).length
      return counts
    }
    const before = await count(me)
    expect(Object.entries(before).filter(([, n]) => n !== 1)).toEqual([])
    await sql(`insert into message (account_id, body) values ($1, 'Hello from me')`, [me])

    await sql('delete from account where id = $1', [me])

    expect(Object.entries(await count(me)).filter(([, n]) => n !== 0)).toEqual([])
    expect(await count(other)).toEqual(before)
    // The admin log keeps what happened, and a message stays to be answered. Neither says whose it was.
    expect((await sql(`select 1 from admin_log where admin_id is null and action = 'test'`)).length).toBe(1)
    expect((await sql(`select account_id from message where body = 'Hello from me'`))).toEqual([{ account_id: null }])
  })
})

describe('habits and ticks', () => {
  it('has one tick for each habit and day', async () => {
    const a = await newAccount()
    const h = await newHabit(a)
    const insert = `insert into tick (account_id, habit_id, day, amount) values ($1, $2, '2026-12-24', 1)`
    expect(await errorOf(insert, [a, h])).toBeUndefined()
    expect(await errorOf(insert, [a, h])).toBe(UNIQUE)
  })

  it('refuses anything on a habit that belongs to someone else', async () => {
    const [me, other] = [await newAccount(), await newAccount()]
    const theirs = await newHabit(other)
    for (const insert of [
      `insert into tick (account_id, habit_id, day, amount) values ($1, $2, '2026-12-24', 1)`,
      `insert into reminder (account_id, habit_id, at) values ($1, $2, '08:00')`,
      `insert into habit_schedule (account_id, habit_id, starts_on, weekdays) values ($1, $2, '2026-12-02', 1)`,
      `insert into focus_session (account_id, habit_id, day, planned_minutes) values ($1, $2, '2026-12-24', 25)`,
    ]) expect([insert, await errorOf(insert, [me, theirs])]).toEqual([insert, FOREIGN_KEY])
  })

  it('refuses amounts, days and names that make no sense', async () => {
    const a = await newAccount()
    const h = await newHabit(a)
    expect(await errorOf(`insert into tick (account_id, habit_id, day, amount) values ($1, $2, '2026-12-24', -1)`, [a, h])).toBe(CHECK)
    expect(await errorOf(`insert into tick (account_id, habit_id, day, amount) values ($1, $2, '1026-12-24', 1)`, [a, h])).toBe(CHECK)
    expect(await errorOf(`insert into habit_schedule (account_id, habit_id, starts_on, weekdays) values ($1, $2, '2026-12-02', 128)`, [a, h])).toBe(CHECK)
    expect(await errorOf(`insert into habit (account_id, name) values ($1, '   ')`, [a])).toBe(CHECK)
  })

  it('keeps the latest change when an older one arrives late', async () => {
    const a = await newAccount()
    const h = await newHabit(a)
    const save = (amount: number, at: string) => sql(
      `insert into tick (account_id, habit_id, day, amount, changed_at) values ($1, $2, '2026-12-24', $3, $4)
       on conflict (account_id, habit_id, day) do update set amount = excluded.amount, changed_at = excluded.changed_at
       where tick.changed_at < excluded.changed_at`, [a, h, amount, at])
    await save(1, '2026-12-24T08:00:00Z')
    await save(0, '2026-12-24T09:00:00Z')
    await save(1, '2026-12-24T08:30:00Z')
    expect(await sql('select amount from tick where habit_id = $1', [h])).toEqual([{ amount: 0 }])
  })

  it('keeps focus minutes when the habit is deleted', async () => {
    const a = await newAccount()
    const h = await newHabit(a)
    await sql(`insert into focus_session (account_id, habit_id, day, planned_minutes, status, ended_at) values ($1, $2, '2026-12-24', 25, 'done', now())`, [a, h])
    await sql('delete from habit where id = $1', [h])
    expect(await sql('select habit_id, account_id from focus_session where account_id = $1', [a])).toEqual([{ habit_id: null, account_id: a }])
  })

  it('runs one focus session at a time', async () => {
    const a = await newAccount()
    const start = `insert into focus_session (account_id, day, planned_minutes) values ($1, '2026-12-24', 25)`
    expect(await errorOf(start, [a])).toBeUndefined()
    expect(await errorOf(start, [a])).toBe(UNIQUE)
  })
})

describe('the rest', () => {
  it('has one journal entry a day, and no empty ones', async () => {
    const a = await newAccount()
    expect(await errorOf(`insert into journal_entry (account_id, day) values ($1, '2026-12-24')`, [a])).toBe(CHECK)
    expect(await errorOf(`insert into journal_entry (account_id, day, wins) values ($1, '2026-12-24', 'Ran')`, [a])).toBeUndefined()
    expect(await errorOf(`insert into journal_entry (account_id, day, mood) values ($1, '2026-12-24', 3)`, [a])).toBe(UNIQUE)
  })

  it('does not let the admin log be rewritten', async () => {
    const a = await newAccount()
    await sql(`insert into admin_log (admin_id, action) values ($1, 'ban')`, [a])
    await expect(sql(`update admin_log set action = 'nothing' where admin_id = $1`, [a])).rejects.toThrow('cannot be changed')
  })
})
