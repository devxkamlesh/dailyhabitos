/** The numbers on the first admin page. Server only. */

import { query, queryOne } from '@/lib/db/pg'

export interface Overview {
  people: number
  newThisWeek: number
  /** Opened the app in the last 7 days. */
  active: number
  members: number
  open: number
  /** New accounts on each of the last 30 days, oldest first. */
  days: { day: string; count: number }[]
}

/** Days are in the time zone of the admin who looks. */
export async function loadOverview(timeZone: string): Promise<Overview> {
  const [numbers, days] = await Promise.all([
    queryOne<Omit<Overview, 'days'>>(
      `select (select count(*)::int from account) as people,
              (select count(*)::int from account where created_at > now() - interval '7 days') as "newThisWeek",
              (select count(*)::int from (
                 select account_id from session where last_seen_at > now() - interval '7 days'
                 union select id from account where last_login_at > now() - interval '7 days') seen) as active,
              (select count(*)::int from newsletter_subscriber where confirmed_at is not null and unsubscribed_at is null) as members,
              (select count(*)::int from message where answered_at is null) as open`
    ),
    query<{ day: string; count: number }>(
      `select d::date::text as day, count(a.id)::int as count
         from generate_series((now() at time zone $1)::date - 29, (now() at time zone $1)::date, interval '1 day') d
         left join account a on a.created_at > now() - interval '32 days' and (a.created_at at time zone $1)::date = d::date
        group by d order by d`,
      [timeZone]
    ),
  ])
  return { ...numbers!, days }
}
