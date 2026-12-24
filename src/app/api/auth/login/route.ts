/** POST /api/auth/login: email and password. Answers `needsCode` when the account has two-step login. */

import { z } from 'zod'
import { deviceOf } from '@/lib/auth/request'
import { signIn } from '@/lib/auth/service'
import { problem, publicRoute } from '@/lib/middleware/account-route'
import { answerSignIn } from './answer'

export const dynamic = 'force-dynamic'

export const POST = publicRoute(
  {
    limit: 'auth',
    body: z.object({ email: z.string().max(320), password: z.string().min(1).max(200) }),
    bodyError: 'Wrong email or password.',
  },
  async ({ request, body }) => {
    const result = await signIn(body, deviceOf(request))
    if (result.ok) return answerSignIn(result)
    if (result.error === 'locked') return problem('Too many wrong passwords. Try again in 15 minutes, or reset your password.', 423)
    if (result.error === 'banned') return problem('This account has been closed. Contact us if you think that is a mistake.', 403)
    return problem('Wrong email or password.', 401)
  }
)
