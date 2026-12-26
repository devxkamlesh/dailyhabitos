/** The newsletter list for admins. Server only. */

import { toCsv } from '@/lib/auth/export'
import { query, queryOne, transaction } from '@/lib/db/pg'
import { appUrl } from '@/lib/email'
import { stopPath } from '@/lib/newsletter'
import type { Admin } from './access'
import { record } from './log'
import { contains, isId, PAGE } from './users'

export const LISTS = ['members', 'waiting', 'stopped'] as const
export type List = (typeof LISTS)[number]

const WHERE: Record<List, string> = {
  members: 'confirmed_at is not null and unsubscribed_at is null',
  waiting: 'confirmed_at is null and unsubscribed_at is null',
  stopped: 'unsubscribed_at is not null',
}

export interface Subscriber { id: string; email: string; source: string | null; at: string }

export const countSubscribers = async () =>
  (await queryOne<Record<List, number>>(
    `select ${LISTS.map((list) => `count(*) filter (where ${WHERE[list]})::int as ${list}`).join(', ')} from newsletter_subscriber`
  ))!

export async function findSubscribers({ q = '', list, after }: { q?: string; list: List; after?: string }): Promise<{ subscribers: Subscriber[]; next: string | null }> {
  const rows = await query<{ id: string; email: string; source: string | null; at: Date }>(
    `select id, email, source, coalesce(unsubscribed_at, confirmed_at, created_at) as at from newsletter_subscriber
      where ${WHERE[list]} and ($1 = '%%' or email like $1) and ($2::uuid is null or id < $2) order by id desc limit $3`,
    [contains(q.toLowerCase()), isId(after) ? after : null, PAGE + 1]
  )
  const subscribers = rows.slice(0, PAGE).map((row) => ({ ...row, at: row.at.toISOString() }))
  return { subscribers, next: rows.length > PAGE ? subscribers[PAGE - 1].id : null }
}

/** Only people who said yes, each with their own link to stop, which has to be in every newsletter. */
export async function exportSubscribers(admin: Admin): Promise<string> {
  const rows = await query<{ id: string; email: string; since: string }>(
    `select id, email, to_char(confirmed_at at time zone 'UTC', 'YYYY-MM-DD') as since from newsletter_subscriber where ${WHERE.members} order by id`
  )
  await record(admin, 'Downloaded the newsletter list', null, { addresses: rows.length })
  return toCsv(['email', 'since', 'unsubscribe_link'], rows.map((row) => ({ ...row, unsubscribe_link: appUrl() + stopPath(row.id) })))
}

export async function deleteSubscriber(admin: Admin, id: string): Promise<void> {
  await transaction(async (client) => {
    const { rowCount } = await client.query('delete from newsletter_subscriber where id = $1', [id])
    if (rowCount) await record(admin, 'Removed a newsletter address', null, {}, client)
  })
}
