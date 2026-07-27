'use client'

/**
 * useAuth - re-export of the single auth context.
 *
 * This used to be a second, independent Supabase auth hook: every component that
 * imported it opened its own `onAuthStateChange` subscription and kept its own
 * copy of the session, so ten consumers meant ten subscriptions that could
 * disagree with each other.
 *
 * It is now a thin alias for the provider mounted in the root layout, kept only
 * so existing imports from '@/lib/hooks/use-auth' keep working.
 */

export { useAuth, type AuthUser, type AuthActionResult } from '@/components/providers/AuthProvider'
