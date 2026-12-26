/** Wraps route handlers so that each one only has to say what it does. */

import { NextResponse, type NextRequest } from 'next/server'
import type { ZodType } from 'zod'
import { isSameOrigin } from '@/lib/auth/request'
import { validateSession, type SessionUser } from '@/lib/auth/service'
import { sessionCookieName } from '@/lib/auth/session'
import { getRateLimitHeaders, rateLimit, type LimitName } from './rate-limit'

export const ok = <T>(data: T, status = 200) => NextResponse.json({ success: true, data }, { status, headers: { 'Cache-Control': 'no-store' } })
export const problem = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status })

interface Common<B> {
  request: NextRequest
  body: B
  /** The changing parts of the address, such as the id in /api/habits/[id]. */
  params: Record<string, string>
  /** The session cookie of this browser. */
  cookie: string | undefined
}

interface Options<B> {
  limit: LimitName
  body?: ZodType<B>
  /** What to say when the body is not right. */
  bodyError?: string
}

const LARGEST_BODY = 1_000_000

/** The body, or null when it is not JSON. Stops reading when it gets too large, whatever size the request said it was. */
async function readJson(request: NextRequest): Promise<unknown> {
  const parts: Uint8Array[] = []
  let size = 0
  const reader = request.body?.getReader()
  for (let next = await reader?.read(); next && !next.done; next = await reader?.read()) {
    size += next.value.length
    if (size > LARGEST_BODY) {
      void reader?.cancel()
      return null
    }
    parts.push(next.value)
  }
  try {
    return JSON.parse(Buffer.concat(parts).toString('utf8'))
  } catch {
    return null
  }
}

/** For anyone, logged in or not. Checks the address limit, that the request came from our site, and the body. */
export function publicRoute<B = undefined>(options: Options<B>, handler: (input: Common<B>) => Promise<NextResponse>) {
  return async (request: NextRequest, context: { params: Promise<Record<string, string>> }): Promise<NextResponse> => {
    try {
      const limit = await rateLimit(request, options.limit)
      if (!limit.allowed) {
        return NextResponse.json(
          { success: false, error: 'Too many tries. Wait a few minutes and try again.', retryAfter: limit.retryAfter },
          { status: 429, headers: getRateLimitHeaders(limit) }
        )
      }
      if (request.method !== 'GET' && !isSameOrigin(request)) return problem('This request did not come from Habitos.', 403)

      let body = undefined as B
      if (options.body) {
        const parsed = options.body.safeParse(await readJson(request))
        if (!parsed.success) return problem(options.bodyError ?? 'Something in that form is not right.')
        body = parsed.data
      }
      return await handler({ request, body, params: await context.params, cookie: request.cookies.get(sessionCookieName())?.value })
    } catch (error) {
      console.error(`${request.method} ${request.nextUrl.pathname} failed`, error)
      return problem('Something went wrong on our side. Try again in a moment.', 500)
    }
  }
}

/** The same, for a logged-in person. */
export function accountRoute<B = undefined>(options: Options<B>, handler: (input: Common<B> & { user: SessionUser }) => Promise<NextResponse>) {
  return publicRoute(options, async (input) => {
    const user = await validateSession(input.cookie)
    return user ? handler({ ...input, user }) : problem('You are logged out. Log in and try again.', 401)
  })
}
