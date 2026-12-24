import type { Day } from '@/lib/habits/day'

export const MAX_TEXT = 10_000
export const FIELDS = ['reflection', 'gratitude', 'wins', 'challenges'] as const
export type Field = (typeof FIELDS)[number]

/** 5 is great, 1 is terrible. */
export type Mood = 1 | 2 | 3 | 4 | 5
export type Texts = Record<Field, string>
export interface EntryInput extends Texts { mood: Mood | null }
export interface Entry extends EntryInput {
  day: Day
  /** Changes with every save. Null when nothing was saved for this day. */
  version: string | null
}

export const emptyEntry = (day: Day): Entry => ({ day, mood: null, reflection: '', gratitude: '', wins: '', challenges: '', version: null })
export const isEmpty = (entry: EntryInput) => entry.mood === null && FIELDS.every((field) => !entry[field].trim())

export interface JournalOverview {
  /** Every day with an entry, oldest first. */
  days: { day: Day; mood: Mood | null }[]
  words: number
}
export interface EntryPage { entries: Entry[]; more: boolean }
