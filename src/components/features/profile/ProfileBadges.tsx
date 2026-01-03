'use client'

import { useState, useEffect } from 'react'
import { Award, Star, ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { api } from '@/lib/api/client'

interface ProfileBadgesProps {
  userId: string
}

const rarityColors = {
  common: 'border-gray-400 bg-gray-500/10 text-gray-400',
  rare: 'border-blue-400 bg-blue-500/10 text-blue-400',
  epic: 'border-purple-400 bg-purple-500/10 text-purple-400',
  legendary: 'border-yellow-400 bg-yellow-500/10 text-yellow-400',
}

export function ProfileBadges({ userId }: ProfileBadgesProps) {
  const [featuredBadges, setFeaturedBadges] = useState<Array<{
    id: string
    badge_id: string
    badge: { name: string; icon: string; rarity: string }
  }>>([])
  const [recentBadges, setRecentBadges] = useState<Array<{
    id: string
    name: string
    icon: string
    rarity: string
    earned_at: string
  }>>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchBadges() {
      setLoading(true)
      
      // Get featured badges
      const featuredRes = await api.badges.getFeatured()
      if (featuredRes.success && featuredRes.data) {
        setFeaturedBadges(featuredRes.data as typeof featuredBadges)
      }

      // Get recent badges
      const allBadgesRes = await api.badges.getAll({ earned: true })
      if (allBadgesRes.success && allBadgesRes.data) {
        const earned = allBadgesRes.data
          .filter(b => b.is_earned)
          .sort((a, b) => new Date(b.earned_at || '').getTime() - new Date(a.earned_at || '').getTime())
          .slice(0, 6)
        setRecentBadges(earned.map(b => ({
          id: b.id,
          name: b.name,
          icon: b.icon,
          rarity: b.rarity,
          earned_at: b.earned_at || '',
        })))
      }

      setLoading(false)
    }

    fetchBadges()
  }, [userId])

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-6">
        <div className="animate-pulse">
          <div className="mb-4 h-6 w-32 rounded bg-background" />
          <div className="flex gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-20 w-20 rounded-xl bg-background" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-border bg-surface p-6">
      {/* Featured Badges */}
      <div className="mb-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Star size={20} className="text-yellow-500" />
            Featured Badges
          </h2>
          <Link
            href="/achievements"
            className="flex items-center gap-1 text-sm text-primary hover:underline"
          >
            Manage
            <ChevronRight size={14} />
          </Link>
        </div>

        {featuredBadges.length > 0 ? (
          <div className="flex gap-4">
            {featuredBadges.map((fb) => {
              const rarity = fb.badge.rarity as keyof typeof rarityColors
              return (
                <div
                  key={fb.id}
                  className={`flex flex-col items-center rounded-xl border-2 p-4 ${rarityColors[rarity] || rarityColors.common}`}
                >
                  <div className="mb-2 text-3xl">{fb.badge.icon}</div>
                  <p className="text-center text-sm font-medium">{fb.badge.name}</p>
                  <p className="text-xs capitalize opacity-70">{fb.badge.rarity}</p>
                </div>
              )
            })}
            {/* Empty slots */}
            {Array.from({ length: 3 - featuredBadges.length }).map((_, i) => (
              <Link
                key={`empty-${i}`}
                href="/achievements"
                className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border p-4 text-foreground-muted transition hover:border-primary/50"
              >
                <Award size={32} className="mb-2 opacity-30" />
                <p className="text-xs">Add Badge</p>
              </Link>
            ))}
          </div>
        ) : (
          <div className="flex gap-4">
            {[1, 2, 3].map(i => (
              <Link
                key={i}
                href="/achievements"
                className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border p-4 text-foreground-muted transition hover:border-primary/50"
              >
                <Award size={32} className="mb-2 opacity-30" />
                <p className="text-xs">Add Badge</p>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Recent Badges */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-semibold">
            <Award size={18} className="text-primary" />
            Recent Badges
          </h3>
          <Link
            href="/achievements"
            className="flex items-center gap-1 text-sm text-foreground-muted hover:text-primary"
          >
            View All
            <ChevronRight size={14} />
          </Link>
        </div>

        {recentBadges.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {recentBadges.map((badge) => {
              const rarity = badge.rarity as keyof typeof rarityColors
              return (
                <div
                  key={badge.id}
                  className={`rounded-lg border p-3 text-center ${rarityColors[rarity] || rarityColors.common}`}
                >
                  <div className="mb-1 text-2xl">{badge.icon}</div>
                  <p className="truncate text-xs font-medium">{badge.name}</p>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border p-8 text-center">
            <Award size={32} className="mx-auto mb-2 text-foreground-muted opacity-30" />
            <p className="text-sm text-foreground-muted">No badges earned yet</p>
            <Link href="/achievements" className="mt-2 inline-block text-sm text-primary hover:underline">
              View available badges
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
