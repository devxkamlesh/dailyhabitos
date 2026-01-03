'use client'

import { useState } from 'react'
import { api } from '@/lib/api/client'
import { ProfileHeader } from '@/components/features/profile/ProfileHeader'
import { ProfileStats } from '@/components/features/profile/ProfileStats'
import { ActivityHeatmap } from '@/components/features/profile/ActivityHeatmap'
import { ProfileBadges } from '@/components/features/profile/ProfileBadges'
import { ProfileEditModal } from '@/components/features/profile/ProfileEditModal'
import { ProfilePrivacy } from '@/components/features/profile/ProfilePrivacy'
import { ProfileShare } from '@/components/features/profile/ProfileShare'
import { User, Shield, Share2 } from 'lucide-react'
import type { ActivityHeatmapResponse } from '@/types/api'

type TabType = 'overview' | 'privacy' | 'share'

interface ProfilePageClientProps {
  initialProfile: any
  initialStats: any
  initialHeatmap: ActivityHeatmapResponse | null
}

export function ProfilePageClient({ initialProfile, initialStats, initialHeatmap }: ProfilePageClientProps) {
  const [profile, setProfile] = useState(initialProfile)
  const [stats] = useState(initialStats)
  const [heatmap] = useState(initialHeatmap)
  const [activeTab, setActiveTab] = useState<TabType>('overview')
  const [showEditModal, setShowEditModal] = useState(false)

  const updateProfile = async (data: any) => {
    const response = await api.profile.update(data)
    if (response.success && response.data) {
      setProfile(response.data)
      return true
    }
    return false
  }

  const updatePrivacy = async (privacy_level: string, show_on_leaderboard: boolean) => {
    const response = await api.profile.updatePrivacy(privacy_level, show_on_leaderboard)
    if (response.success) {
      setProfile((prev: any) => ({ ...prev, privacy_level, show_on_leaderboard }))
      return true
    }
    return false
  }

  const generateShareCard = async (type: 'stats' | 'achievement' | 'streak') => {
    const response = await api.profile.generateShare(type)
    return response.success && response.data ? { share_code: response.data.share_code, share_url: response.data.share_url } : null
  }

  const tabs = [
    { id: 'overview' as const, label: 'Overview', icon: User },
    { id: 'privacy' as const, label: 'Privacy', icon: Shield },
    { id: 'share' as const, label: 'Share', icon: Share2 },
  ]

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <ProfileHeader
        profile={profile}
        stats={stats}
        onEdit={() => setShowEditModal(true)}
      />

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto border-b border-border pb-2">
        {tabs.map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition ${
                activeTab === tab.id
                  ? 'bg-primary text-white'
                  : 'text-foreground-muted hover:bg-surface hover:text-foreground'
              }`}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tab Content */}
      <div className="space-y-6">
        {activeTab === 'overview' && (
          <>
            <ProfileStats stats={stats} />
            <ActivityHeatmap data={heatmap} />
            <ProfileBadges userId={profile.id} />
          </>
        )}

        {activeTab === 'privacy' && (
          <ProfilePrivacy profile={profile} onUpdate={updatePrivacy} />
        )}

        {activeTab === 'share' && (
          <ProfileShare profile={profile} stats={stats} onGenerateShare={generateShareCard} />
        )}
      </div>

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
