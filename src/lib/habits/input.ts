/** Checks what the browser sends about habits. */
import { z, type ZodType, type ZodTypeDef } from 'zod'
import { isClock, MAX_REMINDERS } from '@/lib/reminders/times'
import { isDay } from './day'
import type { HabitInput } from './types'

const text = (max: number) => z.string().trim().max(max).nullish().transform((value) => value || null)

export const habitInput: ZodType<HabitInput, ZodTypeDef, unknown> = z
  .object({
    name: z.string().trim().min(1).max(100),
    note: text(500),
    icon: text(50),
    color: z.string().regex(/^#[0-9a-f]{6}$/i).toLowerCase().nullish().transform((value) => value ?? null),
    group: text(40),
    kind: z.enum(['yes_no', 'number']),
    unit: text(30),
    weekdays: z.number().int().min(1).max(127),
    target: z.number().int().min(1).max(1_000_000).default(1),
    startsOn: z.string().refine(isDay).optional(),
    reminders: z.array(z.string().refine(isClock)).max(MAX_REMINDERS).optional().transform((times) => times && [...new Set(times)].sort()),
  })
  // A yes-or-no habit is done after one tick, whatever else was sent.
  .transform((habit) => (habit.kind === 'yes_no' ? { ...habit, unit: null, target: 1 } : habit))

export const newHabits = z.object({ habits: z.array(habitInput).min(1).max(20) })
export const habitChange = z.union([z.object({ paused: z.boolean() }).strict(), habitInput])
export const habitOrder = z.object({ ids: z.array(z.string().uuid()).max(200) })
const YEAR = 366 * 86_400_000
export const tickChanges = z.object({
  accountId: z.string().uuid(),
  ticks: z.array(z.object({
    habitId: z.string().uuid(),
    day: z.string(),
    amount: z.number().int().min(0).max(1_000_000),
    ago: z.number().min(0).optional().transform((ago) => ago && Math.min(ago, YEAR)),
  })).min(1).max(500),
})
export const noteChange = z.object({ day: z.string().refine(isDay), note: z.string().trim().max(1000) })

export const isId = (value: string) => z.string().uuid().safeParse(value).success
