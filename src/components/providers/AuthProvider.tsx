'use client'

/**
 * Who is logged in, for client components.
 *
 * The session is in a cookie that scripts cannot read, so this asks the server once and shares the answer. It is
 * only for drawing the page: every request is checked again on the server.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { AuthUser } from '@/types/api'
import { forgetCopy } from '@/lib/habits/device'
import { browserTimeZone } from '@/lib/time-zones'

export type { AuthUser }

export interface AuthActionResult {
  success: boolean
  error?: string
  /** The password was right, and the two-step code is still needed. */
  needsCode?: boolean
}

interface AuthContextValue {
  user: AuthUser | null
  loading: boolean
  error: string | null
  isAuthenticated: boolean
  signIn: (email: string, password: string) => Promise<AuthActionResult>
  signInWithCode: (code: string) => Promise<AuthActionResult>
  signUp: (email: string, password: string, name: string) => Promise<AuthActionResult>
  signOut: () => Promise<void>
  /** Re-reads the session from the server. Call after anything that changes the profile. */
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

interface Envelope<T> {
  success: boolean
  data?: T
  error?: string
}

async function postJson<T>(url: string, body?: unknown): Promise<Envelope<T>> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // Explicit rather than relying on the default: the session cookie is the
      // only credential, so a request that silently omits it is a silent logout.
      credentials: 'same-origin',
      body: body === undefined ? undefined : JSON.stringify(body),
    })

    const payload = (await response.json().catch(() => null)) as Envelope<T> | null
    if (!payload) {
      return { success: false, error: 'Unexpected response from the server' }
    }
    if (!response.ok) {
      return { success: false, error: payload.error || 'Request failed' }
    }
    return payload
  } catch {
    return { success: false, error: 'Network error. Check your connection and try again.' }
  }
}

/** Inside the app the server already knows who it is, so nothing has to wait for the question above, or jump when the answer comes. */
export function KnownUser({ user, children }: { user: AuthUser; children: ReactNode }) {
  const auth = useAuth()
  const value = useMemo(() => (auth.loading ? { ...auth, user, loading: false, isAuthenticated: true } : auth), [auth, user])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const response = await fetch('/api/auth/me', {
        credentials: 'same-origin',
        // The session must never come from the HTTP cache, or a signed-out user
        // keeps seeing their own name in the sidebar.
        cache: 'no-store',
      })
      const payload = (await response.json()) as Envelope<AuthUser | null>

      setUser(payload.success ? (payload.data ?? null) : null)
      setError(payload.success ? null : payload.error ?? null)
      if (payload.success && !payload.data) void forgetCopy()
    } catch {
      setUser(null)
      setError('Could not reach the server')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  /** Sends one step of logging in. When it was the last one, finds out who that is. */
  const logIn = useCallback(
    async (url: string, body: unknown): Promise<AuthActionResult> => {
      const result = await postJson<{ needsCode: boolean }>(url, body)
      if (!result.success) return { success: false, error: result.error }
      if (result.data?.needsCode) return { success: true, needsCode: true }
      await load()
      return { success: true }
    },
    [load]
  )
  const signIn = useCallback((email: string, password: string) => logIn('/api/auth/login', { email, password }), [logIn])
  const signInWithCode = useCallback((code: string) => logIn('/api/auth/login/code', { code }), [logIn])
  const signUp = useCallback(
    (email: string, password: string, name: string) => logIn('/api/auth/signup', { email, password, name, timeZone: browserTimeZone() }),
    [logIn]
  )

  const signOut = useCallback(async () => {
    // Clear locally first: the UI should react immediately, and the route clears
    // the cookie even when the server-side delete fails.
    setUser(null)
    await postJson('/api/auth/logout')
    await forgetCopy()
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      error,
      isAuthenticated: user !== null,
      signIn,
      signInWithCode,
      signUp,
      signOut,
      refresh: load,
    }),
    [user, loading, error, signIn, signInWithCode, signUp, signOut, load]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
