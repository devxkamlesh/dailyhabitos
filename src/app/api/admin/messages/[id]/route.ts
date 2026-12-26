/** POST answers a message by email, PATCH marks it or keeps a note, DELETE removes it. */

import { z } from 'zod'
import { answerMessage, deleteMessage, markMessage, noteOnMessage, type AnswerResult } from '@/lib/admin/messages'
import { isId } from '@/lib/admin/users'
import { ok, problem } from '@/lib/middleware/account-route'
import { adminRoute } from '@/lib/middleware/admin-route'

const MISSING = 'This message does not exist any more.'
const PROBLEMS: Record<Exclude<AnswerResult, 'sent'>, string> = {
  missing: MISSING,
  already: 'Another admin answered this message in the meantime.',
  'no-email': 'This person left no email address.',
  'not-sent': 'The email could not be sent, so nothing was saved. System health may say why.',
}

export const POST = adminRoute(
  'messages',
  { limit: 'api', body: z.object({ answer: z.string().trim().min(1).max(10_000) }), bodyError: 'Write an answer first.' },
  async ({ admin, params: { id }, body }) => {
    const result = isId(id) ? await answerMessage(admin, id, body.answer) : 'missing'
    return result === 'sent' ? ok({ sent: true }) : problem(PROBLEMS[result], result === 'missing' ? 404 : result === 'not-sent' ? 502 : 409)
  }
)

export const PATCH = adminRoute(
  'messages',
  { limit: 'api', body: z.union([z.object({ answered: z.boolean() }), z.object({ note: z.string().max(5000) })]) },
  async ({ admin, params: { id }, body }) => {
    if (!isId(id)) return problem(MISSING, 404)
    if ('note' in body) await noteOnMessage(admin, id, body.note)
    else await markMessage(admin, id, body.answered)
    return ok({ saved: true })
  }
)

export const DELETE = adminRoute('messages', { limit: 'api' }, async ({ admin, params: { id } }) => {
  if (!isId(id)) return problem(MISSING, 404)
  await deleteMessage(admin, id)
  return ok({ deleted: true })
})
