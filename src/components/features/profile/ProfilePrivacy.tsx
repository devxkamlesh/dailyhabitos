'use client'

import { useState } from 'react'
import { Shield, Globe, Users, Lock, Eye, EyeOff, Trophy, Check } from 'lucide-react'
import type { ProfileResponse } from '@/types/api'

interface ProfilePrivacyProps {
  profile: ProfileResponse
  onUpdate: (privacy_level: string, show_on_leaderboard: boolean) => Promise<boolean>
}

type PrivacyLevel = 'public' | 'friends' | 'private'

const privacyOptions: { value: PrivacyLevel; label: string; description: string; icon: typeof Globe }[] = [
  {
    value: 'public',
    label: 'Public',
    description: 'Anyone can view your profile and stats',
    icon: Globe,
  },
  {
    value: 'friends',
    label: 'Friends Only',
    description: 'Only friends can view your full profile',
    icon: Users,
  },
  {
    value: 'private',
    label: 'Private',
    description: 'Only you can view your profile',
    icon: Lock,
  },
]

export function ProfilePrivacy({ profile, onUpdate }: ProfilePrivacyProps) {
  const [privacyLevel, setPrivacyLevel] = useState(profile.privacy_level || 'public')
  const [showOnLeaderboard, setShowOnLeaderboard] = useState(profile.show_on_leaderboard ?? true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    const success = await onUpdate(privacyLevel, showOnLeaderboard)
    setSaving(false)

    if (success) {
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    }
  }

  const hasChanges = privacyLevel !== profile.privacy_level || showOnLeaderboard !== profile.show_on_leaderboard

  return (
    <div className="space-y-6">
      {/* Privacy Level */}
      <div className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
          <Shield size={20} className="text-primary" />
          Profile Visibility
        </h2>
        <p className="mb-4 text-sm text-foreground-muted">
          Control who can see your profile, stats, and activity
        </p>

        <div className="space-y-3">
          {privacyOptions.map((option) => {
            const Icon = option.icon
            const isSelected = privacyLevel === option.value

            return (
              <button
                key={option.value}
                onClick={() => setPrivacyLevel(option.value)}
                className={`flex w-full items-center gap-4 rounded-xl border-2 p-4 text-left transition ${
                  isSelected
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/30'
                }`}
              >
                <div className={`rounded-lg p-2 ${isSelected ? 'bg-primary/20' : 'bg-background'}`}>
                  <Icon size={20} className={isSelected ? 'text-primary' : 'text-foreground-muted'} />
                </div>
                <div className="flex-1">
                  <p className="font-medium">{option.label}</p>
                  <p className="text-sm text-foreground-muted">{option.description}</p>
                </div>
                {isSelected && (
                  <div className="rounded-full bg-primary p-1">
                    <Check size={14} className="text-white" />
                  </div>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Leaderboard Visibility */}
      <div className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
          <Trophy size={20} className="text-yellow-500" />
          Leaderboard Settings
        </h2>

        <button
          onClick={() => setShowOnLeaderboard(!showOnLeaderboard)}
          className={`flex w-full items-center gap-4 rounded-xl border-2 p-4 text-left transition ${
            showOnLeaderboard
              ? 'border-green-500/30 bg-green-500/5'
              : 'border-border hover:border-primary/30'
          }`}
        >
          <div className={`rounded-lg p-2 ${showOnLeaderboard ? 'bg-green-500/20' : 'bg-background'}`}>
            {showOnLeaderboard ? (
              <Eye size={20} className="text-green-500" />
            ) : (
              <EyeOff size={20} className="text-foreground-muted" />
            )}
          </div>
          <div className="flex-1">
            <p className="font-medium">
              {showOnLeaderboard ? 'Visible on Leaderboard' : 'Hidden from Leaderboard'}
            </p>
            <p className="text-sm text-foreground-muted">
              {showOnLeaderboard
                ? 'Your rank and stats appear on public leaderboards'
                : 'You won\'t appear on any public leaderboards'}
            </p>
          </div>
          <div
            className={`h-6 w-11 rounded-full transition ${
              showOnLeaderboard ? 'bg-green-500' : 'bg-foreground-muted/30'
            }`}
          >
            <div
              className={`h-5 w-5 translate-y-0.5 rounded-full bg-white shadow transition ${
                showOnLeaderboard ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </div>
        </button>
      </div>

      {/* What's Visible */}
      <div className="rounded-2xl border border-border bg-surface p-6">
        <h3 className="mb-4 font-semibold">What others can see</h3>
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between rounded-lg bg-background p-3">
            <span>Display name & avatar</span>
            <span className="text-green-500">Always visible</span>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-background p-3">
            <span>Bio & social links</span>
            <span className={privacyLevel === 'private' ? 'text-red-500' : 'text-green-500'}>
              {privacyLevel === 'private' ? 'Hidden' : 'Visible'}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-background p-3">
            <span>Stats & activity</span>
            <span className={privacyLevel === 'public' ? 'text-green-500' : privacyLevel === 'friends' ? 'text-yellow-500' : 'text-red-500'}>
              {privacyLevel === 'public' ? 'Public' : privacyLevel === 'friends' ? 'Friends only' : 'Hidden'}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-background p-3">
            <span>Badges & achievements</span>
            <span className={privacyLevel === 'public' ? 'text-green-500' : privacyLevel === 'friends' ? 'text-yellow-500' : 'text-red-500'}>
              {privacyLevel === 'public' ? 'Public' : privacyLevel === 'friends' ? 'Friends only' : 'Hidden'}
            </span>
          </div>
        </div>
      </div>

      {/* Save Button */}
      {hasChanges && (
        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 rounded-xl bg-primary px-6 py-3 font-medium text-white transition hover:bg-primary-hover disabled:opacity-50"
          >
            {saving ? (
              'Saving...'
            ) : saved ? (
              <>
                <Check size={18} />
                Saved!
              </>
            ) : (
              'Save Changes'
            )}
          </button>
        </div>
      )}
    </div>
  )
}
