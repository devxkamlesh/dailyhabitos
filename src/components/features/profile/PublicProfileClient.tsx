'use client'

import { motion } from 'framer-motion'
import { Award, Calendar, Flame, Trophy, Target, Sparkles, CheckCircle2, TrendingUp } from 'lucide-react'
import { DiceBearAvatar, type AvatarStyle } from '@/components/features/shop/assets/DiceBearAvatars'

interface PublicProfileProps {
  profile: {
    username: string
    display_name: string | null
    bio: string | null
    avatar_config: { style: AvatarStyle; seed: string } | null
    created_at: string
  }
  stats: {
    level: number
    current_streak: number
    longest_streak: number
    perfect_days: number
    total_habits: number
    total_completions: number
  }
}

export function PublicProfileClient({ profile, stats }: PublicProfileProps) {
  const displayName = profile.display_name || profile.username || 'User'
  const memberSince = new Date(profile.created_at).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  const avatarStyle = (profile.avatar_config?.style || 'adventurer') as AvatarStyle
  const avatarSeed = profile.avatar_config?.seed || profile.username || 'user'

  // Level title and color
  const getLevelInfo = (level: number) => {
    if (level >= 50) return { title: 'Legend', color: 'from-amber-400 to-orange-500', ring: 'ring-amber-500/50' }
    if (level >= 40) return { title: 'Master', color: 'from-purple-400 to-pink-500', ring: 'ring-purple-500/50' }
    if (level >= 30) return { title: 'Expert', color: 'from-blue-400 to-cyan-500', ring: 'ring-blue-500/50' }
    if (level >= 20) return { title: 'Veteran', color: 'from-green-400 to-emerald-500', ring: 'ring-green-500/50' }
    if (level >= 10) return { title: 'Apprentice', color: 'from-teal-400 to-cyan-500', ring: 'ring-teal-500/50' }
    if (level >= 5) return { title: 'Novice', color: 'from-slate-400 to-gray-500', ring: 'ring-slate-500/50' }
    return { title: 'Beginner', color: 'from-gray-400 to-slate-500', ring: 'ring-gray-500/50' }
  }

  const levelInfo = getLevelInfo(stats.level)

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md"
      >
        {/* Main Card */}
        <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-b from-card to-background">
          {/* Gradient Background */}
          <div className={`absolute inset-0 bg-gradient-to-br ${levelInfo.color} opacity-5`} />
          
          {/* Top Banner */}
          <div className={`h-28 bg-gradient-to-r ${levelInfo.color} relative overflow-hidden`}>
            <div className="absolute inset-0 bg-black/10" />
            {/* Decorative circles */}
            <div className="absolute -top-10 -right-10 h-32 w-32 rounded-full bg-white/10" />
            <div className="absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-white/5" />
          </div>

          {/* Content */}
          <div className="relative px-6 pb-8">
            {/* Avatar */}
            <div className="flex justify-center">
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.1 }}
                className="relative -mt-14"
              >
                <div className={`absolute -inset-2 rounded-full bg-gradient-to-r ${levelInfo.color} opacity-60 blur-md`} />
                <div className={`relative h-28 w-28 overflow-hidden rounded-full border-4 border-background ring-4 ${levelInfo.ring}`}>
                  <DiceBearAvatar style={avatarStyle} seed={avatarSeed} size={112} className="h-full w-full" />
                </div>
                {/* Level Badge */}
                <div className={`absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br ${levelInfo.color} text-sm font-bold text-white shadow-lg ring-3 ring-background`}>
                  {stats.level}
                </div>
              </motion.div>
            </div>

            {/* Name & Username */}
            <motion.div
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="mt-5 text-center"
            >
              <h1 className="text-2xl font-bold tracking-tight">{displayName}</h1>
              <p className="mt-1 text-foreground-muted">@{profile.username}</p>
            </motion.div>

            {/* Level Title */}
            <motion.div
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.25 }}
              className="mt-3 flex justify-center"
            >
              <span className={`inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r ${levelInfo.color} px-4 py-1.5 text-xs font-semibold text-white shadow-lg`}>
                <Award size={14} />
                {levelInfo.title}
              </span>
            </motion.div>

            {/* Bio */}
            {profile.bio && (
              <motion.p
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="mt-4 text-center text-sm text-foreground-muted leading-relaxed"
              >
                {profile.bio}
              </motion.p>
            )}

            {/* Member Since */}
            <motion.div
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.35 }}
              className="mt-4 flex items-center justify-center gap-1.5 text-xs text-foreground-muted"
            >
              <Calendar size={12} />
              Member since {memberSince}
            </motion.div>

            {/* Stats */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="mt-6 grid grid-cols-3 gap-2"
            >
              <StatBox 
                icon={<Flame className="text-orange-500" size={20} />}
                value={stats.current_streak}
                label="Streak"
                suffix="d"
              />
              <StatBox 
                icon={<Trophy className="text-yellow-500" size={20} />}
                value={stats.longest_streak}
                label="Best"
                suffix="d"
              />
              <StatBox 
                icon={<Sparkles className="text-emerald-500" size={20} />}
                value={stats.perfect_days}
                label="Perfect"
              />
            </motion.div>

            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.45 }}
              className="mt-2 grid grid-cols-3 gap-2"
            >
              <StatBox 
                icon={<Target className="text-blue-500" size={20} />}
                value={stats.total_habits}
                label="Habits"
              />
              <StatBox 
                icon={<CheckCircle2 className="text-green-500" size={20} />}
                value={stats.total_completions}
                label="Done"
              />
              <StatBox 
                icon={<TrendingUp className="text-purple-500" size={20} />}
                value={stats.level}
                label="Level"
              />
            </motion.div>

            {/* Footer */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-6 pt-4 border-t border-border/50"
            >
              <p className="text-center text-[10px] text-foreground-muted/60 uppercase tracking-wider">
                Daily Habit OS
              </p>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

function StatBox({ icon, value, label, suffix = '' }: {
  icon: React.ReactNode
  value: number
  label: string
  suffix?: string
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl bg-surface/50 border border-border/50 p-3">
      {icon}
      <p className="mt-1 text-xl font-bold tabular-nums">
        {value.toLocaleString()}{suffix}
      </p>
      <p className="text-[10px] text-foreground-muted uppercase tracking-wide">{label}</p>
    </div>
  )
}
