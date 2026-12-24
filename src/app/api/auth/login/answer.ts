import type { NextResponse } from 'next/server'
import type { SignInResult } from '@/lib/auth/service'
import { setCodeCookie, setSessionCookie } from '@/lib/auth/session'
import { ok } from '@/lib/middleware/account-route'

/** Logs the browser in, or lets it wait for the two-step code. */
export function answerSignIn({ needsCode, cookie }: Extract<SignInResult, { ok: true }>): NextResponse {
  const response = ok({ needsCode })
  if (needsCode) setCodeCookie(response, cookie)
  else setSessionCookie(response, cookie)
  return response
}
