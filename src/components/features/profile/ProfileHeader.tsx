'use client'

import { motion } from 'framer-motion'
import { Edit2, MapPin, Calendar, Flame, ExternalLink, Trophy, Target, Star } from 'lucide-react'
import { DiceBearAvatar, type AvatarStyle } from '@/components/shared/DiceBearAvatars'
import type { ProfileResponse } from '@/types/api'

interface ProfileHeaderProps {
  profile: ProfileResponse & {
    avatar_config?: {
      style: AvatarStyle
      seed: string
    }
  }
  stats: {
    current_streak: number
    longest_streak?: number
    perfect_days?: number
    total_completions?: number
  } | null
  onEdit: () => void
}

export function ProfileHeader({ profile, stats, onEdit }: ProfileHeaderProps) {
  const displayName = profile.display_name || profile.fullName || profile.username || 'User'
  const memberSince = new Date(profile.createdAt || profile.created_at).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  // Calculate tenure
  const created = new Date(profile.createdAt || profile.created_at)
  const now = new Date()
  const months = Math.floor((now.getTime() - created.getTime()) / (30 * 24 * 60 * 60 * 1000))
  const tenureText = months < 1 ? 'New member' : months < 12 ? `${months} months` : `${Math.floor(months / 12)} year${Math.floor(months / 12) > 1 ? 's' : ''}`

  // Avatar config - ALWAYS use DiceBear, never Google profile pic
  const avatarStyle = (profile.avatar_config?.style || 'adventurer') as AvatarStyle
  const avatarSeed = profile.avatar_config?.seed || profile.id || profile.email || 'user'

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative overflow-hidden rounded-3xl border border-border bg-card"
    >
      {/* Gradient Header Banner */}
      <div className={`h-32 bg-gradient-to-r from-primary to-accent-purple relative overflow-hidden`}>
        <div className="absolute inset-0 bg-black/20" />
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" />
        {/* Floating particles */}
        <div className="absolute top-4 left-8 h-2 w-2 rounded-full bg-white/30 animate-pulse" />
        <div className="absolute top-12 left-24 h-1.5 w-1.5 rounded-full bg-white/20 animate-pulse delay-100" />
        <div className="absolute top-6 right-16 h-2.5 w-2.5 rounded-full bg-white/25 animate-pulse delay-200" />
        <div className="absolute bottom-8 right-32 h-1.5 w-1.5 rounded-full bg-white/30 animate-pulse delay-300" />
      </div>

      <div className="relative px-6 pb-6 md:px-8 md:pb-8">
        {/* Avatar - Positioned to overlap banner */}
        <div className="flex flex-col items-center lg:flex-row lg:items-end lg:gap-6">
          <motion.div
            whileHover={{ scale: 1.02 }}
            className="relative -mt-16 lg:-mt-12"
          >
            {/* Avatar Ring */}
            <div className={`absolute -inset-1.5 rounded-full bg-gradient-to-r from-primary to-accent-purple opacity-75 blur-sm`} />
            <div className="relative h-32 w-32 overflow-hidden rounded-full border-4 border-card bg-surface shadow-2xl">
              <DiceBearAvatar
                style={avatarStyle}
                seed={avatarSeed}
                size={128}
                className="h-full w-full"
              />
            </div>
            
          </motion.div>

          {/* Name & Info */}
          <div className="mt-4 flex-1 text-center lg:mt-0 lg:pb-2 lg:text-left">
            <div className="flex flex-col items-center gap-2 lg:flex-row lg:gap-3">
              <h1 className="text-2xl font-bold md:text-3xl">{displayName}</h1>
            </div>
            {profile.username && (
              <p className="mt-1 text-foreground-muted">@{profile.username}</p>
            )}
          </div>

          {/* Edit Button */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onEdit}
            className="mt-4 flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-primary/25 transition hover:bg-primary-hover lg:mt-0"
          >
            <Edit2 size={16} />
            Edit Profile
          </motion.button>
        </div>

        {/* Bio */}
        {profile.bio && (
          <p className="mt-4 max-w-2xl text-center text-foreground-muted lg:text-left">{profile.bio}</p>
        )}

        {/* Meta Info */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-sm text-foreground-muted lg:justify-start">
          {profile.timezone && (
            <span className="flex items-center gap-1.5">
              <MapPin size={14} className="text-primary" />
              {profile.timezone.replace('_', ' ')}
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <Calendar size={14} className="text-primary" />
            Joined {memberSince}
          </span>
          <span className="flex items-center gap-1.5 text-xs">
            <Star size={12} className="text-amber-500" />
            {tenureText}
          </span>
        </div>

        {/* Social Links */}
        {profile.social_links && Object.values(profile.social_links).some(Boolean) && (
          <div className="mt-4 flex flex-wrap justify-center gap-2 lg:justify-start">
            {profile.social_links.twitter && (
              <a href={`https://twitter.com/${profile.social_links.twitter}`} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1.5 rounded-lg bg-[#1DA1F2]/10 px-3 py-1.5 text-xs font-medium text-[#1DA1F2] transition hover:bg-[#1DA1F2]/20">
                @{profile.social_links.twitter} <ExternalLink size={10} />
              </a>
            )}
            {profile.social_links.github && (
              <a href={`https://github.com/${profile.social_links.github}`} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1.5 rounded-lg bg-foreground/10 px-3 py-1.5 text-xs font-medium transition hover:bg-foreground/20">
                {profile.social_links.github} <ExternalLink size={10} />
              </a>
            )}
            {profile.social_links.instagram && (
              <a href={`https://instagram.com/${profile.social_links.instagram}`} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1.5 rounded-lg bg-[#DD2A7B]/10 px-3 py-1.5 text-xs font-medium text-[#DD2A7B] transition hover:bg-[#DD2A7B]/20">
                @{profile.social_links.instagram} <ExternalLink size={10} />
              </a>
            )}
          </div>
        )}

        {/* Stats Grid */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatCard icon={<Flame size={18} />} label="Streak" value={stats?.current_streak || 0} color="text-orange-500" bg="bg-orange-500/10" suffix=" days" />
          <StatCard icon={<Trophy size={18} />} label="Best Streak" value={stats?.longest_streak || 0} color="text-yellow-500" bg="bg-yellow-500/10" suffix=" days" />
          <StatCard icon={<Target size={18} />} label="Completions" value={stats?.total_completions || 0} color="text-green-500" bg="bg-green-500/10" />
        </div>
      </div>
    </motion.div>
  )
}

function StatCard({ icon, label, value, color, bg, suffix = '' }: { 
  icon: React.ReactNode
  label: string
  value: number
  color: string
  bg: string
  suffix?: string
}) {
  return (
    <motion.div
      whileHover={{ scale: 1.02, y: -2 }}
      className={`flex flex-col items-center rounded-2xl ${bg} p-4 transition-shadow hover:shadow-lg`}
    >
      <span className={color}>{icon}</span>
      <p className="mt-2 text-lg font-bold">{value.toLocaleString()}{suffix}</p>
      <p className="text-xs text-foreground-muted">{label}</p>
    </motion.div>
  )
}
