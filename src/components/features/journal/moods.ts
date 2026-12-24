import { Cloud, Frown, Meh, Smile, Sun, type LucideIcon } from 'lucide-react'
import type { Mood } from '@/lib/journal/types'

export const MOODS: readonly { value: Mood; label: string; icon: LucideIcon; color: string }[] = [
  { value: 5, label: 'Great', icon: Sun, color: 'text-accent-success' },
  { value: 4, label: 'Good', icon: Smile, color: 'text-primary' },
  { value: 3, label: 'Okay', icon: Meh, color: 'text-accent-warning' },
  { value: 2, label: 'Bad', icon: Cloud, color: 'text-orange-500' },
  { value: 1, label: 'Terrible', icon: Frown, color: 'text-accent-error' },
]
export const moodOf = (mood: Mood | null) => MOODS.find((m) => m.value === mood)
