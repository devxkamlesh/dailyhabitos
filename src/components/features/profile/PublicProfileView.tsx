'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { 
  Award, Calendar, Flame, Trophy, Target, 
  CheckCircle2, TrendingUp, ArrowLeft, Share2, Check,
  Crown, Briefcase, Sparkles, UserPlus, Users, Loader2
} from 'lucide-react'
import { DiceBearAvatar, type AvatarStyle } from '@/components/features/shop/assets/DiceBearAvatars'
import { type PlanType } from '@/components/shared/PlanBadge'
import { UserCustomTags } from '@/components/features/profile/UserCustomTags'

interface PublicProfileViewProps {
  profile: {
    username: string
    display_name: string | null
    bio: string | null
    avatar_config: { style: AvatarStyle; seed: string } | null
    created_at: string
    user_id?: string
  }
  stats: {
    level: number
    current_streak: number
    longest_streak: number
    perfect_days: number
    total_habits: number
    total_completions: number
  }
  plan?: PlanType | string
  currentUserId?: string | null
  friendshipStatus?: 'none' | 'pending' | 'accepted' | 'blocked'
  planColors?: {
    badge_icon: string | null
    badge_name: string | null
    color_primary: string | null
    color_bg: string | null
  } | null
}

export function PublicProfileView({ profile, stats, plan = 'free', currentUserId, friendshipStatus = 'none', planColors }: PublicProfileViewProps) {
  const router = useRouter()
  const [copied, setCopied] = useState(false)
  const [friendStatus, setFriendStatus] = useState(friendshipStatus)
  const [isAddingFriend, setIsAddingFriend] = useState(false)
  const displayName = profile.display_name || profile.username || 'User'
  const memberSince = new Date(profile.created_at).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  const avatarStyle = (profile.avatar_config?.style || 'adventurer') as AvatarStyle
  const avatarSeed = profile.avatar_config?.seed || profile.username || 'user'

  // Check if we have custom colors from database
  const hasCustomColors = !!(planColors?.color_primary)
  const customColor = planColors?.color_primary || null
  const customBgColor = planColors?.color_bg || planColors?.color_primary || null
  
  // Debug
  console.log('PublicProfileView colors:', { planColors, hasCustomColors, customColor })
  
  // Legacy fallback for plans without custom colors
  const isPro = plan === 'pro'
  const isPremium = plan === 'premium' || plan === 'max'
  const isOwnProfile = currentUserId === profile.user_id
  const canAddFriend = currentUserId && !isOwnProfile && friendStatus === 'none'

  const getLevelTitle = (level: number) => {
    if (level >= 50) return 'Legend'
    if (level >= 40) return 'Master'
    if (level >= 30) return 'Expert'
    if (level >= 20) return 'Veteran'
    if (level >= 10) return 'Apprentice'
    if (level >= 5) return 'Novice'
    return 'Beginner'
  }

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back()
    } else if (currentUserId) {
      router.push('/dashboard')
    } else {
      router.push('/')
    }
  }

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      console.error('Failed to copy to clipboard:', error)
    }
  }

  const handleAddFriend = async () => {
    if (!profile.user_id || isAddingFriend) return
    setIsAddingFriend(true)
    try {
      const response = await fetch('/api/friends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ userIdOrEmail: profile.user_id }),
      })
      const data = await response.json()
      if (response.ok && data.success) {
        setFriendStatus('pending')
      }
    } catch (error) {
      console.error('Failed to send friend request:', error)
    } finally {
      setIsAddingFriend(false)
    }
  }

  // Fallback theme classes (used when no custom colors)
  const fallbackTheme = {
    banner: isPremium ? 'from-amber-700 via-orange-600 to-amber-700' : isPro ? 'from-blue-700 via-cyan-600 to-blue-700' : 'from-zinc-800 to-zinc-900',
    border: isPremium ? 'border-amber-500/40' : isPro ? 'border-blue-500/40' : 'border-zinc-800',
    accent: isPremium ? 'text-amber-400' : isPro ? 'text-blue-400' : 'text-zinc-400',
    accentBg: isPremium ? 'bg-amber-500/15 border-amber-500/40' : isPro ? 'bg-blue-500/15 border-blue-500/40' : 'bg-zinc-800 border-zinc-700',
    ring: isPremium ? 'ring-2 ring-amber-500/60 shadow-lg shadow-amber-500/30' : isPro ? 'ring-2 ring-blue-500/60 shadow-lg shadow-blue-500/30' : '',
    levelBg: isPremium ? 'bg-gradient-to-br from-amber-500 to-orange-600' : isPro ? 'bg-gradient-to-br from-blue-500 to-cyan-500' : 'bg-zinc-700',
  }

  const PlanIcon = hasCustomColors || isPremium ? Crown : isPro ? Briefcase : null
  const planName = hasCustomColors ? (planColors?.badge_name || plan) : (isPremium ? 'Premium' : isPro ? 'Pro' : null)
  const badgeIcon = planColors?.badge_icon

  // Border style - inline for custom, class for fallback
  const borderStyle = hasCustomColors ? { borderColor: `${customColor}66` } : {}
  const borderClass = hasCustomColors ? 'border' : fallbackTheme.border

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <header 
        className={`border-b bg-black/90 backdrop-blur-sm sticky top-0 z-50 ${!hasCustomColors ? fallbackTheme.border : ''}`}
        style={hasCustomColors ? { borderColor: `${customColor}66` } : {}}
      >
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <button 
            onClick={handleBack}
            className={`hover:opacity-80 text-sm flex items-center gap-2 transition ${!hasCustomColors ? fallbackTheme.accent : ''}`}
            style={hasCustomColors ? { color: customColor! } : {}}
          >
            <ArrowLeft size={16} /> Back
          </button>
          <div className="flex items-center gap-3">
            {(PlanIcon || badgeIcon) && planName && (
              <span 
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium ${!hasCustomColors ? `${fallbackTheme.accentBg} ${fallbackTheme.accent}` : ''}`}
                style={hasCustomColors ? { backgroundColor: `${customColor}26`, borderColor: `${customColor}66`, color: customColor! } : {}}
              >
                {badgeIcon ? <span>{badgeIcon}</span> : PlanIcon && <PlanIcon size={12} />} {planName}
              </span>
            )}
            {canAddFriend && (
              <button 
                onClick={handleAddFriend}
                disabled={isAddingFriend}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary text-white text-xs font-medium hover:bg-primary/90 transition disabled:opacity-50"
              >
                {isAddingFriend ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
                Add Friend
              </button>
            )}
            {friendStatus === 'pending' && (
              <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-yellow-500/20 text-yellow-400 text-xs font-medium border border-yellow-500/30">
                <Users size={14} /> Request Sent
              </span>
            )}
            {friendStatus === 'accepted' && (
              <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-green-500/20 text-green-400 text-xs font-medium border border-green-500/30">
                <Check size={14} /> Friends
              </span>
            )}
            <button 
              onClick={handleShare} 
              className={`hover:opacity-80 text-sm flex items-center gap-1.5 transition ${!hasCustomColors ? fallbackTheme.accent : ''}`}
              style={hasCustomColors ? { color: customColor! } : {}}
            >
              {copied ? <Check size={14} className="text-green-500" /> : <Share2 size={14} />}
              {copied ? 'Copied' : 'Share'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        {/* Profile Card */}
        <div 
          className={`bg-black border rounded-2xl overflow-hidden ${!hasCustomColors ? fallbackTheme.border : ''}`}
          style={borderStyle}
        >
          {/* Banner */}
          <div 
            className={`h-20 relative ${!hasCustomColors ? `bg-gradient-to-r ${fallbackTheme.banner}` : ''}`}
            style={hasCustomColors ? { background: `linear-gradient(to right, ${customColor}, ${customBgColor})` } : {}}
          >
            {(isPremium || hasCustomColors) && (
              <>
                <Crown className="absolute right-4 top-1/2 -translate-y-1/2 text-white/20" size={48} />
                <Sparkles className="absolute left-4 top-3 text-white/30" size={16} />
              </>
            )}
            {isPro && !hasCustomColors && <Briefcase className="absolute right-4 top-1/2 -translate-y-1/2 text-white/20" size={40} />}
          </div>

          {/* Avatar & Info */}
          <div className="px-6 pb-6">
            <div className="relative -mt-12 mb-4">
              <div 
                className={`h-24 w-24 rounded-full overflow-hidden border-4 border-black ${!hasCustomColors ? fallbackTheme.ring : 'ring-2 shadow-lg'}`}
                style={hasCustomColors ? { boxShadow: `0 10px 15px -3px ${customColor}4D`, '--tw-ring-color': `${customColor}99` } as React.CSSProperties : {}}
              >
                <DiceBearAvatar style={avatarStyle} seed={avatarSeed} size={96} className="h-full w-full" />
              </div>
              <div 
                className={`absolute bottom-0 right-0 h-8 w-8 rounded-full flex items-center justify-center text-white text-sm font-bold border-2 border-black ${!hasCustomColors ? fallbackTheme.levelBg : ''}`}
                style={hasCustomColors ? { backgroundColor: customColor! } : {}}
              >
                {stats.level}
              </div>
            </div>

            {/* Name */}
            <h1 className="text-2xl font-bold text-white">{displayName}</h1>
            <p 
              className={`opacity-70 ${!hasCustomColors ? fallbackTheme.accent : ''}`}
              style={hasCustomColors ? { color: customColor! } : {}}
            >
              @{profile.username}
            </p>

            {/* Badges */}
            <div className="mt-3 flex flex-wrap gap-2">
              {(PlanIcon || badgeIcon) && planName && (
                <span 
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-medium ${!hasCustomColors ? `${fallbackTheme.accentBg} ${fallbackTheme.accent}` : ''}`}
                  style={hasCustomColors ? { backgroundColor: `${customColor}26`, borderColor: `${customColor}66`, color: customColor! } : {}}
                >
                  {badgeIcon ? <span>{badgeIcon}</span> : PlanIcon && <PlanIcon size={12} />} {planName} Member
                </span>
              )}
              <span 
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-medium ${!hasCustomColors ? `${fallbackTheme.accentBg} ${fallbackTheme.accent}` : ''}`}
                style={hasCustomColors ? { backgroundColor: `${customColor}26`, borderColor: `${customColor}66`, color: customColor! } : {}}
              >
                <Award size={12} /> {getLevelTitle(stats.level)}
              </span>
              {stats.current_streak > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/15 border border-orange-500/40 text-orange-400 text-xs font-medium">
                  <Flame size={12} /> {stats.current_streak} Day Streak
                </span>
              )}
            </div>

            {/* Custom Tags */}
            {profile.user_id && (
              <UserCustomTags userId={profile.user_id} className="mt-3" />
            )}

            {profile.bio && (
              <p className="mt-4 text-zinc-400 text-sm leading-relaxed">{profile.bio}</p>
            )}
          </div>

          {/* Stats Grid */}
          <div 
            className={`grid grid-cols-3 border-t ${!hasCustomColors ? fallbackTheme.border : ''}`}
            style={borderStyle}
          >
            <StatCard icon={<Flame size={18} />} value={stats.current_streak} label="Streak" color="text-orange-400" borderColor={hasCustomColors ? `${customColor}66` : undefined} borderClass={!hasCustomColors ? fallbackTheme.border : undefined} />
            <StatCard icon={<Trophy size={18} />} value={stats.longest_streak} label="Best" color="text-yellow-400" borderColor={hasCustomColors ? `${customColor}66` : undefined} borderClass={!hasCustomColors ? fallbackTheme.border : undefined} />
            <StatCard icon={<Target size={18} />} value={stats.total_habits} label="Habits" color="text-blue-400" isLast />
          </div>
          <div 
            className={`grid grid-cols-3 border-t ${!hasCustomColors ? fallbackTheme.border : ''}`}
            style={borderStyle}
          >
            <StatCard icon={<CheckCircle2 size={18} />} value={stats.total_completions} label="Done" color="text-green-400" borderColor={hasCustomColors ? `${customColor}66` : undefined} borderClass={!hasCustomColors ? fallbackTheme.border : undefined} />
            <StatCard icon={<Award size={18} />} value={stats.perfect_days} label="Perfect" color="text-purple-400" borderColor={hasCustomColors ? `${customColor}66` : undefined} borderClass={!hasCustomColors ? fallbackTheme.border : undefined} />
            <StatCard icon={<TrendingUp size={18} />} value={stats.level} label="Level" color={hasCustomColors ? undefined : fallbackTheme.accent} customColor={hasCustomColors ? customColor! : undefined} isLast />
          </div>

          {/* Footer */}
          <div 
            className={`px-6 py-4 border-t ${!hasCustomColors ? fallbackTheme.border : ''}`}
            style={borderStyle}
          >
            <div 
              className={`flex items-center justify-center gap-2 text-xs opacity-60 ${!hasCustomColors ? fallbackTheme.accent : ''}`}
              style={hasCustomColors ? { color: customColor! } : {}}
            >
              <Calendar size={12} />
              Member since {memberSince}
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-zinc-700">
          Powered by <span style={hasCustomColors ? { color: `${customColor}99` } : {}} className={!hasCustomColors ? (isPremium ? 'text-amber-500/60' : isPro ? 'text-blue-500/60' : 'text-zinc-600') : ''}>Habitos{planName ? ` ${planName}` : ''}</span>
        </p>
      </main>
    </div>
  )
}

function StatCard({ icon, value, label, color, customColor, borderColor, borderClass, isLast }: {
  icon: React.ReactNode
  value: number
  label: string
  color?: string
  customColor?: string
  borderColor?: string
  borderClass?: string
  isLast?: boolean
}) {
  return (
    <div 
      className={`p-4 text-center bg-black ${!isLast ? `border-r ${borderClass || ''}` : ''}`}
      style={!isLast && borderColor ? { borderColor } : {}}
    >
      <div className={`mb-1 flex justify-center ${color || ''}`} style={customColor ? { color: customColor } : {}}>
        {icon}
      </div>
      <p className="text-xl font-bold text-white">{value.toLocaleString()}</p>
      <p className="text-xs text-zinc-500">{label}</p>
    </div>
  )
}
