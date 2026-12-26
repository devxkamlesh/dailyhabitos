/** The admin area against the real tables. Emails are kept instead of sent. */
import type { ChildProcess } from 'node:child_process'
import type { Admin } from '@/lib/admin/access'
import { checkAdmin } from '@/lib/admin/access'
import { latestActions } from '@/lib/admin/log'
import * as messages from '@/lib/admin/messages'
import { loadOverview } from '@/lib/admin/overview'
import * as posts from '@/lib/admin/posts'
import * as subscribers from '@/lib/admin/subscribers'
import * as users from '@/lib/admin/users'
import { getPublishedPost, getPublishedPosts } from '@/lib/blog'
import { getPool, query, queryOne } from '@/lib/db/pg'
import type { Letter } from '@/lib/email'
import * as newsletter from '@/lib/newsletter'
import { startDatabase } from './start-database'

const sent: { to: string; letter: Letter }[] = []
let mailWorks = true
jest.mock('@/lib/email', () => ({
  ...jest.requireActual<typeof import('@/lib/email')>('@/lib/email'),
  sendLetter: async (to: string, letter: Letter) => {
    if (mailWorks) sent.push({ to, letter })
    return { success: mailWorks }
  },
}))

let server: ChildProcess
let count = 0
async function person(name = 'Asha Rao', email = `admin${++count}@example.com`) {
  const { id } = (await queryOne<{ id: string }>('insert into account (email, password_hash) values ($1, $2) returning id', [email, 'x']))!
  await query('insert into profile (account_id, name) values ($1, $2) on conflict (account_id) do update set name = excluded.name', [id, name])
  return id
}
async function admin(role: Admin['role'], name = 'Admin'): Promise<Admin> {
  const id = await person(name)
  await query('insert into admin (account_id, role) values ($1, $2)', [id, role])
  return { id, role, ip: null }
}
const session = (id: string) =>
  query(`insert into session (id, account_id, expires_at) values ($1, $2, now() + interval '1 day')`, [`session-${++count}`, id])

beforeAll(async () => {
  const started = await startDatabase()
  server = started.server
  process.env.DATABASE_URL = `${started.address}?sslmode=disable&pool_max=1`
  process.env.SESSION_SECRET = 'only-for-tests-'.repeat(4)
}, 60_000)
afterAll(async () => {
  await getPool().end()
  server?.kill()
})

it('opens only for admins with two-step login, and only their part', async () => {
  const editor = await admin('editor')
  const headers = new Headers()
  expect(await checkAdmin(await person(), headers, 'overview')).toBe('not-admin')
  expect(await checkAdmin(editor.id, headers, 'blog')).toBe('two-step')
  await query(`insert into two_step_login (account_id, secret, enabled_at) values ($1, 'x', now())`, [editor.id])
  expect(await checkAdmin(editor.id, headers, 'blog')).toMatchObject({ id: editor.id, role: 'editor' })
  expect(await checkAdmin(editor.id, headers, 'users')).toBe('role')
})

it('finds people by name and email, and takes the signs of a search as letters', async () => {
  const id = await person('Zorro 100%', 'zorro_one@example.com')
  await person('Zorro Two', 'zorroxone@example.com')
  const find = async (q: string, show?: users.Show) => (await users.findPeople({ q, show })).people.map((p) => p.email)
  expect(await find('zorro')).toEqual(['zorroxone@example.com', 'zorro_one@example.com'])
  expect(await find('ZORRO_ONE')).toEqual(['zorro_one@example.com'])
  expect(await find('100%')).toEqual(['zorro_one@example.com'])
  expect(await find('zorro', 'closed')).toEqual([])
  // Those who have not opened the link in the email yet.
  const before = await users.countPeople()
  await query('update account set email_verified_at = now() where id = $1', [id])
  expect(await find('zorro', 'unconfirmed')).toEqual(['zorroxone@example.com'])
  expect(await users.countPeople()).toEqual({ ...before, unconfirmed: before.unconfirmed - 1 })
  expect(await users.getPerson(id)).toMatchObject({ name: 'Zorro 100%', habits: 0, lastTick: null, sessions: 0, twoStep: false, messages: [] })
  expect(await users.getPerson('nonsense')).toBeNull()
})

it('shows long lists in pages, without leaving anybody out', async () => {
  for (let i = 0; i < users.PAGE + 3; i++) await person(`Many ${i}`)
  const first = await users.findPeople({ q: 'Many ' })
  const second = await users.findPeople({ q: 'Many ', after: first.next! })
  expect([first.people.length, second.people.length, second.next]).toEqual([users.PAGE, 3, null])
  expect(new Set([...first.people, ...second.people].map((p) => p.id)).size).toBe(users.PAGE + 3)
})

it('closes and opens an account, logs it out, and writes that down', async () => {
  const [me, them] = [await admin('support', 'Helper'), await person()]
  await session(them)
  expect(await users.closeAccount(me, them, 'Spam')).toBe('done')
  expect(await users.getPerson(them)).toMatchObject({ closed: true, closedReason: 'Spam', sessions: 0 })
  expect(await users.openAccount(me, them)).toBe('done')
  expect(await users.getPerson(them)).toMatchObject({ closed: false, closedReason: null })
  await session(them)
  await users.logOutEverywhere(me, them)
  expect((await users.getPerson(them))!.sessions).toBe(0)

  const log = await latestActions(10, `user:${them}`)
  expect(log.map((entry) => entry.action)).toEqual(['Logged somebody out everywhere', 'Opened an account again', 'Closed an account'])
  expect(log[2]).toMatchObject({ admin: 'Helper', detail: { reason: 'Spam' }, href: `/admin/users/${them}` })
  // The log stays when somebody leaves, but not their address.
  await query('delete from account where id = $1', [them])
  expect((await latestActions(1, `user:${them}`))[0]).toMatchObject({ about: 'deleted user', href: null })
  await expect(query(`update admin_log set action = 'Nothing'`)).rejects.toThrow('cannot be changed')
})

it('keeps admins safe from each other', async () => {
  const [owner, support, them] = [await admin('owner'), await admin('support'), await person()]
  expect(await users.mayTouch(support, owner.id)).toBe('is-admin')
  expect(await users.mayTouch(support, them)).toBe('done')
  expect(await users.closeAccount(owner, support.id, '')).toBe('is-admin')
  expect(await users.closeAccount(owner, owner.id, '')).toBe('yourself')
  expect(await users.setRole(owner, owner.id, null)).toBe('yourself')
  // The rights are looked up again, so a page that is still open is not enough.
  expect(await users.setRole({ ...support, role: 'owner' }, them, 'owner')).toBe('not-owner')
  expect(await users.setRole(owner, them, 'editor')).toBe('done')
  expect((await users.getPerson(them))!.role).toBe('editor')
  expect(await users.setRole(owner, them, null)).toBe('done')
  expect((await users.getPerson(them))!.role).toBeNull()
})

describe('posts', () => {
  const input = (over: Partial<posts.PostInput> = {}): posts.PostInput => ({
    title: 'Small steps', slug: 'small-steps', excerpt: '', content: 'Walk **once**.', category: '', coverImage: '', coverAlt: '', metaTitle: '', metaDescription: '', publishedAt: null, ...over,
  })
  const save = async (me: Admin, over: Partial<posts.PostInput>, old?: posts.Post) => posts.savePost(me, 'Asha Rao', input(over), old)

  it('go from draft to scheduled to published, and only then can be read', async () => {
    const me = await admin('editor')
    const draft = await save(me, { category: 'Basics' })
    if (!draft.ok) throw new Error(draft.why)
    expect(draft.post).toMatchObject({ live: false, publishedAt: null, category: 'Basics' })
    expect(await getPublishedPost('small-steps')).toBeNull()

    const later = await save(me, { category: 'Basics', publishedAt: new Date(Date.now() + 3_600_000).toISOString() }, draft.post)
    if (!later.ok) throw new Error(later.why)
    expect(await getPublishedPosts()).toEqual([])
    expect((await posts.findPosts({ state: 'scheduled' })).posts).toHaveLength(1)

    const now = await save(me, { category: 'Basics', publishedAt: new Date(Date.now() - 1000).toISOString() }, later.post)
    if (!now.ok) throw new Error(now.why)
    expect(now.post.live).toBe(true)
    expect(await getPublishedPost('small-steps')).toMatchObject({ title: 'Small steps', author: 'Asha Rao', category: 'Basics', minutes: 1, coverImage: null, related: [] })

    // Its address stays while people can read it.
    expect(await save(me, { slug: 'other', publishedAt: now.post.publishedAt }, now.post)).toEqual({ ok: false, why: 'live-address' })
    // Somebody who opened it earlier does not write over it.
    expect(await save(me, { title: 'Old', publishedAt: now.post.publishedAt }, draft.post)).toEqual({ ok: false, why: 'changed' })
    // The topic goes with its last post.
    const moved = await save(me, { category: 'Moods', publishedAt: now.post.publishedAt }, now.post)
    expect(moved.ok).toBe(true)
    expect(await posts.categories()).toEqual(['Moods'])
    await posts.deletePost(me, now.post.id)
    expect([await posts.getPost(now.post.id), await posts.categories()]).toEqual([null, []])
    expect(await save(me, {}, now.post)).toEqual({ ok: false, why: 'missing' })
    expect((await latestActions(9, `post:${now.post.id}`)).map((entry) => entry.action)).toEqual([
      'Deleted a post', 'Changed a post', 'Changed a post', 'Published a post', 'Wrote a draft',
    ])
  })

  it('have an address of their own', async () => {
    const me = await admin('editor')
    expect((await save(me, { slug: 'twice' })).ok).toBe(true)
    expect(await save(me, { slug: 'twice' })).toEqual({ ok: false, why: 'taken' })
    expect(await save(me, { slug: 'daily-habit-tracker-guide' })).toEqual({ ok: false, why: 'taken' })
  })
})

it('answers a message once, and gives it back when the email fails', async () => {
  const [me, other, from] = [await admin('support', 'Helper'), await admin('support'), await person()]
  await messages.saveMessage({ accountId: from, kind: 'bug', name: 'Asha', email: 'asha@example.com', body: 'The timer <b>stops</b>.' })
  const { id } = (await messages.findMessages({ q: 'timer', answered: false })).messages[0]
  expect((await users.getPerson(from))!.messages).toMatchObject([{ id, kind: 'bug', answered: false }])

  mailWorks = false
  expect(await messages.answerMessage(me, id, 'Fixed.')).toBe('not-sent')
  mailWorks = true
  expect(await messages.getMessage(id)).toMatchObject({ answeredAt: null, answeredBy: null, answer: null })

  expect(await Promise.all([messages.answerMessage(me, id, 'Fixed.\n\nThank you.'), messages.answerMessage(other, id, 'Hm.')])).toEqual(['sent', 'already'])
  expect(sent.filter((mail) => mail.to === 'asha@example.com')).toHaveLength(1)
  expect(sent.at(-1)!.letter).toMatchObject({ title: 'Hello Asha', body: ['Fixed.', 'Thank you.'], quote: 'The timer <b>stops</b>.' })
  expect(await messages.getMessage(id)).toMatchObject({ answeredBy: 'Helper', answer: 'Fixed.\n\nThank you.' })

  await messages.markMessage(me, id, false)
  expect(await messages.answerMessage(me, id, 'One more thing.')).toBe('sent')
  expect((await messages.getMessage(id))!.answer).toBe('Fixed.\n\nThank you.\n\n---\n\nOne more thing.')
  await messages.noteOnMessage(me, id, ' Call back ')
  expect((await messages.getMessage(id))!.note).toBe('Call back')
  expect((await latestActions(1, `message:${id}`))[0].action).toBe('Changed the note on a message')
  await messages.deleteMessage(me, id)
  expect(await messages.getMessage(id)).toBeNull()
})

it('puts only people on the newsletter who opened the link, and lets them stop', async () => {
  const me = await admin('support')
  const tokenIn = (path: string) => new URL(path, 'https://example.com').searchParams.get('token')!
  await newsletter.askToConfirm(' Reader@Example.com ', 'blog')
  expect(await subscribers.countSubscribers()).toEqual({ members: 0, waiting: 1, stopped: 0 })
  expect(await subscribers.exportSubscribers(me)).not.toContain('reader@example.com')

  const join = tokenIn(sent.at(-1)!.letter.button!.path)
  expect(await newsletter.confirmSubscriber(`${join}x`)).toBe(false)
  expect(await newsletter.stopByToken(join)).toBe(false)
  expect(await newsletter.confirmSubscriber(join)).toBe(true)
  const stop = tokenIn(/\/unsubscribe\?token=[^\s,"]+/.exec(await subscribers.exportSubscribers(me))![0])
  expect(await newsletter.confirmSubscriber(stop)).toBe(false)
  expect(await newsletter.stopByToken(stop)).toBe(true)
  expect(await subscribers.countSubscribers()).toEqual({ members: 0, waiting: 0, stopped: 1 })
  // The old link in the first email does not bring them back.
  expect(await newsletter.confirmSubscriber(join)).toBe(false)

  await newsletter.askToConfirm('reader@example.com', 'blog')
  expect(await newsletter.confirmSubscriber(tokenIn(sent.at(-1)!.letter.button!.path))).toBe(true)
  await newsletter.stopByEmail('READER@example.com')
  expect((await subscribers.findSubscribers({ q: 'READER', list: 'stopped' })).subscribers).toMatchObject([{ email: 'reader@example.com' }])

  // At most three emails a day to one address, and nobody is told.
  const before = sent.length
  for (let i = 0; i < 3; i++) expect(await newsletter.askToConfirm('reader@example.com', 'blog')).toBe(true)
  expect(sent.length - before).toBe(1)

  await query(`insert into newsletter_subscriber (email, created_at) values ('old@example.com', now() - interval '31 days'), ('new@example.com', now())`)
  await newsletter.forgetUnconfirmed()
  expect((await subscribers.findSubscribers({ list: 'waiting' })).subscribers.map((s) => s.email)).toEqual(['new@example.com'])
})

it('counts new accounts by the clock of the admin', async () => {
  const before = await loadOverview('Asia/Kolkata')
  expect(before.days).toHaveLength(30)
  expect(before.days.at(-1)!.day).toBe(new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }))
  const id = await person()
  await session(id)
  const after = await loadOverview('Asia/Kolkata')
  expect([after.people - before.people, after.newThisWeek - before.newThisWeek, after.active - before.active]).toEqual([1, 1, 1])
  expect(after.days.at(-1)!.count - before.days.at(-1)!.count).toBe(1)
})
