import {
  Trophy,
  Award,
  Star,
  Flame,
  Target,
  Zap,
  Crown,
  Medal,
  Sparkles,
  Briefcase,
  Gem,
  Brain,
  type LucideIcon,
} from 'lucide-react'

export type FilterTab = 'all' | 'earned' | 'in-progress' | 'locked'
export type CategoryTab = 'all' | 'streak' | 'level' | 'habits' | 'perfect' | 'focus' | 'special'

export const rarityColors = {
  common: 'border-gray-400 bg-gray-500/10',
  rare: 'border-blue-400 bg-blue-500/10',
  epic: 'border-purple-400 bg-purple-500/10',
  legendary: 'border-amber-400 bg-amber-500/10',
}

export const rarityBg = {
  common: 'from-gray-500/20 to-gray-600/10',
  rare: 'from-blue-500/20 to-blue-600/10',
  epic: 'from-purple-500/20 to-purple-600/10',
  legendary: 'from-amber-500/20 to-amber-600/10',
}

export const iconConfig: Record<string, { icon: LucideIcon; color: string }> = {
  flame: { icon: Flame, color: 'text-orange-500' },
  star: { icon: Star, color: 'text-yellow-500' },
  target: { icon: Target, color: 'text-green-500' },
  sparkles: { icon: Sparkles, color: 'text-pink-500' },
  brain: { icon: Brain, color: 'text-cyan-500' },
  briefcase: { icon: Briefcase, color: 'text-purple-500' },
  crown: { icon: Crown, color: 'text-amber-500' },
  trophy: { icon: Trophy, color: 'text-yellow-500' },
  award: { icon: Award, color: 'text-blue-500' },
  zap: { icon: Zap, color: 'text-primary' },
  medal: { icon: Medal, color: 'text-blue-500' },
  gem: { icon: Gem, color: 'text-emerald-500' },
}

export const categoryColors: Record<string, string> = {
  streak: 'bg-orange-500',
  level: 'bg-yellow-500',
  habits: 'bg-green-500',
  perfect: 'bg-pink-500',
  focus: 'bg-cyan-500',
  special: 'bg-purple-500',
}

export interface Badge {
  id: string
  key?: string // achievement_key for API operations
  name: string
  description: string
  icon: string
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
  category: string
  requirement_value: number
  current_progress?: number
  is_earned: boolean
  xp_reward: number
  coin_reward: number
}

export interface FeaturedBadge {
  id: string
  badge_id: string // This is achievement_key for API operations
  display_order?: number
  badge?: {
    id: string
    key?: string
    name: string
    description: string | null
    icon: string
    rarity: string
  }
}

export interface AchievementsPageClientProps {
  initialBadges: Badge[]
  initialFeaturedBadges: FeaturedBadge[]
  initialLevelProgress: { totalXp?: number; total_xp?: number }
  earnedCount: number
  totalCount: number
  initialCoins: number
  initialGems: number
}
