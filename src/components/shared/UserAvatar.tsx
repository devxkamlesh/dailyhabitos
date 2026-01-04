'use client'

import { DiceBearAvatar, type AvatarStyle } from '@/components/features/shop/assets/DiceBearAvatars'

interface AvatarConfig {
  style?: AvatarStyle
  seed?: string
}

interface UserAvatarProps {
  /** User ID - used as fallback seed */
  userId?: string
  /** Username - used as fallback seed */
  username?: string | null
  /** Display name - used for fallback initial */
  displayName?: string | null
  /** Email - used as fallback seed */
  email?: string | null
  /** Avatar config from user_profile.avatar_config */
  avatarConfig?: AvatarConfig | null
  /** Legacy avatar_url - ignored, we always use DiceBear */
  avatarUrl?: string | null
  /** Size in pixels */
  size?: number
  /** Additional CSS classes */
  className?: string
  /** Show online indicator */
  showOnline?: boolean
  /** Is user online */
  isOnline?: boolean
}

/**
 * Unified User Avatar Component
 * Always uses DiceBear for consistent avatars across the app.
 * The profile page (/profile) is the master - avatar_config is stored in user_profile table.
 */
export function UserAvatar({
  userId,
  username,
  displayName,
  email,
  avatarConfig,
  size = 40,
  className = '',
  showOnline = false,
  isOnline = false,
}: UserAvatarProps) {
  // Determine avatar style and seed
  const style: AvatarStyle = (avatarConfig?.style as AvatarStyle) || 'adventurer'
  const seed = avatarConfig?.seed || username || userId || email || displayName || 'user'

  return (
    <div className={`relative inline-block ${className}`}>
      <div 
        className="overflow-hidden rounded-full bg-surface"
        style={{ width: size, height: size }}
      >
        <DiceBearAvatar
          style={style}
          seed={seed}
          size={size}
          className="h-full w-full"
        />
      </div>
      {showOnline && (
        <div 
          className={`absolute bottom-0 right-0 rounded-full border-2 border-card ${
            isOnline ? 'bg-green-500' : 'bg-gray-400'
          }`}
          style={{ 
            width: Math.max(8, size * 0.25), 
            height: Math.max(8, size * 0.25) 
          }}
        />
      )}
    </div>
  )
}

/**
 * Get DiceBear avatar URL directly (for places that need a URL string)
 */
export function getDiceBearUrl(
  style: AvatarStyle = 'adventurer',
  seed: string = 'user',
  size: number = 128
): string {
  return `https://api.dicebear.com/7.x/${style}/svg?seed=${encodeURIComponent(seed)}&size=${size}`
}
