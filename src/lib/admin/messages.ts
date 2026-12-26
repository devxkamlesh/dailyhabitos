/** Reading and answering messages. Server only. */

import { query, queryOne, transaction } from '@/lib/db/pg'
import { CONTACT_EMAIL, sendLetter } from '@/lib/email'
import type { Admin } from './access'
import { record } from './log'
import { contains, isId, PAGE } from './users'

export async function saveMessage(message: { accountId?: string | null; kind: string; name: string; email: string; body: string }): Promise<void> {
  await query('insert into message (account_id, kind, name, email, body) values ($1, $2, $3, $4, $5)', [
    message.accountId ?? null, message.kind, message.name, message.email, message.body,
  ])
}

export interface Message {
  id: string
  /** Set when they were logged in, so the name and email are really theirs. */
  accountId: string | null
  kind: string
  name: string | null
  email: string | null
  body: string
  at: string
  answeredAt: string | null
  answeredBy: string | null
  answer: string | null
  note: string | null
}

const MESSAGE = `
  select m.id, m.account_id as "accountId", m.kind, m.name, m.email, m.body, m.created_at as at, m.answered_at as "answeredAt",
         p.name as "answeredBy", m.answer, m.admin_note as note
    from message m left join profile p on p.account_id = m.answered_by`
type Row = Omit<Message, 'at' | 'answeredAt'> & { at: Date; answeredAt: Date | null }
const toMessage = (row: Row): Message => ({ ...row, at: row.at.toISOString(), answeredAt: row.answeredAt?.toISOString() ?? null })

export const openMessages = async () =>
  (await queryOne<{ count: number }>('select count(*)::int as count from message where answered_at is null'))!.count

export async function findMessages({ q = '', answered, after }: { q?: string; answered: boolean; after?: string }): Promise<{ messages: Message[]; next: string | null }> {
  const rows = await query<Row>(
    `${MESSAGE} where (m.answered_at is not null) = $1 and ($2 = '%%' or m.body ilike $2 or m.email ilike $2 or m.name ilike $2) and ($3::uuid is null or m.id < $3)
      order by m.id desc limit $4`,
    [answered, contains(q), isId(after) ? after : null, PAGE + 1]
  )
  const messages = rows.slice(0, PAGE).map(toMessage)
  return { messages, next: rows.length > PAGE ? messages[PAGE - 1].id : null }
}

export async function getMessage(id: string): Promise<Message | null> {
  const row = isId(id) ? await queryOne<Row>(`${MESSAGE} where m.id = $1`, [id]) : null
  return row && toMessage(row)
}

export type AnswerResult = 'sent' | 'missing' | 'already' | 'no-email' | 'not-sent'

/** Emails the answer. The message is taken first, so two admins cannot both answer it, and is given back when the email fails. */
export async function answerMessage(admin: Admin, id: string, answer: string): Promise<AnswerResult> {
  const message = await getMessage(id)
  if (!message) return 'missing'
  if (!message.email) return 'no-email'
  const taken = await queryOne('update message set answered_at = now(), answered_by = $2 where id = $1 and answered_at is null returning id', [id, admin.id])
  if (!taken) return 'already'
  const { success } = await sendLetter(message.email, {
    subject: 'Our answer to your message to Habitos',
    title: message.name ? `Hello ${message.name}` : 'Hello',
    body: answer.trim().split(/\n{2,}/),
    quote: message.body,
    replyTo: CONTACT_EMAIL,
  })
  if (!success) {
    await query('update message set answered_at = null, answered_by = null where id = $1', [id])
    return 'not-sent'
  }
  await transaction(async (client) => {
    // After "Open again" there is an earlier answer, which stays.
    await client.query(`update message set answer = right(concat_ws(E'\\n\\n---\\n\\n', answer, $2::text), 50000) where id = $1`, [id, answer.trim()])
    await record(admin, 'Answered a message', `message:${id}`, {}, client)
  })
  return 'sent'
}

/** Without sending anything. */
export async function markMessage(admin: Admin, id: string, answered: boolean): Promise<void> {
  await transaction(async (client) => {
    const { rowCount } = await client.query(
      `update message set answered_at = case when $2 then now() end, answered_by = case when $2 then $3::uuid end where id = $1 and (answered_at is not null) <> $2`,
      [id, answered, admin.id]
    )
    if (rowCount) await record(admin, answered ? 'Marked a message as done' : 'Opened a message again', `message:${id}`, {}, client)
  })
}

export async function noteOnMessage(admin: Admin, id: string, note: string): Promise<void> {
  await transaction(async (client) => {
    const { rowCount } = await client.query('update message set admin_note = $2 where id = $1', [id, note.trim() || null])
    if (rowCount) await record(admin, 'Changed the note on a message', `message:${id}`, {}, client)
  })
}

export async function deleteMessage(admin: Admin, id: string): Promise<void> {
  await transaction(async (client) => {
    const { rowCount } = await client.query('delete from message where id = $1', [id])
    if (rowCount) await record(admin, 'Deleted a message', `message:${id}`, {}, client)
  })
}
