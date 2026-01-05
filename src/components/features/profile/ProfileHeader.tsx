'use client'

import { motion } from 'framer-motion'
import { Edit2, MapPin, Calendar, Award, Coins, Zap, Flame, ExternalLink, Trophy, Target, Star } from 'lucide-react'
import { DiceBearAvatar, type AvatarStyle } from '@/components/features/shop/assets/DiceBearAvatars'
import { PlanBadgeAnimated, type PlanType } from '@/components/shared/PlanBadge'
import { UserCustomTags } from '@/components/features/profile/UserCustomTags'
import type { ProfileResponse } from '@/types/api'

interface ProfileHeaderProps {
  profile: ProfileResponse & {
    avatar_config?: {
      style: AvatarStyle
      seed: string
    }
    plan?: PlanType
  }
  stats: {
    total_xp: number
    coins: number
    level: number
    current_xp?: number
    next_level_xp?: number
    level_progress?: number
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

  // Level title and color based on level
  const getLevelInfo = (level: number) => {
    if (level >= 50) return { title: 'Legend', color: 'from-amber-400 to-orange-500', bg: 'bg-amber-500/20', text: 'text-amber-400' }
    if (level >= 40) return { title: 'Master', color: 'from-purple-400 to-pink-500', bg: 'bg-purple-500/20', text: 'text-purple-400' }
    if (level >= 30) return { title: 'Expert', color: 'from-blue-400 to-cyan-500', bg: 'bg-blue-500/20', text: 'text-blue-400' }
    if (level >= 20) return { title: 'Veteran', color: 'from-green-400 to-emerald-500', bg: 'bg-green-500/20', text: 'text-green-400' }
    if (level >= 10) return { title: 'Apprentice', color: 'from-teal-400 to-cyan-500', bg: 'bg-teal-500/20', text: 'text-teal-400' }
    if (level >= 5) return { title: 'Novice', color: 'from-slate-400 to-gray-500', bg: 'bg-slate-500/20', text: 'text-slate-400' }
    return { title: 'Beginner', color: 'from-gray-400 to-slate-500', bg: 'bg-gray-500/20', text: 'text-gray-400' }
  }

  const levelInfo = getLevelInfo(stats?.level || 1)

  // XP progress to next level - use server-calculated values
  const currentLevel = stats?.level || 1
  const currentXP = stats?.current_xp || 0
  const nextLevelXP = stats?.next_level_xp || Math.floor(500 * currentLevel * (1 + currentLevel * 0.1))
  const xpProgress = stats?.level_progress || Math.min((currentXP / nextLevelXP) * 100, 100)

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative overflow-hidden rounded-3xl border border-border bg-card"
    >
      {/* Gradient Header Banner */}
      <div className={`h-32 bg-gradient-to-r ${levelInfo.color} relative overflow-hidden`}>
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
            <div className={`absolute -inset-1.5 rounded-full bg-gradient-to-r ${levelInfo.color} opacity-75 blur-sm`} />
            <div className="relative h-32 w-32 overflow-hidden rounded-full border-4 border-card bg-surface shadow-2xl">
              <DiceBearAvatar
                style={avatarStyle}
                seed={avatarSeed}
                size={128}
                className="h-full w-full"
              />
            </div>
            
            {/* Level Badge */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring' }}
              className={`absolute -bottom-1 -right-1 flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br ${levelInfo.color} text-sm font-bold text-white shadow-lg ring-4 ring-card`}
            >
              {stats?.level || 1}
            </motion.div>
          </motion.div>

          {/* Name & Info */}
          <div className="mt-4 flex-1 text-center lg:mt-0 lg:pb-2 lg:text-left">
            <div className="flex flex-col items-center gap-2 lg:flex-row lg:gap-3">
              <h1 className="text-2xl font-bold md:text-3xl">{displayName}</h1>
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full ${levelInfo.bg} px-3 py-1 text-xs font-semibold ${levelInfo.text}`}>
                  <Award size={12} />
                  {levelInfo.title}
                </span>
                {/* Plan Badge */}
                {profile.plan && profile.plan !== 'free' && (
                  <PlanBadgeAnimated plan={profile.plan} />
                )}
              </div>
            </div>
            {profile.username && (
              <p className="mt-1 text-foreground-muted">@{profile.username}</p>
            )}
            {/* Custom Tags */}
            <UserCustomTags userId={profile.id} className="mt-2 justify-center lg:justify-start" />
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

        {/* XP Progress Bar */}
        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="text-foreground-muted">Level {currentLevel} Progress</span>
            <span className="font-medium text-foreground">
              {currentXP.toLocaleString()} / {nextLevelXP.toLocaleString()} XP
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-surface">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${xpProgress}%` }}
              transition={{ duration: 1, ease: 'easeOut' }}
              className={`h-full rounded-full bg-gradient-to-r ${levelInfo.color}`}
            />
          </div>
        </div>

        {/* Stats Grid */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard icon={<Zap size={18} />} label="Total XP" value={stats?.total_xp || 0} color="text-primary" bg="bg-primary/10" />
          <StatCard icon={<Coins size={18} />} label="Coins" value={stats?.coins || 0} color="text-amber-500" bg="bg-amber-500/10" />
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
