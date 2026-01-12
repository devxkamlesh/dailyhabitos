'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Share2, Copy, Check, Twitter, Link as LinkIcon, Download, Zap, Flame, Trophy, ExternalLink, Globe, Lock } from 'lucide-react'
import type { ProfileResponse } from '@/types/api'

interface ProfileShareProps {
  profile: ProfileResponse & { privacy_level?: string }
  stats: {
    total_xp: number
    level: number
    current_streak: number
    perfect_days: number
    badges_earned: number
  } | null
  onGenerateShare: (type: 'stats' | 'achievement' | 'streak') => Promise<{ share_code: string; share_url: string } | null>
}

type ShareType = 'stats' | 'achievement' | 'streak'

const shareTypes: { id: ShareType; label: string; description: string; icon: typeof Zap }[] = [
  { id: 'stats', label: 'Full Stats', description: 'Share your complete profile stats', icon: Zap },
  { id: 'streak', label: 'Streak', description: 'Show off your current streak', icon: Flame },
  { id: 'achievement', label: 'Achievements', description: 'Share your badge collection', icon: Trophy },
]

export function ProfileShare({ profile, stats, onGenerateShare }: ProfileShareProps) {
  const [selectedType, setSelectedType] = useState<ShareType>('stats')
  const [shareUrl, setShareUrl] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)
  const [copied, setCopied] = useState(false)

  const displayName = profile.display_name || profile.fullName || profile.username || 'User'

  const handleGenerate = async () => {
    setGenerating(true)
    const result = await onGenerateShare(selectedType)
    setGenerating(false)

    if (result) {
      const fullUrl = `${window.location.origin}${result.share_url}`
      setShareUrl(fullUrl)
    }
  }

  const handleCopy = async () => {
    if (!shareUrl) return
    await navigator.clipboard.writeText(shareUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleTwitterShare = () => {
    if (!shareUrl) return
    const text = selectedType === 'streak'
      ? `🔥 I'm on a ${stats?.current_streak || 0} day streak on Daily Habit OS!`
      : selectedType === 'achievement'
      ? `🏆 I've earned ${stats?.badges_earned || 0} badges on Daily Habit OS!`
      : `⚡ Level ${stats?.level || 1} on Daily Habit OS with ${stats?.total_xp || 0} XP!`
    
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`
    window.open(url, '_blank')
  }

  return (
    <div className="space-y-6">
      {/* Public Profile Link */}
      <div className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
          <Globe size={20} className="text-primary" />
          Public Profile
        </h2>
        
        {profile.privacy_level === 'public' && profile.username ? (
          <div className="space-y-3">
            <p className="text-sm text-foreground-muted">
              Your profile is public. Others can view your profile at:
            </p>
            <div className="flex items-center gap-2 rounded-lg border border-border bg-background p-3">
              <LinkIcon size={16} className="text-foreground-muted" />
              <span className="flex-1 text-sm">/u/{profile.username}</span>
              <Link
                href={`/u/${profile.username}`}
                target="_blank"
                className="flex items-center gap-1 rounded-lg bg-primary/10 px-3 py-1 text-sm text-primary transition hover:bg-primary/20"
              >
                <ExternalLink size={14} />
                View
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-lg bg-amber-500/10 p-4">
            <Lock size={20} className="text-amber-500" />
            <div>
              <p className="font-medium text-amber-500">Profile is Private</p>
              <p className="text-sm text-foreground-muted">
                Set your privacy to &quot;Public&quot; in the Privacy tab to enable your public profile.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Share Type Selection */}
      <div className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
          <Share2 size={20} className="text-primary" />
          Share Your Progress
        </h2>
        <p className="mb-4 text-sm text-foreground-muted">
          Generate a shareable card to show off your achievements
        </p>

        <div className="grid gap-3 sm:grid-cols-3">
          {shareTypes.map((type) => {
            const Icon = type.icon
            const isSelected = selectedType === type.id

            return (
              <button
                key={type.id}
                onClick={() => {
                  setSelectedType(type.id)
                  setShareUrl(null)
                }}
                className={`rounded-xl border-2 p-4 text-left transition ${
                  isSelected
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/30'
                }`}
              >
                <Icon size={24} className={isSelected ? 'text-primary' : 'text-foreground-muted'} />
                <p className="mt-2 font-medium">{type.label}</p>
                <p className="text-xs text-foreground-muted">{type.description}</p>
              </button>
            )
          })}
        </div>
      </div>

      {/* Preview Card */}
      <div className="rounded-2xl border border-border bg-surface p-6">
        <h3 className="mb-4 font-semibold">Preview</h3>
        
        <div className="mx-auto max-w-sm overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-purple-500/5 to-pink-500/5">
          <div className="p-6">
            {/* Header */}
            <div className="mb-4 flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center">
                {profile.avatarUrl || profile.avatar_url ? (
                  <img
                    src={profile.avatarUrl || profile.avatar_url || ''}
                    alt={displayName}
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : (
                  <span className="text-xl font-bold text-primary">
                    {displayName.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <div>
                <p className="font-bold">{displayName}</p>
                <p className="text-xs text-foreground-muted">Daily Habit OS</p>
              </div>
            </div>

            {/* Stats based on type */}
            {selectedType === 'stats' && (
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-background/50 p-3 text-center">
                  <p className="text-2xl font-bold text-primary">{stats?.level || 1}</p>
                  <p className="text-xs text-foreground-muted">Level</p>
                </div>
                <div className="rounded-lg bg-background/50 p-3 text-center">
                  <p className="text-2xl font-bold text-yellow-500">{(stats?.total_xp || 0).toLocaleString()}</p>
                  <p className="text-xs text-foreground-muted">XP</p>
                </div>
                <div className="rounded-lg bg-background/50 p-3 text-center">
                  <p className="text-2xl font-bold text-orange-500">{stats?.current_streak || 0}</p>
                  <p className="text-xs text-foreground-muted">Day Streak</p>
                </div>
                <div className="rounded-lg bg-background/50 p-3 text-center">
                  <p className="text-2xl font-bold text-purple-500">{stats?.badges_earned || 0}</p>
                  <p className="text-xs text-foreground-muted">Badges</p>
                </div>
              </div>
            )}

            {selectedType === 'streak' && (
              <div className="text-center">
                <Flame size={48} className="mx-auto mb-2 text-orange-500" />
                <p className="text-4xl font-bold text-orange-500">{stats?.current_streak || 0}</p>
                <p className="text-foreground-muted">Day Streak</p>
                <p className="mt-2 text-sm text-foreground-muted">
                  {stats?.perfect_days || 0} perfect days
                </p>
              </div>
            )}

            {selectedType === 'achievement' && (
              <div className="text-center">
                <Trophy size={48} className="mx-auto mb-2 text-yellow-500" />
                <p className="text-4xl font-bold text-yellow-500">{stats?.badges_earned || 0}</p>
                <p className="text-foreground-muted">Badges Earned</p>
                <p className="mt-2 text-sm text-foreground-muted">
                  Level {stats?.level || 1} achiever
                </p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-primary/10 bg-background/30 px-6 py-3 text-center text-xs text-foreground-muted">
            dailyhabitos.online
          </div>
        </div>
      </div>

      {/* Generate & Share */}
      <div className="rounded-2xl border border-border bg-surface p-6">
        {!shareUrl ? (
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 font-medium text-white transition hover:bg-primary-hover disabled:opacity-50"
          >
            {generating ? 'Generating...' : 'Generate Share Link'}
          </button>
        ) : (
          <div className="space-y-4">
            {/* Share URL */}
            <div className="flex items-center gap-2 rounded-lg border border-border bg-background p-3">
              <LinkIcon size={16} className="text-foreground-muted" />
              <input
                type="text"
                value={shareUrl}
                readOnly
                className="flex-1 bg-transparent text-sm text-foreground outline-none"
              />
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 rounded-lg bg-primary/10 px-3 py-1 text-sm text-primary transition hover:bg-primary/20"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>

            {/* Share Buttons */}
            <div className="flex gap-3">
              <button
                onClick={handleTwitterShare}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#1DA1F2] py-3 font-medium text-white transition hover:opacity-90"
              >
                <Twitter size={18} />
                Share on Twitter
              </button>
              <button
                onClick={() => setShareUrl(null)}
                className="rounded-xl border border-border px-4 py-3 font-medium text-foreground transition hover:bg-background"
              >
                New Link
              </button>
            </div>

            <p className="text-center text-xs text-foreground-muted">
              Link expires in 7 days
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
