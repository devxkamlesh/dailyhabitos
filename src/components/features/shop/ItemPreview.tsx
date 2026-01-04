'use client'

import { motion } from 'framer-motion'
import {
  DiceBearAvatar,
  AvatarPackPreview as DiceBearPackPreview,
  AVATAR_PACKS,
  type AvatarStyle,
} from './assets/DiceBearAvatars'
import {
  StreakFreezeIcon,
  XpBoostIcon,
  CoinBoostIcon,
  PerfectDayShieldIcon,
  StreakRecoveryIcon,
} from './assets/PowerUps'
import { Frame, Sparkles, Music, Gift } from 'lucide-react'

interface ItemPreviewProps {
  item: {
    name: string
    category: string
    type?: string
    rarity?: string
    config?: any
  }
  size?: number
  animate?: boolean
}

const avatarPackMap: Record<string, keyof typeof AVATAR_PACKS> = {
  adventurer: 'adventurer',
  'fun emoji': 'funEmoji',
  emoji: 'funEmoji',
  'pixel art': 'pixelArt',
  pixel: 'pixelArt',
  robot: 'bottts',
  bottts: 'bottts',
  fantasy: 'lorelei',
  lorelei: 'lorelei',
  'big smile': 'bigSmile',
  smile: 'bigSmile',
  abstract: 'shapes',
  shapes: 'shapes',
  notion: 'notionists',
  notionists: 'notionists',
  modern: 'micah',
  micah: 'micah',
  thumbs: 'thumbs',
  animal: 'adventurer',
  nature: 'adventurer',
  space: 'bottts',
}

const frameColors: Record<string, string> = {
  bronze: '#CD7F32',
  silver: '#C0C0C0',
  gold: '#FFD700',
  diamond: '#B9F2FF',
  fire: '#FF4500',
  stars: '#FFD700',
  neon: '#00FF00',
  rainbow: '#FF69B4',
}

export function ItemPreview({ item, size = 100, animate = true }: ItemPreviewProps) {
  const name = item.name.toLowerCase()
  const category = item.category

  // Power-ups
  if (category === 'power_ups') {
    if (name.includes('streak freeze')) return <StreakFreezeIcon size={size} />
    if (name.includes('xp boost')) return <XpBoostIcon size={size} />
    if (name.includes('coin boost')) return <CoinBoostIcon size={size} />
    if (name.includes('perfect day')) return <PerfectDayShieldIcon size={size} />
    if (name.includes('streak recovery')) return <StreakRecoveryIcon size={size} />
  }

  // Avatars
  if (category === 'avatars') {
    let packId: keyof typeof AVATAR_PACKS = 'adventurer'
    for (const [key, value] of Object.entries(avatarPackMap)) {
      if (name.includes(key)) { packId = value; break }
    }
    return (
      <div className="flex items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/10 to-purple-500/10 p-2" style={{ width: size, height: size }}>
        <DiceBearPackPreview packId={packId} size={size * 0.22} />
      </div>
    )
  }

  // Frames - simple icon preview
  if (category === 'frames') {
    let color = '#FFD700'
    for (const [key, value] of Object.entries(frameColors)) {
      if (name.includes(key)) { color = value; break }
    }
    return (
      <div className="flex items-center justify-center rounded-xl" style={{ width: size, height: size, backgroundColor: `${color}20` }}>
        <Frame size={size * 0.5} style={{ color }} />
      </div>
    )
  }

  // Icons
  if (category === 'icons') {
    return (
      <div className="flex items-center justify-center rounded-xl bg-purple-500/10" style={{ width: size, height: size }}>
        <Sparkles size={size * 0.5} className="text-purple-500" />
      </div>
    )
  }

  // Sounds
  if (category === 'sounds') {
    return (
      <motion.div className="flex items-center justify-center gap-1 rounded-xl bg-pink-500/20" style={{ width: size, height: size }}>
        {animate ? (
          [...Array(5)].map((_, i) => (
            <motion.div key={i} className="w-2 rounded-full bg-pink-500"
              animate={{ height: [10, 30 + Math.random() * 20, 10] }}
              transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
            />
          ))
        ) : (
          <Music size={size * 0.5} className="text-pink-500" />
        )}
      </motion.div>
    )
  }

  // Seasonal
  if (category === 'seasonal') {
    let style: AvatarStyle = 'adventurer'
    let seeds = ['winter1', 'winter2', 'winter3', 'winter4']
    if (name.includes('winter')) { style = 'lorelei'; seeds = ['snowflake', 'frost', 'ice', 'cold'] }
    else if (name.includes('spring')) { style = 'fun-emoji'; seeds = ['flower', 'bloom', 'spring', 'fresh'] }
    else if (name.includes('summer')) { style = 'big-smile'; seeds = ['sun', 'beach', 'summer', 'hot'] }
    else if (name.includes('autumn')) { style = 'adventurer'; seeds = ['leaf', 'fall', 'autumn', 'harvest'] }
    else if (name.includes('halloween')) { style = 'bottts'; seeds = ['ghost', 'pumpkin', 'spooky', 'witch'] }
    else if (name.includes('diwali')) { style = 'shapes'; seeds = ['light', 'diya', 'festival', 'bright'] }

    return (
      <div className="flex items-center justify-center rounded-xl bg-gradient-to-br from-orange-500/10 to-red-500/10 p-2" style={{ width: size, height: size }}>
        <div className="flex flex-wrap justify-center gap-1">
          {seeds.slice(0, 4).map((seed) => (
            <DiceBearAvatar key={seed} style={style} seed={seed} size={size * 0.22} />
          ))}
        </div>
      </div>
    )
  }

  // Default
  return (
    <motion.div className="flex items-center justify-center rounded-xl bg-primary/10" style={{ width: size, height: size }}
      animate={animate ? { scale: [1, 1.05, 1] } : {}}
      transition={{ duration: 2, repeat: Infinity }}
    >
      <Gift size={size * 0.5} className="text-primary" />
    </motion.div>
  )
}
