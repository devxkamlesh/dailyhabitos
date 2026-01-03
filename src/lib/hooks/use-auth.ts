/**
 * useAuth Hook
 * Following HABITOS_MASTER_ARCHITECTURE.md - Section 5.1 API/Data Fetching Layer
 *
 * This hook provides auth state for UI components.
 * All actual auth decisions happen server-side.
 */

'use client'

import { useState, useEffect, useCallback } from 'react'
import { User, Session } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api/client'

interface AuthState {
  user: User | null
  session: Session | null
  loading: boolean
  error: string | null
}

interface UseAuthReturn extends AuthState {
  signIn: (email: string, password: string) => Promise<boolean>
  signUp: (email: string, password: string, fullName: string) => Promise<boolean>
  signOut: () => Promise<void>
  signInWithGoogle: () => Promise<void>
  resetPassword: (email: string) => Promise<boolean>
  refreshSession: () => Promise<void>
}

export function useAuth(): UseAuthReturn {
  const [state, setState] = useState<AuthState>({
    user: null,
    session: null,
    loading: true,
    error: null,
  })

  const router = useRouter()
  const supabase = createClient()

  // Initialize auth state
  useEffect(() => {
    const initAuth = async () => {
      try {
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession()

        if (error) {
          setState((prev) => ({ ...prev, error: error.message, loading: false }))
          return
        }

        setState({
          user: session?.user ?? null,
          session,
          loading: false,
          error: null,
        })
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error: 'Failed to initialize auth',
          loading: false,
        }))
      }
    }

    initAuth()

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      setState((prev) => ({
        ...prev,
        user: session?.user ?? null,
        session,
        loading: false,
      }))

      if (event === 'SIGNED_OUT') {
        router.push('/login')
      }
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [supabase, router])

  // Sign in with email/password
  const signIn = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      setState((prev) => ({ ...prev, loading: true, error: null }))

      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (error) {
          setState((prev) => ({ ...prev, error: error.message, loading: false }))
          return false
        }

        setState({
          user: data.user,
          session: data.session,
          loading: false,
          error: null,
        })

        return true
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error: 'Sign in failed',
          loading: false,
        }))
        return false
      }
    },
    [supabase]
  )

  // Sign up with email/password
  const signUp = useCallback(
    async (
      email: string,
      password: string,
      fullName: string
    ): Promise<boolean> => {
      setState((prev) => ({ ...prev, loading: true, error: null }))

      try {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
            },
          },
        })

        if (error) {
          setState((prev) => ({ ...prev, error: error.message, loading: false }))
          return false
        }

        if (data.user) {
          // Create profile via API client (server-side)
          await api.auth.createProfile(data.user.id, email, fullName)
        }

        setState({
          user: data.user,
          session: data.session,
          loading: false,
          error: null,
        })

        return true
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error: 'Sign up failed',
          loading: false,
        }))
        return false
      }
    },
    [supabase]
  )

  // Sign out
  const signOut = useCallback(async (): Promise<void> => {
    setState((prev) => ({ ...prev, loading: true }))

    try {
      await supabase.auth.signOut()
      setState({
        user: null,
        session: null,
        loading: false,
        error: null,
      })
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: 'Sign out failed',
        loading: false,
      }))
    }
  }, [supabase])

  // Sign in with Google
  const signInWithGoogle = useCallback(async (): Promise<void> => {
    setState((prev) => ({ ...prev, loading: true, error: null }))

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          scopes: 'email profile',
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      })

      if (error) {
        setState((prev) => ({ ...prev, error: error.message, loading: false }))
      }
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: 'Google sign in failed',
        loading: false,
      }))
    }
  }, [supabase])

  // Reset password
  const resetPassword = useCallback(
    async (email: string): Promise<boolean> => {
      setState((prev) => ({ ...prev, loading: true, error: null }))

      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        })

        if (error) {
          setState((prev) => ({ ...prev, error: error.message, loading: false }))
          return false
        }

        setState((prev) => ({ ...prev, loading: false }))
        return true
      } catch (error) {
        setState((prev) => ({
          ...prev,
          error: 'Password reset failed',
          loading: false,
        }))
        return false
      }
    },
    [supabase]
  )

  // Refresh session
  const refreshSession = useCallback(async (): Promise<void> => {
    try {
      const { data, error } = await supabase.auth.refreshSession()

      if (error) {
        console.error('Session refresh error:', error)
        return
      }

      setState((prev) => ({
        ...prev,
        user: data.user,
        session: data.session,
      }))
    } catch (error) {
      console.error('Session refresh failed:', error)
    }
  }, [supabase])

  return {
    ...state,
    signIn,
    signUp,
    signOut,
    signInWithGoogle,
    resetPassword,
    refreshSession,
  }
}