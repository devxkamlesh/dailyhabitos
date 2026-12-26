/** Saves a database full of awkward data, builds another one from the file, and compares every row. */
import type { ChildProcess } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import { Client } from 'pg'
import { startDatabase } from './start-database'
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { backup, check, restore } = require('../../db/backup.js')

const servers: ChildProcess[] = []
let from: Client
let to: Client
let folder: string
let file: string

async function open() {
  const { server, address } = await startDatabase()
  servers.push(server)
  const client = new Client({ connectionString: address, ssl: false })
  await client.connect()
  return client
}
const empty = () => to.query('drop schema public cascade; create schema public')
const count = async (client: Client) => (await client.query("select count(*)::int as n from pg_class where relkind = 'r' and relnamespace = 'public'::regnamespace")).rows[0].n

/** Every table with how many rows it has and a fingerprint of them. */
async function everything(client: Client) {
  const { rows } = await client.query("select relname as name from pg_class where relkind = 'r' and relnamespace = 'public'::regnamespace and relname <> 'schema_migration' order by 1")
  const all: Record<string, string> = {}
  for (const { name } of rows) {
    all[name] = Object.values((await client.query(`select count(*)::text as n, md5(coalesce(string_agg(t::text, '|' order by t::text), '')) as print from "${name}" t`)).rows[0]).join(' ')
  }
  return all
}

const AWKWARD = `Line one\nLine two\r\n\t"quotes" 'single' \\back\\slash, {braces}, NULL, \u2028 नमस्ते 👩‍👩‍👧 $1 --`

beforeAll(async () => {
  folder = mkdtempSync(path.join(tmpdir(), 'habitos-backup-'))
  ;[from, to] = await Promise.all([open(), open()])
  const q = (text: string, values: unknown[] = []) => from.query(text, values)
  await q(`insert into account (email, password_hash, google_id, created_at)
           select 'p' || n || '@example.com', 'x', nullif('g' || n, 'g1'), '2026-01-01 00:00:00.123456+05:30' from generate_series(1, 1200) n`)
  await q("insert into profile (account_id, name, quiet_from, quiet_until) select id, 'आशा ' || left(email, 5), '22:30', '07:00' from account")
  await q("insert into session (id, account_id, expires_at) select 's' || id, id, now() + interval '1 day' from account limit 3")
  await q("insert into email_link (id, account_id, purpose, expires_at) select 'l' || id, id, 'verify_email', now() from account limit 1")
  await q('insert into two_step_login (account_id, secret, backup_codes, last_step) select id, $1, $2, 9007199254740993 from account limit 1', [AWKWARD, ['a,b', '"c"', AWKWARD, '']])
  await q("insert into rate_limit (key, resets_at) values ('login:1', now())")
  await q('insert into habit (account_id, name, note, color, kind) select id, $1, $2, $3, $4 from account limit 5', ['Read 📚', AWKWARD, '#abcdef', 'number'])
  await q("insert into habit_schedule (account_id, habit_id, starts_on, weekdays, target, paused) select account_id, id, '2024-02-29', 127, 10, true from habit")
  await q("insert into tick (account_id, habit_id, day, amount, note) select account_id, id, date '2024-02-29' + n, n, $1 from habit, generate_series(0, 300) n", [AWKWARD])
  await q("insert into badge (account_id, days, earned_on) select id, 7, '2026-12-27' from account limit 2")
  await q("insert into focus_session (account_id, habit_id, day, planned_minutes, ends_at) select account_id, id, '2026-12-27', 25, now() from habit limit 1")
  await q("insert into journal_entry (account_id, day, reflection, gratitude) select id, '2026-12-27', $1, '' from account limit 1", [AWKWARD])
  await q("insert into device (account_id, endpoint, p256dh, auth, session_id) select account_id, 'https://push.example/' || id, 'k', 'a', id from session limit 1")
  await q("insert into reminder (account_id, habit_id, at, next_at) select account_id, id, '23:59:59', 'infinity' from habit")
  await q("insert into blog_category (slug, name) values ('tips', 'Tips')")
  await q("insert into blog_post (slug, title, content, category_id, author_id) select 'one', 'One', $1, c.id, a.id from blog_category c, (select id from account limit 1) a", [AWKWARD])
  await q('insert into message (account_id, body, answered_by) select id, $1, id from account limit 1', [AWKWARD])
  await q("insert into newsletter_subscriber (email) values ('n@example.com')")
  await q("insert into admin (account_id, role, added_by) select id, 'owner', id from account limit 1")
  await q('insert into admin_log (admin_id, action, detail) select account_id, $1, $2 from admin, generate_series(1, 3)', ['Closed', JSON.stringify({ reason: AWKWARD, n: 1.5 })])
  file = (await backup(from, folder)).file
}, 90_000)

afterAll(async () => {
  await from?.end()
  await to?.end()
  servers.forEach((server) => server.kill())
  rmSync(folder, { recursive: true, force: true })
})

it('has something in every table, so nothing is left out of this test', async () => {
  expect(Object.entries(await everything(from)).filter(([, value]) => value.startsWith('0 '))).toEqual([])
})

it('gives back every row exactly', async () => {
  await empty()
  const { counts } = await restore(to, file)
  expect(counts).toMatchObject({ account: 1200, tick: 1505, admin_log: 3 })
  expect(await everything(to)).toEqual(await everything(from))
  // The new database works: it goes on counting, and still refuses what it should.
  expect((await to.query("insert into admin_log (action) values ('Next') returning id::int")).rows[0].id).toBe(4)
  await expect(to.query("update admin_log set action = 'Other'")).rejects.toThrow('cannot be changed')
}, 60_000)

it('leaves a database alone that is not empty', async () => {
  const before = await everything(from)
  await expect(restore(from, file)).rejects.toThrow('already has')
  expect(await everything(from)).toEqual(before)
})

it('refuses a file that is cut off, changed, or something else, and then changes nothing', async () => {
  await empty()
  const whole = readFileSync(file)
  const text = gunzipSync(whole).toString()
  const write = (name: string, data: Buffer) => { writeFileSync(path.join(folder, name), data); return path.join(folder, name) }
  const broken = {
    cut: write('cut', whole.subarray(0, whole.length - 2000)),
    short: write('short', gzipSync(text.slice(0, text.lastIndexOf('\n{')))),
    changed: write('changed', gzipSync(text.replace('p7@example.com', 'q7@example.com'))),
    other: write('other', gzipSync('{"hello":1}\n')),
    plain: write('plain', Buffer.from('hello')),
  }
  for (const [name, at] of Object.entries(broken)) {
    expect([name, await restore(to, at).then(() => 'restored', () => 'refused')]).toEqual([name, 'refused'])
  }
  await expect(check(path.join(folder, 'missing'))).rejects.toThrow('not complete')
  expect(await count(to)).toBe(0)
})

it('leaves no half file behind when the database fails', async () => {
  const before = readdirSync(folder)
  const client = { query: async (what: unknown) => { if (String(what).includes('schema_migration')) throw new Error('gone'); return from.query(what as string) } }
  await expect(backup(client, folder)).rejects.toThrow('gone')
  expect(readdirSync(folder)).toEqual(before)
})
