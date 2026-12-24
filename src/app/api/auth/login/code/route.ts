/** POST /api/auth/login/code: the second step, a code from the authenticator app or a backup code. */

import { z } from 'zod'
import { deviceOf } from '@/lib/auth/request'
import { signInWithCode } from '@/lib/auth/service'
import { CODE_COOKIE } from '@/lib/auth/session'
import { problem, publicRoute } from '@/lib/middleware/account-route'
import { answerSignIn } from '../answer'

export const dynamic = 'force-dynamic'

export const POST = publicRoute(
  { limit: 'auth', body: z.object({ code: z.string().trim().min(1).max(30) }), bodyError: 'Enter the code.' },
  async ({ request, body }) => {
    const result = await signInWithCode(request.cookies.get(CODE_COOKIE)?.value, body.code, deviceOf(request))
    if (result.ok) return answerSignIn(result)
    if (result.error === 'too_late') return problem('That took longer than 10 minutes. Log in again.', 401)
    if (result.error === 'wrong') return problem('That code is not right, or was already used. Try the next one.')
    return problem('Too many tries. Wait 15 minutes and log in again.', 429)
  }
)
