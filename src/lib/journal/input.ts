import { z } from 'zod'
import { isDay } from '@/lib/habits/day'
import { MAX_TEXT, type Mood } from './types'

const text = z.string().max(MAX_TEXT).transform((value) => value.trim())
const mood = z.number().int().min(1).max(5).transform((value) => value as Mood)

export const entryChange = z.object({
  /** Who wrote it. Another person may have logged in on this browser since. */
  accountId: z.string(),
  day: z.string().refine(isDay),
  mood: mood.nullable(),
  reflection: text, gratitude: text, wins: text, challenges: text,
  /** The version this was written on top of. */
  version: z.string().max(40).nullable(),
})

export const entrySearch = z.object({
  q: z.string().trim().max(200).default(''),
  mood: z.coerce.number().pipe(mood).optional(),
  before: z.string().refine(isDay).optional(),
})
