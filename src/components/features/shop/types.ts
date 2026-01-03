import type { ShopCategory } from '@/types/database'
import { ShoppingCart, Zap, Image, Frame, Palette, Volume2, Calendar } from 'lucide-react'

export type CategoryTab = 'all' | ShopCategory

export const categories: { id: CategoryTab; label: string; icon: typeof ShoppingCart }[] = [
  { id: 'all', label: 'All Items', icon: ShoppingCart },
  { id: 'power_ups', label: 'Power-Ups', icon: Zap },
  { id: 'avatars', label: 'Avatars', icon: Image },
  { id: 'frames', label: 'Frames', icon: Frame },
  { id: 'icons', label: 'Icons', icon: Palette },
  { id: 'sounds', label: 'Sounds', icon: Volume2 },
  { id: 'seasonal', label: 'Seasonal', icon: Calendar },
]

export const rarityStyles = {
  common: { border: 'border-border', bg: 'bg-surface', badge: 'bg-foreground-muted/10 text-foreground-muted' },
  rare: { border: 'border-primary/30', bg: 'bg-primary/5', badge: 'bg-primary/10 text-primary' },
  epic: { border: 'border-accent-purple/30', bg: 'bg-accent-purple/5', badge: 'bg-accent-purple/10 text-accent-purple' },
  legendary: { border: 'border-accent-warning/30', bg: 'bg-accent-warning/5', badge: 'bg-accent-warning/10 text-accent-warning' },
}

export interface ShopItem {
  id: string
  name: string
  description: string
  category: ShopCategory
  price_coins: number
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
  is_owned: boolean
  can_purchase: boolean
  is_limited?: boolean
  config?: {
    count?: number
    duration_hours?: number
    multiplier?: number
  }
}

export interface ShopPageClientProps {
  initialItems: ShopItem[]
  initialRewards: { coins: number; gems: number }
  plan: string
}
