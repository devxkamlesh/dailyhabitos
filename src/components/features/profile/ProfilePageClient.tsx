'use client'

import { useState } from 'react'
import { useAuth } from '@/components/providers/AuthProvider'
import { api } from '@/lib/api/client'
import type { Avatar } from '@/lib/avatar'
import type { ActivityHeatmapResponse, AuthUser } from '@/types/api'
import { ActivityHeatmap } from './ActivityHeatmap'
import { ProfileEditModal } from './ProfileEditModal'
import { ProfileHeader, type ProfileNumbers } from './ProfileHeader'
import { ProfileStats } from './ProfileStats'

interface ProfilePageClientProps {
  /** Shown until the browser has asked for the account itself. */
  user: AuthUser
  stats: ProfileNumbers
  heatmap: ActivityHeatmapResponse
}

export function ProfilePageClient({ user: initialUser, stats, heatmap }: ProfilePageClientProps) {
  const { user: liveUser, refresh } = useAuth()
  const user = liveUser ?? initialUser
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
      <ActivityHeatmap data={heatmap} />
      {editing && <ProfileEditModal user={user} onSave={save} onClose={() => setEditing(false)} />}
    </div>
  )
}
