'use client'

import { createAvatar } from '@dicebear/core'
import {
  adventurer,
  adventurerNeutral,
  avataaars,
  avataaarsNeutral,
  bigEars,
  bigEarsNeutral,
  bigSmile,
  bottts,
  botttsNeutral,
  croodles,
  croodlesNeutral,
  funEmoji,
  icons,
  identicon,
  initials,
  lorelei,
  loreleiNeutral,
  micah,
  miniavs,
  notionists,
  notionistsNeutral,
  openPeeps,
  personas,
  pixelArt,
  pixelArtNeutral,
  rings,
  shapes,
  thumbs,
} from '@dicebear/collection'
import { useMemo } from 'react'

// Avatar style types
export type AvatarStyle =
  | 'adventurer'
  | 'adventurer-neutral'
  | 'avataaars'
  | 'avataaars-neutral'
  | 'big-ears'
  | 'big-ears-neutral'
  | 'big-smile'
  | 'bottts'
  | 'bottts-neutral'
  | 'croodles'
  | 'croodles-neutral'
  | 'fun-emoji'
  | 'icons'
  | 'identicon'
  | 'initials'
  | 'lorelei'
  | 'lorelei-neutral'
  | 'micah'
  | 'miniavs'
  | 'notionists'
  | 'notionists-neutral'
  | 'open-peeps'
  | 'personas'
  | 'pixel-art'
  | 'pixel-art-neutral'
  | 'rings'
  | 'shapes'
  | 'thumbs'

// Style to collection mapping
const styleMap = {
  'adventurer': adventurer,
  'adventurer-neutral': adventurerNeutral,
  'avataaars': avataaars,
  'avataaars-neutral': avataaarsNeutral,
  'big-ears': bigEars,
  'big-ears-neutral': bigEarsNeutral,
  'big-smile': bigSmile,
  'bottts': bottts,
  'bottts-neutral': botttsNeutral,
  'croodles': croodles,
  'croodles-neutral': croodlesNeutral,
  'fun-emoji': funEmoji,
  'icons': icons,
  'identicon': identicon,
  'initials': initials,
  'lorelei': lorelei,
  'lorelei-neutral': loreleiNeutral,
  'micah': micah,
  'miniavs': miniavs,
  'notionists': notionists,
  'notionists-neutral': notionistsNeutral,
  'open-peeps': openPeeps,
  'personas': personas,
  'pixel-art': pixelArt,
  'pixel-art-neutral': pixelArtNeutral,
  'rings': rings,
  'shapes': shapes,
  'thumbs': thumbs,
}

interface DiceBearAvatarProps {
  style: AvatarStyle
  seed: string
  size?: number
  className?: string
}

// Main Avatar Component
export function DiceBearAvatar({ style, seed, size = 100, className = '' }: DiceBearAvatarProps) {
  const svg = useMemo(() => {
    const collection = styleMap[style]
    if (!collection) return ''
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const avatar = createAvatar(collection as any, {
      seed,
      size,
    })
    return avatar.toDataUri()
  }, [style, seed, size])

  return (
    <div className={className} style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img 
        src={svg} 
        alt={`${style} avatar`} 
        width={size} 
        height={size}
        className="rounded-full"
      />
    </div>
  )
}

// Get avatar data URI (for use in other components)
export function getAvatarDataUri(style: AvatarStyle, seed: string, size = 100): string {
  const collection = styleMap[style]
  if (!collection) return ''
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const avatar = createAvatar(collection as any, {
    seed,
    size,
  })
  return avatar.toDataUri()
}

// Avatar Pack definitions for shop
export const AVATAR_PACKS = {
  // Pack 1: Adventurer (Human characters)
  adventurer: {
    name: 'Adventurer Pack',
    description: '10 unique adventurer avatars',
    style: 'adventurer' as AvatarStyle,
    price: 600,
    rarity: 'common',
    seeds: ['hero', 'warrior', 'mage', 'archer', 'knight', 'rogue', 'paladin', 'ranger', 'bard', 'monk'],
  },
  
  // Pack 2: Fun Emoji
  funEmoji: {
    name: 'Fun Emoji Pack',
    description: '15 expressive emoji avatars',
    style: 'fun-emoji' as AvatarStyle,
    price: 450,
    rarity: 'common',
    seeds: ['happy', 'cool', 'love', 'fire', 'star', 'party', 'wink', 'laugh', 'think', 'wow', 'peace', 'strong', 'smart', 'chill', 'excited'],
  },
  
  // Pack 3: Pixel Art
  pixelArt: {
    name: 'Pixel Art Pack',
    description: '10 retro pixel avatars',
    style: 'pixel-art' as AvatarStyle,
    price: 600,
    rarity: 'common',
    seeds: ['player1', 'player2', 'gamer', 'retro', 'arcade', '8bit', 'classic', 'vintage', 'pixel', 'sprite'],
  },
  
  // Pack 4: Bottts (Robots)
  bottts: {
    name: 'Robot Pack',
    description: '10 cool robot avatars',
    style: 'bottts' as AvatarStyle,
    price: 750,
    rarity: 'rare',
    seeds: ['bot1', 'android', 'cyborg', 'mech', 'droid', 'robo', 'ai', 'machine', 'tech', 'future'],
  },
  
  // Pack 5: Lorelei (Fantasy)
  lorelei: {
    name: 'Fantasy Pack',
    description: '10 magical fantasy avatars',
    style: 'lorelei' as AvatarStyle,
    price: 750,
    rarity: 'rare',
    seeds: ['wizard', 'fairy', 'elf', 'dragon', 'unicorn', 'phoenix', 'mermaid', 'spirit', 'mystic', 'enchanted'],
  },
  
  // Pack 6: Big Smile
  bigSmile: {
    name: 'Big Smile Pack',
    description: '10 cheerful smiling avatars',
    style: 'big-smile' as AvatarStyle,
    price: 500,
    rarity: 'common',
    seeds: ['joy', 'happy', 'cheerful', 'bright', 'sunny', 'positive', 'grin', 'beam', 'radiant', 'gleeful'],
  },
  
  // Pack 7: Shapes (Abstract)
  shapes: {
    name: 'Abstract Pack',
    description: '10 geometric abstract avatars',
    style: 'shapes' as AvatarStyle,
    price: 400,
    rarity: 'common',
    seeds: ['circle', 'square', 'triangle', 'hexagon', 'diamond', 'star', 'polygon', 'prism', 'cube', 'sphere'],
  },
  
  // Pack 8: Notionists
  notionists: {
    name: 'Notion Style Pack',
    description: '10 minimal illustration avatars',
    style: 'notionists' as AvatarStyle,
    price: 800,
    rarity: 'rare',
    seeds: ['creative', 'thinker', 'builder', 'dreamer', 'maker', 'planner', 'doer', 'leader', 'artist', 'writer'],
  },
  
  // Pack 9: Micah (Modern)
  micah: {
    name: 'Modern Pack',
    description: '10 modern style avatars',
    style: 'micah' as AvatarStyle,
    price: 700,
    rarity: 'rare',
    seeds: ['alex', 'sam', 'jordan', 'taylor', 'casey', 'morgan', 'riley', 'quinn', 'avery', 'blake'],
  },
  
  // Pack 10: Thumbs
  thumbs: {
    name: 'Thumbs Pack',
    description: '10 thumbs up style avatars',
    style: 'thumbs' as AvatarStyle,
    price: 350,
    rarity: 'common',
    seeds: ['great', 'awesome', 'nice', 'good', 'super', 'cool', 'best', 'top', 'win', 'yes'],
  },
}

// Preview component for shop
interface AvatarPackPreviewProps {
  packId: keyof typeof AVATAR_PACKS
  size?: number
  showAll?: boolean
}

export function AvatarPackPreview({ packId, size = 60, showAll = false }: AvatarPackPreviewProps) {
  const pack = AVATAR_PACKS[packId]
  if (!pack) return null
  
  const displaySeeds = showAll ? pack.seeds : pack.seeds.slice(0, 4)
  
  return (
    <div className="flex flex-wrap gap-2 justify-center">
      {displaySeeds.map((seed) => (
        <DiceBearAvatar
          key={seed}
          style={pack.style}
          seed={seed}
          size={size}
        />
      ))}
      {!showAll && pack.seeds.length > 4 && (
        <div 
          className="flex items-center justify-center rounded-full bg-gray-200 dark:bg-gray-700 text-sm font-medium"
          style={{ width: size, height: size }}
        >
          +{pack.seeds.length - 4}
        </div>
      )}
    </div>
  )
}

// Single avatar preview for inventory/profile
interface SingleAvatarProps {
  packId: keyof typeof AVATAR_PACKS
  avatarIndex: number
  size?: number
  className?: string
}

export function SingleAvatar({ packId, avatarIndex, size = 100, className = '' }: SingleAvatarProps) {
  const pack = AVATAR_PACKS[packId]
  if (!pack || avatarIndex >= pack.seeds.length) return null
  
  return (
    <DiceBearAvatar
      style={pack.style}
      seed={pack.seeds[avatarIndex]}
      size={size}
      className={className}
    />
  )
}

// Export all styles for reference
export const ALL_AVATAR_STYLES: AvatarStyle[] = Object.keys(styleMap) as AvatarStyle[]
