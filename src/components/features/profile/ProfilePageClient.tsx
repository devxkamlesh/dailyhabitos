'use client'

import { useState } from 'react'
import { api } from '@/lib/api/client'
import { ProfileHeader } from '@/components/features/profile/ProfileHeader'
import { ProfileStats } from '@/components/features/profile/ProfileStats'
import { ActivityHeatmap } from '@/components/features/profile/ActivityHeatmap'
import { ProfileEditModal } from '@/components/features/profile/ProfileEditModal'
import type { ActivityHeatmapResponse } from '@/types/api'


interface ProfilePageClientProps {
  initialProfile: any
  initialStats: any
  initialHeatmap: ActivityHeatmapResponse | null
}

export function ProfilePageClient({ initialProfile, initialStats, initialHeatmap }: ProfilePageClientProps) {
  const [profile, setProfile] = useState(initialProfile)
  const [stats] = useState(initialStats)
  const [heatmap] = useState(initialHeatmap)
  const [showEditModal, setShowEditModal] = useState(false)

  const updateProfile = async (data: any) => {
    const response = await api.profile.update(data)
    if (response.success && response.data) {
      setProfile(response.data)
      return true
    }
    return false
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <ProfileHeader
        profile={profile}
        stats={stats}
        onEdit={() => setShowEditModal(true)}
      />

      <ProfileStats stats={stats} />
      <ActivityHeatmap data={heatmap} />

      {/* Edit Modal */}
      {showEditModal && (
        <ProfileEditModal
          profile={profile}
          onSave={async (data) => {
            const success = await updateProfile(data)
            if (success) setShowEditModal(false)
            return success
          }}
          onClose={() => setShowEditModal(false)}
        />
      )}
    </div>
  )
}
