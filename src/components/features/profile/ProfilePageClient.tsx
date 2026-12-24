'use client'

import { useState } from 'react'
import { useAuth } from '@/components/providers/AuthProvider'
import { useHabits } from '@/components/providers/HabitsProvider'
import { api } from '@/lib/api/client'
import type { Avatar } from '@/lib/avatar'
import { fullDays, isDone } from '@/lib/habits/rules'
import { isPaused } from '@/lib/habits/words'
import type { AuthUser } from '@/types/api'
import { ActivityHeatmap } from './ActivityHeatmap'
import { ProfileEditModal } from './ProfileEditModal'
import { ProfileHeader, type ProfileNumbers } from './ProfileHeader'
import { ProfileStats } from './ProfileStats'

interface ProfilePageClientProps {
  /** Shown until the browser has asked for the account itself. */
  user: AuthUser
}

export function ProfilePageClient({ user: initialUser }: ProfilePageClientProps) {
  const { user: liveUser, refresh } = useAuth()
  const user = liveUser ?? initialUser
  const { habits, today, streak, badges } = useHabits()
  const stats: ProfileNumbers = {
    current_streak: streak.current,
    longest_streak: streak.longest,
    perfect_days: fullDays(habits, today),
    total_habits: habits.filter((habit) => !isPaused(habit)).length,
    total_completions: habits.reduce((sum, habit) => sum + [...habit.amounts.keys()].filter((day) => isDone(habit, day)).length, 0),
    badges_earned: badges.size,
  }
  const [editing, setEditing] = useState(false)

  /** Returns what went wrong, or nothing when it was saved. */
  const save = async (changes: { name: string; avatar: Avatar }) => {
    const { success, error } = await api.settings.update(changes)
    if (!success) return error ?? 'That could not be saved. Try again.'
    await refresh()
    setEditing(false)
  }

  return (
    <div className="animate-fade-in space-y-6">
      <ProfileHeader user={user} stats={stats} onEdit={() => setEditing(true)} />
      <ProfileStats stats={stats} />
      <ActivityHeatmap />
      {editing && <ProfileEditModal user={user} onSave={save} onClose={() => setEditing(false)} />}
    </div>
  )
}
