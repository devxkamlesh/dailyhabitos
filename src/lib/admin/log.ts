/** What admins did. The database lets rows be added but never changed. Server only. */

import type { PoolClient } from 'pg'
import { getPool, query } from '@/lib/db/pg'
import type { Admin } from './access'

/** Pass the client of a transaction, so that nothing changes without a line about it. */
export async function record(
  admin: Admin,
  action: string,
  target: string | null = null,
  detail: Record<string, unknown> = {},
  client: Pick<PoolClient, 'query'> = getPool()
): Promise<void> {
  await client.query('insert into admin_log (admin_id, action, target, detail, ip) values ($1, $2, $3, $4, $5)', [
    admin.id, action, target, JSON.stringify(detail), admin.ip,
  ])
}

export interface LogEntry {
  id: string
  admin: string | null
  action: string
  /** What it was about, in words, and where that is now. */
  about: string | null
  href: string | null
  detail: Record<string, unknown>
  at: string
}

/** Targets are ids such as "user:…", so a deleted person leaves no name or address behind in the log. */
export async function latestActions(limit: number, target?: string): Promise<LogEntry[]> {
  const rows = await query<{ id: string; admin: string | null; action: string; target: string | null; email: string | null; post: string | null; detail: Record<string, unknown>; at: Date }>(
    `select l.id::text, p.name as admin, l.action, l.target, a.email, b.title as post, l.detail, l.created_at as at
       from (select * from admin_log where $2::text is null or target = $2 order by id desc limit $1) l
       left join profile p on p.account_id = l.admin_id
       left join account a on l.target = 'user:' || a.id
       left join blog_post b on l.target = 'post:' || b.id
      order by l.id desc`,
    [limit, target ?? null]
  )
  return rows.map(({ target, email, post, at, ...row }) => {
    const [kind, id] = target?.split(':') ?? []
    const href = email ? `/admin/users/${id}` : post ? `/admin/blog/${id}` : null
    return { ...row, about: email ?? post ?? (kind === 'user' || kind === 'post' ? `deleted ${kind}` : null), href, at: at.toISOString() }
  })
}
