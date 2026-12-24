/**
 * API Client
 * Following HABITOS_MASTER_ARCHITECTURE.md - Section 5.1 API/Data Fetching Layer
 *
 * This is the ONLY way frontend should communicate with the backend.
 * Never call Supabase directly from components.
 */

import type {
  ApiResponse,
  AuthUser,
} from '@/types/api'
import type { ActiveSession } from '@/lib/auth/service'
import type { Avatar } from '@/lib/avatar'
import type { FocusAnswer } from '@/lib/focus/types'
import type { Day } from '@/lib/habits/day'
import type { HabitInput, HabitsAnswer, TickChange } from '@/lib/habits/types'
import type { Entry, EntryPage, Mood } from '@/lib/journal/types'
import type { QuietHours } from '@/lib/reminders/times'

const API_BASE = '/api'

/**
 * Base fetch wrapper with error handling
 */
async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      // The session is an httpOnly cookie, so it is the only credential these
      // requests carry. Stated explicitly rather than relying on the default,
      // because a request that omits it reads as "signed out" instead of failing
      // loudly.
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })

    const data = await response.json()

    if (!response.ok) {
      return {
        success: false,
        error: data.error || `Request failed with status ${response.status}`,
        status: response.status,
      }
    }

    return data
  } catch (error) {
    console.warn('No answer from the server:', error instanceof Error ? error.message : error)
    return { success: false, error: 'Habitos could not be reached. Check your internet and try again.', status: 0 }
  }
}

const send = <T>(method: string, endpoint: string, body?: unknown) =>
  fetchApi<T>(endpoint, { method, ...(body !== undefined && { body: JSON.stringify(body) }) })

/**
 * API Client
 */
export const api = {
  // ============================================
  // AUTH: logging in and signing up are in AuthProvider
  // ============================================
  auth: {
    resetPassword: (email: string) => send<{ message: string }>('POST', '/auth/reset-password', { email }),
    confirmPasswordReset: (token: string, password: string) =>
      send<{ message: string }>('POST', '/auth/reset-password/confirm', { token, password }),
    verifyEmail: (token: string) => send<{ message: string }>('POST', '/auth/verify', { token }),
    resendVerification: () => send<{ message: string }>('POST', '/auth/verify/resend'),
  },

  // ============================================
  // HABITS: screens use `useHabits`, which keeps one copy for the whole app
  // ============================================
  habits: {
    load: () => fetchApi<HabitsAnswer>('/habits', { cache: 'no-store' }),
    create: (habits: HabitInput[]) => send<HabitsAnswer>('POST', '/habits', { habits }),
    update: (id: string, habit: HabitInput) => send<HabitsAnswer>('PATCH', `/habits/${id}`, habit),
    pause: (id: string, paused: boolean) => send<HabitsAnswer>('PATCH', `/habits/${id}`, { paused }),
    remove: (id: string) => send<HabitsAnswer>('DELETE', `/habits/${id}`),
    order: (ids: string[]) => send<HabitsAnswer>('PUT', '/habits/order', { ids }),
    /** Gives up after a while, so that a bad connection cannot hold up everything behind it. */
    ticks: (accountId: string, ticks: TickChange[]) =>
      fetchApi<{ habitId: string; day: Day; amount: number | null }[]>('/habits/ticks', {
        method: 'PUT', body: JSON.stringify({ accountId, ticks }), signal: AbortSignal.timeout(15_000),
      }),
    note: (id: string, day: Day, note: string) => send<{ saved: true }>('PUT', `/habits/${id}/notes`, { day, note }),
    notes: (id: string) => fetchApi<{ day: Day; note: string }[]>(`/habits/${id}/notes`, { cache: 'no-store' }),
  },

  // ============================================
  // FEEDBACK
  // ============================================
  feedback: {
    /**
     * Submit feedback
     */
    async submit(
      type: 'bug' | 'feature' | 'improvement' | 'other',
      title: string,
      description: string,
      email?: string
    ): Promise<ApiResponse<{ message: string; id: string }>> {
      return fetchApi('/feedback', {
        method: 'POST',
        body: JSON.stringify({ type, title, description, email }),
      })
    },
  },

  // ============================================
  // FOCUS: screens use `useFocus`, which keeps one timer for the whole app
  // ============================================
  focus: {
    load: () => fetchApi<FocusAnswer>('/focus', { cache: 'no-store' }),
    start: (minutes: number, habitId: string | null) => send<FocusAnswer>('POST', '/focus', { minutes, habitId }),
    change: (id: string, action: 'pause' | 'resume' | 'stop') => send<FocusAnswer>('PATCH', `/focus/${id}`, { action }),
  },

  // ============================================
  // REMINDERS
  // ============================================
  reminders: {
    key: () => fetchApi<{ key: string | null }>('/reminders/devices', { cache: 'no-store' }),
    addDevice: (device: { endpoint: string; p256dh: string; auth: string }) => send<{ added: true }>('POST', '/reminders/devices', device),
    removeDevice: (endpoint: string) => send<{ removed: true }>('DELETE', '/reminders/devices', { endpoint }),
    test: () => send<{ sent: number }>('POST', '/reminders/test'),
  },

  // ============================================
  // JOURNAL
  // ============================================
  journal: {
    entry: (day: Day) => fetchApi<Entry>(`/journal/entry?day=${day}`, { cache: 'no-store' }),
    save: (accountId: string, { day, version, mood, reflection, gratitude, wins, challenges }: Entry) => {
      const body = JSON.stringify({ accountId, day, version, mood, reflection, gratitude, wins, challenges })
      // Goes on when the page is closed. Browsers only do that for small ones.
      return fetchApi<{ saved: boolean; entry: Entry }>('/journal/entry', { method: 'PUT', body, keepalive: body.length < 15_000, signal: AbortSignal.timeout(20_000) })
    },
    search: ({ q, mood, before }: { q?: string; mood?: Mood | null; before?: Day }) =>
      fetchApi<EntryPage>(`/journal?${new URLSearchParams({ ...(q && { q }), ...(mood && { mood: String(mood) }), ...(before && { before }) })}`, { cache: 'no-store' }),
  },

  // ============================================
  // SETTINGS
  // ============================================
  settings: {
    update: (changes: Partial<{ name: string; avatar: Avatar; timeZone: string; theme: AuthUser['theme']; sound: boolean; reminders: boolean; quiet: QuietHours | null }>) =>
      send<AuthUser>('PATCH', '/settings', changes),

    /** `current` is ignored for an account that has no password yet. */
    changePassword: (current: string, next: string) => send<{ message: string }>('POST', '/settings/password', { current, next }),

    getSessions: () => send<{ sessions: ActiveSession[] }>('GET', '/settings/sessions'),
    revokeSession: (id: string) => send<{ sessions: ActiveSession[] }>('DELETE', `/settings/sessions/${id}`),
    revokeOtherSessions: () => send<{ sessions: ActiveSession[] }>('DELETE', '/settings/sessions'),

    /** `confirm` is the password, or the email address of an account that only uses Google. */
    startTwoStep: (confirm: string) => send<{ secret: string; qrCode: string }>('POST', '/settings/two-step', { confirm }),
    turnOnTwoStep: (code: string) => send<{ backupCodes: string[] }>('PUT', '/settings/two-step', { code }),
    turnOffTwoStep: (code: string) => send<null>('DELETE', '/settings/two-step', { code }),
    newBackupCodes: (code: string) => send<{ backupCodes: string[] }>('POST', '/settings/two-step/codes', { code }),

    deleteAccount: (confirm: string) => send<{ deleteAt: string }>('DELETE', '/settings/account', { confirm }),
    keepAccount: () => send<{ deleteAt: null }>('POST', '/settings/account'),
  },

}
