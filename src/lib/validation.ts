/** Checks for the journal. Habits use src/lib/habits/input.ts; accounts check their own input in their routes. */

import { z } from 'zod'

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
