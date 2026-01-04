/**
 * Input Validation Library
 * Comprehensive server-side validation for all user inputs
 * Following HABITOS_MASTER_ARCHITECTURE.md - Section 11.3 API Contracts
 */

import { z } from 'zod'

// ============================================
// COMMON VALIDATORS
// ============================================

export const uuidSchema = z.string().uuid('Invalid UUID format')

export const emailSchema = z.string().email('Invalid email format').max(255)

export const usernameSchema = z
  .string()
  .min(3, 'Username must be at least 3 characters')
  .max(30, 'Username must be at most 30 characters')
  .regex(
    /^[a-zA-Z0-9_-]+$/,
    'Username can only contain letters, numbers, underscores, and hyphens'
  )

export const passwordSchema = z
  .string()
  .min(6, 'Password must be at least 6 characters')
  .max(128, 'Password must be at most 128 characters')

export const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')

// ============================================
// AUTH VALIDATORS
// ============================================

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
})

export const signupSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  fullName: z.string().min(1, 'Name is required').max(100, 'Name too long'),
})

export const resetPasswordSchema = z.object({
  email: emailSchema,
})

export const updatePasswordSchema = z.object({
  password: passwordSchema,
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
})

// ============================================
// PROFILE VALIDATORS
// ============================================

export const updateProfileSchema = z.object({
  username: usernameSchema.optional().nullable(),
  display_name: z.string().max(50).optional().nullable(),
  full_name: z.string().max(100).optional(),
  bio: z.string().max(500).optional().nullable(),
  avatar_url: z.string().url().max(500).optional().or(z.literal('')).nullable(),
  avatar_config: z.object({
    style: z.string(),
    seed: z.string(),
  }).optional().nullable(),
  timezone: z.string().max(50).optional().nullable(),
  social_links: z.object({
    twitter: z.string().max(50).optional(),
    github: z.string().max(50).optional(),
    linkedin: z.string().max(100).optional(),
    instagram: z.string().max(50).optional(),
  }).optional().nullable(),
})

// ============================================
// HABIT VALIDATORS
// ============================================

export const habitCategorySchema = z.enum([
  'morning',
  'afternoon',
  'evening',
  'night',
  'health',
  'fitness',
  'work',
  'learning',
  'mindfulness',
  'social',
  'finance',
  'creative',
  'general',
])

export const habitTypeSchema = z.enum(['boolean', 'numeric'])

export const habitFrequencySchema = z.enum(['daily', 'weekdays', 'weekends', 'custom'])

export const moodSchema = z.enum(['happy', 'neutral', 'sad', 'stressed'])

export const completionSourceSchema = z.enum(['manual', 'focus_timer', 'auto', 'api'])

const timeRegex = /^\d{2}:\d{2}$/
const dateRegex = /^\d{4}-\d{2}-\d{2}$/

export const createHabitSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name too long'),
  description: z.string().max(500, 'Description too long').optional(),
  category: habitCategorySchema.default('general'),
  type: habitTypeSchema.default('boolean'),
  target_value: z.number().int().positive().max(10000).optional(),
  target_unit: z.string().max(50).optional(),
  xp_reward: z.number().int().min(5).max(100).default(10),
  frequency: habitFrequencySchema.default('daily'),
  days_of_week: z.array(z.number().int().min(1).max(7)).default([1, 2, 3, 4, 5, 6, 7]),
  // Time window
  start_time: z.string().regex(timeRegex, 'Invalid time format (HH:MM)').optional(),
  end_time: z.string().regex(timeRegex, 'Invalid time format (HH:MM)').optional(),
  reminder_time: z.string().regex(timeRegex, 'Invalid time format (HH:MM)').optional(),
  // Habit duration
  start_date: z.string().regex(dateRegex, 'Invalid date format (YYYY-MM-DD)').optional(),
  end_date: z.string().regex(dateRegex, 'Invalid date format (YYYY-MM-DD)').optional(),
  tags: z.array(z.string().max(30)).max(10).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid hex color').optional(),
  icon: z.string().max(50).optional(),
  is_active: z.boolean().default(true),
}).refine(data => {
  // Numeric habits require target_value
  if (data.type === 'numeric') {
    return data.target_value !== undefined && data.target_value > 0
  }
  return true
}, { message: 'Numeric habits require a positive target value' })
.refine(data => {
  // End time must be after start time
  if (data.start_time && data.end_time) {
    return data.end_time > data.start_time
  }
  return true
}, { message: 'End time must be after start time' })
.refine(data => {
  // End date must be after start date
  if (data.start_date && data.end_date) {
    return data.end_date > data.start_date
  }
  return true
}, { message: 'End date must be after start date' })
.transform(data => ({
  ...data,
  // Auto-enable focus mode when target_unit is 'minutes'
  requires_focus: data.target_unit === 'minutes',
  min_focus_minutes: data.target_unit === 'minutes' ? (data.target_value || 25) : 25,
}))

export const updateHabitSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  category: habitCategorySchema.optional(),
  target_value: z.number().int().positive().max(10000).optional(),
  target_unit: z.string().max(50).optional(),
  xp_reward: z.number().int().min(5).max(100).optional(),
  frequency: habitFrequencySchema.optional(),
  days_of_week: z.array(z.number().int().min(1).max(7)).optional(),
  // Time window
  start_time: z.string().regex(timeRegex).optional().nullable(),
  end_time: z.string().regex(timeRegex).optional().nullable(),
  reminder_time: z.string().regex(timeRegex).optional().nullable(),
  // Habit duration
  start_date: z.string().regex(dateRegex).optional().nullable(),
  end_date: z.string().regex(dateRegex).optional().nullable(),
  tags: z.array(z.string().max(30)).max(10).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional().nullable(),
  icon: z.string().max(50).optional().nullable(),
  is_active: z.boolean().optional(),
  sort_order: z.number().int().optional(),
})

export const habitLogSchema = z.object({
  habit_id: uuidSchema,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  completed: z.boolean().default(false),
  value: z.number().int().min(0).max(100000).optional(),
  notes: z.string().max(1000).optional(),
  mood: moodSchema.optional(),
  source: completionSourceSchema.default('manual'),
})

export const completeHabitSchema = z.object({
  value: z.number().int().min(0).optional(),
  notes: z.string().max(1000).optional(),
  mood: moodSchema.optional(),
  source: completionSourceSchema.default('manual'),
})

// ============================================
// VALIDATION HELPER FUNCTIONS
// ============================================

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; errors: string[] }

export function validate<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): ValidationResult<T> {
  const result = schema.safeParse(data)

  if (result.success) {
    return { success: true, data: result.data }
  }

  const errors = result.error.errors.map(
    (err) => `${err.path.join('.')}: ${err.message}`
  )

  return { success: false, errors }
}

export function validateOrThrow<T>(schema: z.ZodSchema<T>, data: unknown): T {
  return schema.parse(data)
}

// ============================================
// SANITIZATION HELPERS
// ============================================

export function sanitizeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
}

export function trimAndNormalize(input: string): string {
  return input.trim().replace(/\s+/g, ' ')
}

// ============================================
// TYPE EXPORTS
// ============================================

export type LoginInput = z.infer<typeof loginSchema>
export type SignupInput = z.infer<typeof signupSchema>
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
export type CreateHabitInput = z.infer<typeof createHabitSchema>
export type UpdateHabitInput = z.infer<typeof updateHabitSchema>
export type HabitLogInput = z.infer<typeof habitLogSchema>
export type CompleteHabitInput = z.infer<typeof completeHabitSchema>
export type HabitCategory = z.infer<typeof habitCategorySchema>
export type HabitType = z.infer<typeof habitTypeSchema>
export type HabitFrequency = z.infer<typeof habitFrequencySchema>
export type Mood = z.infer<typeof moodSchema>
export type CompletionSource = z.infer<typeof completionSourceSchema>


// ============================================
// JOURNAL VALIDATORS
// ============================================

export const journalMoodSchema = z.enum(['great', 'good', 'okay', 'bad', 'terrible'])

export const createJournalSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  mood: journalMoodSchema.optional(),
  energy_level: z.number().int().min(1).max(5).optional(),
  reflection: z.string().max(5000, 'Reflection too long').optional(),
  gratitude: z.string().max(2000, 'Gratitude too long').optional(),
  wins: z.string().max(2000, 'Wins too long').optional(),
  challenges: z.string().max(2000, 'Challenges too long').optional(),
  tomorrow_goals: z.string().max(2000, 'Goals too long').optional(),
})

export const updateJournalSchema = z.object({
  mood: journalMoodSchema.optional(),
  energy_level: z.number().int().min(1).max(5).optional().nullable(),
  reflection: z.string().max(5000).optional().nullable(),
  gratitude: z.string().max(2000).optional().nullable(),
  wins: z.string().max(2000).optional().nullable(),
  challenges: z.string().max(2000).optional().nullable(),
  tomorrow_goals: z.string().max(2000).optional().nullable(),
})

export type CreateJournalInput = z.infer<typeof createJournalSchema>
export type UpdateJournalInput = z.infer<typeof updateJournalSchema>
export type JournalMood = z.infer<typeof journalMoodSchema>


// ============================================
// QUERY PARAMETER VALIDATORS (SQL Injection Prevention)
// ============================================

/**
 * SECURITY FIX: Validate query parameters to prevent SQL injection
 * All dynamic query values must be validated against allowed values
 */

// Payment transaction status
export const paymentStatusSchema = z.enum(['captured', 'failed', 'refunded', 'all'])

// Subscription status
export const subscriptionStatusSchema = z.enum(['active', 'cancelled', 'expired', 'past_due', 'all'])

// Reward currency
export const rewardCurrencySchema = z.enum(['xp', 'coins', 'gems'])

// Sort order
export const sortOrderSchema = z.enum(['asc', 'desc'])

// Pagination
export const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
})

// Date range
export const dateRangeSchema = z.object({
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format').optional(),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format').optional(),
}).refine(data => {
  if (data.start_date && data.end_date) {
    return data.end_date >= data.start_date
  }
  return true
}, { message: 'End date must be after start date' })

// Feature flag key (alphanumeric, underscores, hyphens only)
export const featureKeySchema = z.string()
  .min(1)
  .max(100)
  .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid feature key format')

// Plan type
export const planTypeSchema = z.enum(['free', 'pro', 'premium'])

// Notification type
export const notificationTypeSchema = z.enum([
  'achievement', 'streak', 'reminder', 'social', 'system', 'payment', 'all'
])

/**
 * Safe query parameter extractor with validation
 * Returns validated value or default, never raw user input
 */
export function safeQueryParam<T>(
  searchParams: URLSearchParams,
  key: string,
  schema: z.ZodSchema<T>,
  defaultValue: T
): T {
  const value = searchParams.get(key)
  if (value === null) return defaultValue
  
  const result = schema.safeParse(value)
  if (result.success) {
    return result.data
  }
  
  console.warn(`Invalid query param ${key}: ${value}, using default`)
  return defaultValue
}

/**
 * Safe integer query parameter
 */
export function safeIntParam(
  searchParams: URLSearchParams,
  key: string,
  min: number,
  max: number,
  defaultValue: number
): number {
  const value = searchParams.get(key)
  if (value === null) return defaultValue
  
  const parsed = parseInt(value, 10)
  if (isNaN(parsed)) return defaultValue
  
  return Math.max(min, Math.min(max, parsed))
}

/**
 * Safe boolean query parameter
 */
export function safeBoolParam(
  searchParams: URLSearchParams,
  key: string,
  defaultValue: boolean
): boolean {
  const value = searchParams.get(key)
  if (value === null) return defaultValue
  
  return value === 'true' || value === '1'
}

/**
 * Safe date query parameter (YYYY-MM-DD format)
 */
export function safeDateParam(
  searchParams: URLSearchParams,
  key: string,
  defaultValue?: string
): string | undefined {
  const value = searchParams.get(key)
  if (value === null) return defaultValue
  
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/
  if (!dateRegex.test(value)) {
    console.warn(`Invalid date param ${key}: ${value}`)
    return defaultValue
  }
  
  // Validate it's a real date
  const date = new Date(value)
  if (isNaN(date.getTime())) {
    console.warn(`Invalid date param ${key}: ${value}`)
    return defaultValue
  }
  
  return value
}

export type PaymentStatus = z.infer<typeof paymentStatusSchema>
export type SubscriptionStatus = z.infer<typeof subscriptionStatusSchema>
export type RewardCurrency = z.infer<typeof rewardCurrencySchema>
export type PlanType = z.infer<typeof planTypeSchema>
