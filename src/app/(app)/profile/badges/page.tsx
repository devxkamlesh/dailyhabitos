'use client'

import { useState, useEffect } from 'react'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { Crown, Gem, Star, Flame, Trophy, Eye, EyeOff, ArrowUp, ArrowDown, Save } from 'lucide-react'
import { Badge, UserBadge } from '@/types/badge'

interface ProfileBadge extends UserBadge {
  badge: Badge
}

const rarityColors = {
  common: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
  rare: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  epic: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  legendary: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
}

// Icon mapping
const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  crown: Crown,
  gem: Gem,
  star: Star,
  flame: Flame,
  trophy: Trophy,
  target: Trophy, // fallback
}

function BadgeIcon({ icon, className }: { icon: string | null; className?: string }) {
  if (!icon) return <Trophy className={className} />
  const IconComponent = iconMap[icon] || Trophy
  return <IconComponent className={className} />
}

export default function ProfileBadgesPage() {
  const [badges, setBadges] = useState<ProfileBadge[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [syncMessage, setSyncMessage] = useState<string | null>(null)

  useEffect(() => {
    syncPlanBadges().then(() => fetchUserBadges())
  }, [])

  async function syncPlanBadges() {
    setSyncing(true)
    try {
      const res = await fetch('/api/badges/sync-plan', { method: 'POST' })
      if (res.ok) {
        const json = await res.json()
        if (json.data?.badgeAwarded) {
          setSyncMessage(`🎉 ${json.data.badgeAwarded.name} badge awarded! +${json.data.badgeAwarded.xp_reward} XP, +${json.data.badgeAwarded.coin_reward} Coins`)
        }
      }
    } catch (error) {
      console.error('Failed to sync plan badges:', error)
    }
    setSyncing(false)
  }

  async function fetchUserBadges() {
    try {
      const res = await fetch('/api/user/badges')
      if (res.ok) {
        const json = await res.json()
        setBadges(json.data || [])
      }
    } catch (error) {
      console.error('Failed to fetch user badges:', error)
    }
    setLoading(false)
  }

  async function toggleFeatured(badgeId: string) {
    const updatedBadges = badges.map(badge => 
      badge.badge_id === badgeId 
        ? { ...badge, is_featured: !badge.is_featured }
        : badge
    )
    setBadges(updatedBadges)
  }

  async function moveUp(badgeId: string) {
    const featuredBadges = badges.filter(b => b.is_featured).sort((a, b) => a.display_order - b.display_order)
    const currentIndex = featuredBadges.findIndex(b => b.badge_id === badgeId)
    
    if (currentIndex > 0) {
      const updatedBadges = [...badges]
      const currentBadge = updatedBadges.find(b => b.badge_id === badgeId)
      const previousBadge = updatedBadges.find(b => b.badge_id === featuredBadges[currentIndex - 1].badge_id)
      
      if (currentBadge && previousBadge) {
        const tempOrder = currentBadge.display_order
        currentBadge.display_order = previousBadge.display_order
        previousBadge.display_order = tempOrder
        setBadges(updatedBadges)
      }
    }
  }

  async function moveDown(badgeId: string) {
    const featuredBadges = badges.filter(b => b.is_featured).sort((a, b) => a.display_order - b.display_order)
    const currentIndex = featuredBadges.findIndex(b => b.badge_id === badgeId)
    
    if (currentIndex < featuredBadges.length - 1) {
      const updatedBadges = [...badges]
      const currentBadge = updatedBadges.find(b => b.badge_id === badgeId)
      const nextBadge = updatedBadges.find(b => b.badge_id === featuredBadges[currentIndex + 1].badge_id)
      
      if (currentBadge && nextBadge) {
        const tempOrder = currentBadge.display_order
        currentBadge.display_order = nextBadge.display_order
        nextBadge.display_order = tempOrder
        setBadges(updatedBadges)
      }
    }
  }

  async function saveChanges() {
    setSaving(true)
    try {
      const updates = badges.map(badge => ({
        badge_id: badge.badge_id,
        is_featured: badge.is_featured,
        display_order: badge.display_order,
      }))

      const res = await fetch('/api/user/badges/update', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ badges: updates }),
      })

      if (res.ok) {
        alert('Profile badges updated successfully!')
      } else {
        alert('Failed to update badges')
      }
    } catch (error) {
      console.error('Failed to save changes:', error)
      alert('Failed to save changes')
    }
    setSaving(false)
  }

  const featuredBadges = badges.filter(b => b.is_featured).sort((a, b) => a.display_order - b.display_order)
  const nonFeaturedBadges = badges.filter(b => !b.is_featured)

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <LoadingSpinner />
      </div>
    )
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Profile Badges</h1>
          <p className="text-foreground-muted">Manage which badges appear on your profile</p>
        </div>
        <button
          onClick={saveChanges}
          disabled={saving}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      {/* Sync Message */}
      {syncMessage && (
        <div className="rounded-xl bg-accent-success/10 p-4 text-sm text-accent-success">
          {syncMessage}
        </div>
      )}

      {/* Featured Badges Preview */}
      {featuredBadges.length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold text-foreground">Profile Preview</h2>
          <div className="flex flex-wrap gap-3">
            {featuredBadges.map((userBadge) => (
              <div
                key={userBadge.badge_id}
                className={`rounded-xl border p-3 ${
                  rarityColors[userBadge.badge.rarity as keyof typeof rarityColors] || rarityColors.common
                }`}
              >
                <div className="flex items-center gap-2">
                  <BadgeIcon icon={userBadge.badge.icon} className="h-5 w-5" />
                  <span className="text-sm font-medium">{userBadge.badge.name}</span>
                </div>
              </div>
            ))}
          </div>
          {featuredBadges.length === 0 && (
            <p className="text-foreground-muted">No badges selected for display</p>
          )}
        </div>
      )}

      {/* Featured Badges Management */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <h2 className="mb-4 text-lg font-semibold text-foreground">Featured Badges ({featuredBadges.length}/5)</h2>
        <p className="mb-4 text-sm text-foreground-muted">
          These badges will appear on your profile. You can feature up to 5 badges.
        </p>
        
        {featuredBadges.length > 0 ? (
          <div className="space-y-3">
            {featuredBadges.map((userBadge, index) => (
              <div
                key={userBadge.badge_id}
                className={`flex items-center gap-4 rounded-xl border p-4 ${
                  rarityColors[userBadge.badge.rarity as keyof typeof rarityColors] || rarityColors.common
                }`}
              >
                <BadgeIcon icon={userBadge.badge.icon} className="h-8 w-8" />
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground">{userBadge.badge.name}</h3>
                  <p className="text-sm text-foreground/70">{userBadge.badge.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => moveUp(userBadge.badge_id)}
                    disabled={index === 0}
                    className="rounded-lg p-2 text-foreground-muted hover:text-foreground disabled:opacity-50"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => moveDown(userBadge.badge_id)}
                    disabled={index === featuredBadges.length - 1}
                    className="rounded-lg p-2 text-foreground-muted hover:text-foreground disabled:opacity-50"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => toggleFeatured(userBadge.badge_id)}
                    className="rounded-lg p-2 text-accent-error hover:bg-accent-error/20"
                  >
                    <EyeOff className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-foreground-muted py-8">
            No badges featured. Select badges from your collection below.
          </p>
        )}
      </div>

      {/* All Badges */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <h2 className="mb-4 text-lg font-semibold text-foreground">Your Badge Collection</h2>
        
        {badges.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {badges.map((userBadge) => (
              <div
                key={userBadge.badge_id}
                className={`group relative rounded-xl border p-4 transition-all ${
                  rarityColors[userBadge.badge.rarity as keyof typeof rarityColors] || rarityColors.common
                } ${userBadge.is_featured ? 'ring-2 ring-primary' : ''}`}
              >
                {/* Featured Indicator */}
                {userBadge.is_featured && (
                  <div className="absolute -top-2 -right-2">
                    <div className="rounded-full bg-primary p-1">
                      <Eye className="h-3 w-3 text-white" />
                    </div>
                  </div>
                )}

                <div className="mb-3 flex items-start gap-3">
                  <BadgeIcon icon={userBadge.badge.icon} className="h-8 w-8" />
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground">{userBadge.badge.name}</h3>
                    <p className="text-xs capitalize text-foreground/70">{userBadge.badge.rarity}</p>
                  </div>
                </div>

                {userBadge.badge.description && (
                  <p className="mb-3 text-sm text-foreground/70 line-clamp-2">
                    {userBadge.badge.description}
                  </p>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-xs text-foreground-muted">
                    Earned {new Date(userBadge.earned_at).toLocaleDateString()}
                  </span>
                  <button
                    onClick={() => toggleFeatured(userBadge.badge_id)}
                    disabled={!userBadge.is_featured && featuredBadges.length >= 5}
                    className={`rounded-lg p-2 transition ${
                      userBadge.is_featured
                        ? 'text-primary hover:text-accent-error'
                        : 'text-foreground-muted hover:text-primary disabled:opacity-50'
                    }`}
                    title={
                      userBadge.is_featured 
                        ? 'Remove from profile' 
                        : featuredBadges.length >= 5 
                          ? 'Maximum 5 badges can be featured'
                          : 'Add to profile'
                    }
                  >
                    {userBadge.is_featured ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <Trophy className="mx-auto mb-3 h-12 w-12 text-foreground-muted" />
            <p className="text-lg font-medium text-foreground">No badges yet</p>
            <p className="text-foreground-muted">Earn badges by completing achievements or purchase them in the shop</p>
          </div>
        )}
      </div>
    </div>
  )
}