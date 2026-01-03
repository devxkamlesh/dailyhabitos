export interface Badge {
  id: string
  name: string
  description: string | null
  icon: string | null
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
  xp_reward: number
  coin_reward: number
  category: string | null
  created_at: string
}

export interface UserBadge {
  id: string
  user_id: string
  badge_id: string
  earned_at: string
  is_featured: boolean
  display_order: number
}
