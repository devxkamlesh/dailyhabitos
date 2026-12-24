'use client'

import { motion } from 'framer-motion'
import { Calendar, Edit2, Flame, MapPin, Target, Trophy } from 'lucide-react'
import { UserAvatar } from '@/components/shared/UserAvatar'
import { cityOf } from '@/lib/time-zones'
import type { AuthUser } from '@/types/api'

export interface ProfileNumbers {
  current_streak: number
  longest_streak: number
  perfect_days: number
  total_completions: number
  total_habits: number
  badges_earned: number
}

export function ProfileHeader({ user, stats, onEdit }: { user: AuthUser; stats: ProfileNumbers; onEdit: () => void }) {
  // In the person's own zone, so the server and the browser write the same month.
  const joined = new Date(user.createdAt).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: user.timeZone })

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
              <UserAvatar userId={user.id} avatar={user.avatar} size={120} />
            </div>
          </motion.div>

          {/* Name & Info */}
          <div className="mt-4 flex-1 text-center lg:mt-0 lg:pb-2 lg:text-left">
            <h1 className="text-2xl font-bold md:text-3xl">{user.fullName}</h1>
          </div>

          {/* Edit Button */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onEdit}
            className="mt-4 flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-primary/25 transition hover:bg-primary-hover lg:mt-0"
          >
            <Edit2 size={16} />
            Edit profile
          </motion.button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-sm text-foreground-muted lg:justify-start">
          <span className="flex items-center gap-1.5">
            <MapPin size={14} className="text-primary" aria-hidden="true" />
            {cityOf(user.timeZone)}
          </span>
          <span className="flex items-center gap-1.5">
            <Calendar size={14} className="text-primary" aria-hidden="true" />
            Joined {joined}
          </span>
        </div>

        {/* Stats Grid */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatCard icon={<Flame size={18} />} label="Streak" value={stats.current_streak} color="text-orange-500" bg="bg-orange-500/10" suffix=" days" />
          <StatCard icon={<Trophy size={18} />} label="Best Streak" value={stats.longest_streak} color="text-yellow-500" bg="bg-yellow-500/10" suffix=" days" />
          <StatCard icon={<Target size={18} />} label="Completions" value={stats.total_completions} color="text-green-500" bg="bg-green-500/10" />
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
