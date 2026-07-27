/**
 * The server-side database client. This is what replaces Supabase.
 *
 * `createClient()` returns the PostgREST-shaped adapter from ./postgrest with an
 * `auth` surface bolted on, so the ~1000 existing `.from(...)` chains and
 * `supabase.auth.getUser()` calls keep working while pointing at the self-hosted
 * PostgreSQL instead of Supabase.
 *
 * `@/lib/supabase/server` used to re-export this during the migration so imports could
 * move file by file. That shim is gone, along with the `@supabase/*` packages.
 *
 * ONE CLIENT, NOT TWO
 * Supabase needed two clients: an anon-key one carrying the user's JWT for RLS, and a
 * service-role one to bypass RLS for cross-user work. There is only one here, because
 * `dhos_app` holds BYPASSRLS and there is no JWT to carry. `createServiceClient()`
 * remains as an alias so the call sites that reach for it still compile, but it is the
 * same client.
 *
 * WHAT THAT MEANS FOR SCOPING
 * RLS no longer separates users. The `.eq('user_id', ...)` in each handler does. That
 * is not a new risk — the app already used the service-role key for the majority of
 * its reads — but it is now the only boundary, so a handler missing its filter returns
 * other people's rows.
 */

import { cookies } from 'next/headers'
import { createPostgresClient, type PostgresClient } from './postgrest'
import { validateSession, type SessionUser } from '@/lib/auth/service'
import { sessionCookieName } from '@/lib/auth/session'

/** The shape of the Supabase user object that existing call sites destructure. */
export interface BridgedUser {
  id: string
  email: string
  created_at: string
  user_metadata: { full_name: string | null; avatar_url: string | null }
  app_metadata: { provider: string; providers: string[] }
  identities: Array<{ id: string; provider: string }>
}

function toBridgedUser(user: SessionUser): BridgedUser {
  return {
    id: user.id,
    email: user.email,
    created_at: user.createdAt,
    user_metadata: { full_name: user.fullName, avatar_url: user.avatarUrl },
    app_metadata: { provider: 'email', providers: ['email'] },
    identities: [{ id: user.id, provider: 'email' }],
  }
}

interface AuthSurface {
  getUser(): Promise<{ data: { user: BridgedUser | null }; error: { message: string } | null }>
  getSession(): Promise<{ data: { session: { user: BridgedUser } | null }; error: null }>
  signOut(): Promise<{ error: null }>
}

export type ServerClient = PostgresClient & { auth: AuthSurface }

function authSurface(user: SessionUser | null): AuthSurface {
  const bridged = user ? toBridgedUser(user) : null

  return {
    async getUser() {
      return bridged
        ? { data: { user: bridged }, error: null }
        : { data: { user: null }, error: { message: 'Auth session missing' } }
    },

    async getSession() {
      // No access token to hand out: the session is an opaque server-side row, and the
      // cookie is httpOnly precisely so nothing can read it. Anything that needed the
      // token to authenticate elsewhere has to call this server instead.
      return bridged ? { data: { session: { user: bridged } }, error: null } : { data: { session: null }, error: null }
    },

    async signOut() {
      // Sign-out is POST /api/auth/logout, which deletes the session row. Doing it
      // here would only clear a Supabase cookie that no longer exists.
      return { error: null }
    },
  }
}

/**
 * Request-scoped client. Resolves the caller from the self-hosted session cookie.
 *
 * Async because reading cookies is, and because every existing call site already
 * writes `await createClient()`.
 */
export async function createClient(): Promise<ServerClient> {
  const cookieStore = await cookies()
  const user = await validateSession(cookieStore.get(sessionCookieName())?.value)

  return Object.assign(createPostgresClient(), { auth: authSurface(user) })
}

/**
 * Same client, no session lookup. For cron jobs, webhooks and service code that has no
 * request context — and for the call sites that previously reached for the service-role
 * key to read across users.
 */
export function createServiceClient(): ServerClient {
  return Object.assign(createPostgresClient(), { auth: authSurface(null) })
}

/** Alias used by the service layer. */
export const getServiceClient = createServiceClient
