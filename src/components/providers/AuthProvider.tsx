'use client'

/**
 * AuthProvider - global auth state
 *
 * Self-hosted replacement for the Supabase client-side session. There is no
 * access token in JavaScript any more: the session lives in an httpOnly cookie
 * that the browser attaches to same-origin requests automatically.
 *
 * That is the whole point of the change. A token held in JS (or worse,
 * localStorage) is readable by any script that gets injected into the page; an
 * httpOnly cookie is not. The tradeoff is that the client can no longer inspect
 * its own session, so `user` here is advisory state for rendering only. Every
 * real decision is made server-side by `validateSession`.
 *
 * Mounted once in the root layout, so both the (app) and (admin) trees share a
 * single fetch of /api/auth/me instead of one per consumer.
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

export type { AuthUser }

export interface AuthActionResult {
  success: boolean
  error?: string
}

interface AuthContextValue {
  user: AuthUser | null
  loading: boolean
  error: string | null
  isAuthenticated: boolean
  signIn: (email: string, password: string) => Promise<AuthActionResult>
  signUp: (email: string, password: string, fullName: string) => Promise<AuthActionResult>
  signOut: () => Promise<void>
  requestPasswordReset: (email: string) => Promise<AuthActionResult>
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

      // /api/auth/me answers 200 with data: null when signed out, because that
      // is a normal state rather than an error.
      setUser(payload.success ? (payload.data ?? null) : null)
      setError(payload.success ? null : payload.error ?? null)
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

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      setError(null)
      const result = await postJson<{ user: AuthUser }>('/api/auth/login', { email, password })

      if (!result.success || !result.data) {
        const message = result.error ?? 'Incorrect email or password'
        setError(message)
        return { success: false, error: message }
      }

      setUser(result.data.user)
      return { success: true }
    },
    []
  )

  const signUp = useCallback(
    async (email: string, password: string, fullName: string): Promise<AuthActionResult> => {
      setError(null)
      const result = await postJson<{ user: AuthUser }>('/api/auth/signup', {
        email,
        password,
        fullName,
      })

      if (!result.success || !result.data) {
        const message = result.error ?? 'Could not create the account'
        setError(message)
        return { success: false, error: message }
      }

      // Signup signs the user straight in, so the cookie is already set.
      setUser(result.data.user)
      return { success: true }
    },
    []
  )

  const signOut = useCallback(async () => {
    // Clear locally first: the UI should react immediately, and the route clears
    // the cookie even when the server-side delete fails.
    setUser(null)
    await postJson('/api/auth/logout')
  }, [])

  const requestPasswordReset = useCallback(async (email: string): Promise<AuthActionResult> => {
    const result = await postJson<{ message: string }>('/api/auth/reset-password', { email })
    return result.success ? { success: true } : { success: false, error: result.error }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      error,
      isAuthenticated: user !== null,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      refresh: load,
    }),
    [user, loading, error, signIn, signUp, signOut, requestPasswordReset, load]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
