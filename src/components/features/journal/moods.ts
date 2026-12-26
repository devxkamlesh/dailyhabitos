import { Cloud, Frown, Meh, Smile, Sun, type LucideIcon } from 'lucide-react'
import type { Mood } from '@/lib/journal/types'

interface MoodLook { value: Mood; label: string; icon: LucideIcon; color: string; tint: string; border: string }

export const MOODS: readonly MoodLook[] = [
  { value: 5, label: 'Great', icon: Sun, color: 'text-accent-success', tint: 'bg-accent-success/15', border: 'border-accent-success' },
  { value: 4, label: 'Good', icon: Smile, color: 'text-primary', tint: 'bg-primary/15', border: 'border-primary' },
  { value: 3, label: 'Okay', icon: Meh, color: 'text-accent-warning', tint: 'bg-accent-warning/15', border: 'border-accent-warning' },
  { value: 2, label: 'Bad', icon: Cloud, color: 'text-orange-500', tint: 'bg-orange-500/15', border: 'border-orange-500' },
  { value: 1, label: 'Terrible', icon: Frown, color: 'text-accent-error', tint: 'bg-accent-error/15', border: 'border-accent-error' },
]
export const moodOf = (mood: Mood | null) => MOODS.find((m) => m.value === mood)
