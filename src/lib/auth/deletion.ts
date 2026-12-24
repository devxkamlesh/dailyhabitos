/**
 * Deleting an account. The person has 7 days to change their mind, and can keep using the app until then.
 * Server only.
 */

import { query, queryOne, transaction } from '@/lib/db/pg'

export const DAYS_TO_CHANGE_MIND = 7

/** Asking again does not move the date. */
export async function scheduleDeletion(accountId: string): Promise<Date> {
  const row = await queryOne<{ delete_at: Date }>(
    'update account set delete_at = coalesce(delete_at, now() + make_interval(days => $2)) where id = $1 returning delete_at',
    [accountId, DAYS_TO_CHANGE_MIND]
  )
  return row!.delete_at
}

export async function cancelDeletion(accountId: string): Promise<void> {
  await query('update account set delete_at = null where id = $1', [accountId])
}

/**
 * Deletes the accounts whose 7 days are over, and returns their emails so they can be told. Habits, ticks,
 * journal and the rest go with the account: the database does that. Messages and the newsletter are kept
 * separately because they also work without an account, so they are removed here.
 */
export async function deleteDueAccounts(limit = 100): Promise<string[]> {
  const due = await query<{ id: string }>('select id from account where delete_at <= now() order by delete_at limit $1', [limit])
  const emails: string[] = []
  for (const { id } of due) {
    const email = await transaction(async (client) => {
      // Checked again under a lock: they may have changed their mind a moment ago.
      const { rows: [account] } = await client.query<{ email: string; verified: boolean }>(
        'select email, email_verified_at is not null as verified from account where id = $1 and delete_at <= now() for update', [id]
      )
      if (!account) return null
      await client.query('delete from message where account_id = $1', [id])
      // Only for a confirmed address, or signing up as somebody else would be a way to unsubscribe them.
      if (account.verified) {
        await client.query('delete from message where lower(email) = $1', [account.email])
        await client.query('delete from newsletter_subscriber where email = $1', [account.email])
      }
      await client.query('delete from account where id = $1', [id])
      return account.email
    })
    if (email) emails.push(email)
  }
  return emails
}

/** Rows that no longer do anything. */
export async function removeExpired(): Promise<void> {
  await query('delete from session where expires_at <= now()')
  await query(`delete from email_link where expires_at <= now() - interval '7 days'`)
  await query('delete from rate_limit where resets_at <= now()')
}
