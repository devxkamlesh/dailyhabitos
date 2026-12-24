import type { NextResponse } from 'next/server'
import { checkCode } from '@/lib/auth/two-step'
import { problem } from '@/lib/middleware/account-route'
import { hit } from '@/lib/middleware/rate-limit'

/** Does something only after a correct two-step code. Shares its limit with logging in. */
export async function withCode(accountId: string, code: string, action: () => Promise<NextResponse>): Promise<NextResponse> {
  if (!(await hit(`code:${accountId}`, 10, 15 * 60)).allowed) return problem('Too many tries. Wait 15 minutes.', 429)
  if (!(await checkCode(accountId, code))) return problem('That code is not right, or was already used. Try the next one.')
  return action()
}
