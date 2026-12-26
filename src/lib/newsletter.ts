/**
 * The newsletter list. Nobody is on it before they opened the link in the first email, so nobody can sign up
 * somebody else. Server only.
 */

import { createHmac, timingSafeEqual } from 'node:crypto'
import { query, queryOne } from '@/lib/db/pg'
import { sendLetter } from '@/lib/email'
import { hit } from '@/lib/middleware/rate-limit'

const DAYS_TO_CONFIRM = 7

function sign(payload: string): string {
  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < 32) throw new Error('SESSION_SECRET must be set and at least 32 characters')
  return createHmac('sha256', secret).update(`newsletter.${payload}`).digest('base64url')
}

/** The links carry their own proof, so there is nothing to store or to clean up. */
const makeToken = (purpose: 'join' | 'stop', id: string, until = 0) => `${id}.${until}.${sign(`${purpose}.${id}.${until}`)}`

function readToken(purpose: 'join' | 'stop', token: string): string | null {
  const [id, until, signature, ...rest] = token.split('.')
  if (!signature || rest.length) return null
  const [a, b] = [Buffer.from(signature), Buffer.from(sign(`${purpose}.${id}.${until}`))]
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  return Number(until) === 0 || Number(until) > Date.now() ? id : null
}

/** For the end of every newsletter. It keeps working for as long as they are on the list. */
export const stopPath = (id: string) => `/unsubscribe?token=${encodeURIComponent(makeToken('stop', id))}`

/** False when the email could not be sent. The answer is the same whether or not the address was on the list. */
export async function askToConfirm(email: string, source: string): Promise<boolean> {
  const address = email.trim().toLowerCase()
  // Stops somebody from filling a stranger's inbox.
  if (!(await hit(`newsletter:${address}`, 3, 24 * 60 * 60)).allowed) return true
  const row = await queryOne<{ id: string; member: boolean }>(
    `insert into newsletter_subscriber as n (email, source) values ($1, $2)
     on conflict (email) do update set source = coalesce(n.source, excluded.source)
     returning id, confirmed_at is not null and unsubscribed_at is null as member`,
    [address, source]
  )
  const { id, member } = row!
  const { success } = await sendLetter(address, member ? {
    subject: 'You already get the Habitos newsletter',
    title: 'You are already on the list',
    body: ['Somebody, probably you, asked for the Habitos newsletter with this address. You already get it, so there is nothing to do.'],
    button: { label: 'Stop the newsletter', path: stopPath(id) },
  } : {
    subject: 'Confirm that you want the Habitos newsletter',
    title: 'One more step',
    body: [
      'Confirm that you want an email when there is a new guide on building habits.',
      `The link works for ${DAYS_TO_CONFIRM} days. If you did not ask for this, ignore this email and you will not hear from us.`,
    ],
    button: { label: 'Yes, send it to me', path: `/newsletter?token=${encodeURIComponent(makeToken('join', id, Date.now() + DAYS_TO_CONFIRM * 86_400_000))}` },
  })
  return success
}

export async function confirmSubscriber(token: string): Promise<boolean> {
  const id = readToken('join', token)
  // Opening the link twice is fine. One from before they stopped is not a yes any more.
  return id !== null && (await queryOne(
    `update newsletter_subscriber set confirmed_at = coalesce(confirmed_at, now()), unsubscribed_at = null
      where id = $1 and (unsubscribed_at is null or unsubscribed_at < to_timestamp($2 / 1000.0)) returning id`,
    [id, Number(token.split('.')[1]) - DAYS_TO_CONFIRM * 86_400_000]
  )) !== null
}

const STOP = 'update newsletter_subscriber set unsubscribed_at = coalesce(unsubscribed_at, now()) where'

export async function stopByToken(token: string): Promise<boolean> {
  const id = readToken('stop', token)
  if (!id) return false
  await query(`${STOP} id = $1`, [id])
  return true
}

/** Does not say whether the address was on the list. */
export async function stopByEmail(email: string): Promise<void> {
  await query(`${STOP} email = $1`, [email.trim().toLowerCase()])
}

/** Addresses that never confirmed. */
export async function forgetUnconfirmed(): Promise<void> {
  await query(`delete from newsletter_subscriber where confirmed_at is null and created_at < now() - interval '30 days'`)
}
