'use client'

import { DiceBearAvatar, type AvatarStyle } from '@/components/shared/DiceBearAvatars'
import type { Avatar } from '@/lib/avatar'

interface UserAvatarProps {
  /** Draws a face of their own for someone who has not chosen one. */
  userId?: string
  avatar?: Avatar | null
  /** In pixels. */
  size?: number
  className?: string
}

export function UserAvatar({ userId = 'user', avatar, size = 40, className = '' }: UserAvatarProps) {
  return (
    <div className={`inline-block overflow-hidden rounded-full bg-surface ${className}`} style={{ width: size, height: size }}>
      <DiceBearAvatar
        style={(avatar?.style as AvatarStyle) ?? 'adventurer'}
        seed={avatar?.seed ?? userId}
        size={size}
        className="h-full w-full"
      />
    </div>
  )
}
