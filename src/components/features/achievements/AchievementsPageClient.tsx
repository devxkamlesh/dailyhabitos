'use client'

import { useState, useEffect } from 'react'
import { api } from '@/lib/api/client'
import { Trophy, Award, Star, Zap, Crown, Medal, Sparkles, Filter, Coins } from 'lucide-react'
import { BadgeCard } from './BadgeCard'
import {
  iconConfig,
  rarityColors,
  rarityBg,
  categoryColors,
  type FilterTab,
  type CategoryTab,
  type Badge,
  type FeaturedBadge,
  type AchievementsPageClientProps,
} from './achievementsConfig'

export function AchievementsPageClient({
  initialBadges,
  initialFeaturedBadges,
  initialLevelProgress,
  earnedCount: initialEarnedCount,
  totalCount,
  initialCoins,
}: AchievementsPageClientProps) {
  const [badges, setBadges] = useState<Badge[]>(initialBadges)
  const [featuredBadges, setFeaturedBadges] = useState<FeaturedBadge[]>(initialFeaturedBadges)
  const [progress] = useState(initialLevelProgress)
  const [filterTab, setFilterTab] = useState<FilterTab>('all')
  const [categoryTab, setCategoryTab] = useState<CategoryTab>('all')
  const [selectedBadge, setSelectedBadge] = useState<string | null>(null)
  const [syncMessage, setSyncMessage] = useState<string | null>(null)
  const [earnedCount, setEarnedCount] = useState(initialEarnedCount)
  const [coins] = useState(initialCoins)

  useEffect(() => {
    async function syncPlanBadges() {
      try {
        const res = await fetch('/api/badges/sync-plan', { method: 'POST' })
        if (res.ok) {
          const json = await res.json()
          if (json.data?.badgeAwarded) {
            setSyncMessage(`🎉 ${json.data.badgeAwarded.name} badge awarded! +${json.data.badgeAwarded.xp_reward} XP, +${json.data.badgeAwarded.coin_reward} Coins`)
            // Refresh badges
            const badgesRes = await fetch('/api/badges')
            if (badgesRes.ok) {
              const badgesJson = await badgesRes.json()
              if (badgesJson.data) {
                setBadges(badgesJson.data)
                setEarnedCount(badgesJson.data.filter((b: Badge) => b.is_earned).length)
              }
            }
          }
          if (json.data?.badgeRemoved && json.data.badgeRemoved.length > 0) {
            // Badge was removed due to plan expiry/downgrade - refresh page
            window.location.reload()
          }
        }
      } catch (error) {
        console.error('Failed to sync plan badges:', error)
      }
    }
    syncPlanBadges()
  }, [])

  const legendaryCount = badges.filter((b) => b.rarity === 'legendary' && b.is_earned).length
  const epicCount = badges.filter((b) => b.rarity === 'epic' && b.is_earned).length
  const rareCount = badges.filter((b) => b.rarity === 'rare' && b.is_earned).length
  const completionPercent = totalCount > 0 ? Math.round((earnedCount / totalCount) * 100) : 0

  const filteredBadges = badges.filter((badge) => {
    if (filterTab === 'earned' && !badge.is_earned) return false
    if (filterTab === 'locked' && badge.is_earned) return false
    if (filterTab === 'in-progress') {
      const prog = (badge.current_progress || 0) / badge.requirement_value
      if (badge.is_earned || prog === 0) return false
    }
    if (categoryTab !== 'all' && badge.category !== categoryTab) return false
    return true
  })

  const handleToggleFeatured = async (badgeId: string) => {
    // Find the badge to get its key
    const badge = badges.find(b => b.id === badgeId)
    if (!badge || !badge.key) {
      console.error('Badge not found or missing key:', badgeId)
      return
    }
    
    const badgeKey = badge.key
    const currentFeatured = featuredBadges.map((fb) => fb.badge_id)
    let newFeatured: string[]
    
    if (currentFeatured.includes(badgeKey)) {
      // Remove from featured
      newFeatured = currentFeatured.filter((key) => key !== badgeKey)
    } else if (currentFeatured.length < 3) {
      // Add to featured
      newFeatured = [...currentFeatured, badgeKey]
    } else {
      // Already at max
      return
    }
    
    const response = await api.badges.setFeatured(newFeatured)
    if (response.success) {
      const refreshResponse = await api.badges.getFeatured()
      if (refreshResponse.success && refreshResponse.data) {
        setFeaturedBadges(refreshResponse.data)
      }
    }
  }

  return (
    <div className="animate-fade-in space-y-6 pb-8">
      {syncMessage && (
        <div className="rounded-xl bg-accent-success/10 p-4 text-sm text-accent-success">{syncMessage}</div>
      )}

      {/* Hero Section */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-yellow-500 via-amber-500 to-orange-500 p-8 text-white">
        <div className="absolute -right-10 -top-10 opacity-20"><Trophy size={220} /></div>
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-white/80">
            <Award size={20} /><span className="font-medium">Your Achievements</span>
          </div>
          <div className="mt-3 flex items-baseline gap-3">
            <span className="text-7xl font-black">{earnedCount}</span>
            <span className="text-2xl text-white/70">/ {totalCount} badges</span>
          </div>
          <p className="mt-2 text-lg text-white/80">{completionPercent}% collection complete</p>
          <div className="mt-6">
            <div className="h-3 overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-white transition-all duration-500" style={{ width: `${completionPercent}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-yellow-500/30 bg-gradient-to-br from-yellow-500/10 to-transparent p-5">
          <Coins className="mb-3 h-8 w-8 text-yellow-500" />
          <p className="text-3xl font-bold text-foreground">{coins.toLocaleString()}</p>
          <p className="text-sm text-foreground-muted">Coins</p>
        </div>
        <div className="rounded-xl border border-amber-500/30 bg-gradient-to-br from-amber-500/10 to-transparent p-5">
          <Crown className="mb-3 h-8 w-8 text-amber-500" />
          <p className="text-3xl font-bold text-foreground">{legendaryCount}</p>
          <p className="text-sm text-foreground-muted">Legendary Badges</p>
        </div>
        <div className="rounded-xl border border-purple-500/30 bg-gradient-to-br from-purple-500/10 to-transparent p-5">
          <Sparkles className="mb-3 h-8 w-8 text-purple-500" />
          <p className="text-3xl font-bold text-foreground">{epicCount}</p>
          <p className="text-sm text-foreground-muted">Epic Badges</p>
        </div>
        <div className="rounded-xl border border-blue-500/30 bg-gradient-to-br from-blue-500/10 to-transparent p-5">
          <Medal className="mb-3 h-8 w-8 text-blue-500" />
          <p className="text-3xl font-bold text-foreground">{rareCount}</p>
          <p className="text-sm text-foreground-muted">Rare Badges</p>
        </div>
        <div className="rounded-xl border border-primary/30 bg-gradient-to-br from-primary/10 to-transparent p-5">
          <Zap className="mb-3 h-8 w-8 text-primary" />
          <p className="text-3xl font-bold text-foreground">{progress?.totalXp?.toLocaleString() || progress?.total_xp?.toLocaleString() || 0}</p>
          <p className="text-sm text-foreground-muted">Total XP</p>
        </div>
      </div>

      {/* Featured Badges */}
      {featuredBadges.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><Star size={20} className="text-yellow-500" />Featured Badges</h2>
            <span className="text-sm text-foreground-muted">{featuredBadges.length}/3 slots</span>
          </div>
          <div className="flex gap-4">
            {featuredBadges.map((fb) => {
              const iconData = iconConfig[fb.badge?.icon || ''] || { icon: Award, color: 'text-blue-500' }
              const IconComponent = iconData.icon
              const rarity = fb.badge?.rarity || 'common'
              return (
                <div key={fb.id} className={`flex flex-col items-center rounded-xl border-2 bg-gradient-to-br p-5 ${rarityColors[rarity as keyof typeof rarityColors]} ${rarityBg[rarity as keyof typeof rarityBg]}`}>
                  <IconComponent size={36} className={iconData.color} />
                  <p className="mt-3 text-sm font-semibold text-foreground">{fb.badge?.name}</p>
                  <p className="text-xs capitalize text-foreground-muted">{rarity}</p>
                </div>
              )
            })}
            {Array.from({ length: 3 - featuredBadges.length }).map((_, i) => (
              <div key={`empty-${i}`} className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border p-5 text-foreground-muted">
                <Star size={24} className="opacity-30" /><p className="mt-2 text-xs">Empty Slot</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 text-foreground-muted"><Filter size={16} /><span className="text-sm font-medium">Filter:</span></div>
          <div className="flex flex-wrap gap-2">
            {(['all', 'earned', 'in-progress', 'locked'] as const).map((tab) => (
              <button key={tab} onClick={() => setFilterTab(tab)} className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${filterTab === tab ? 'bg-primary text-white' : 'bg-surface text-foreground-muted hover:text-foreground'}`}>
                {tab === 'all' ? 'All' : tab === 'in-progress' ? 'In Progress' : tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
          <div className="h-6 w-px bg-border" />
          <div className="flex flex-wrap gap-2">
            {(['all', 'streak', 'level', 'habits', 'perfect', 'focus', 'special'] as const).map((tab) => (
              <button key={tab} onClick={() => setCategoryTab(tab)} className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${categoryTab === tab ? `${categoryColors[tab] || 'bg-primary'} text-white` : 'bg-surface text-foreground-muted hover:text-foreground'}`}>
                {tab === 'all' ? 'All' : tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Badges Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {filteredBadges.map((badge) => (
          <BadgeCard
            key={badge.id}
            badge={badge}
            isSelected={selectedBadge === badge.id}
            isFeatured={featuredBadges.some((fb) => fb.badge_id === badge.key)}
            featuredCount={featuredBadges.length}
            onSelect={() => setSelectedBadge(selectedBadge === badge.id ? null : badge.id)}
            onToggleFeatured={handleToggleFeatured}
          />
        ))}
      </div>

      {/* Empty State */}
      {filteredBadges.length === 0 && (
        <div className="rounded-xl border border-border bg-card py-16 text-center">
          <div className="mx-auto mb-4 w-fit rounded-xl bg-primary/10 p-4"><Trophy size={48} className="text-primary" /></div>
          <h3 className="mb-2 text-xl font-semibold">No badges found</h3>
          <p className="text-foreground-muted">{filterTab === 'earned' ? 'Complete habits to earn badges!' : 'Try a different filter'}</p>
        </div>
      )}
    </div>
  )
}
