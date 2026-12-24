/**
 * API Types
 * Following HABITOS_MASTER_ARCHITECTURE.md - Section 11.3 API Contracts
 */

import type { Avatar } from '@/lib/avatar'

// ============================================
// COMMON RESPONSE TYPES
// ============================================

export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  message?: string
  /** Of a failed request. 0 when no answer came at all. */
  status?: number
}

// ============================================
// AUTH TYPES
// ============================================

/**
 * The authenticated user as the client sees it.
 *
 * Canonical shape: the API routes, the api client, and AuthProvider all use this
 * one definition so they cannot drift apart.
 */
export interface AuthUser {
  id: string
  email: string
  fullName: string
  /** Null until they choose one. */
  avatar: Avatar | null
  timeZone: string
  theme: 'light' | 'dark' | 'system'
  isAdmin: boolean
  emailVerified: boolean
  createdAt: string
  /** When the account will be deleted, if they asked for that. */
  deleteAt: string | null
}
