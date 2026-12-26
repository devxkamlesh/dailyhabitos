import { avatarAddress, type Avatar } from '@/lib/avatar'

interface UserAvatarProps {
  /** Draws a face of their own for someone who has not chosen one. */
  userId?: string
  avatar?: Avatar | null
  /** In pixels. */
  size?: number
  className?: string
}

/** Always beside the name or a label, so it says nothing to a screen reader. */
export function UserAvatar({ userId = 'user', avatar, size = 40, className = '' }: UserAvatarProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={avatarAddress(avatar ?? { style: 'adventurer', seed: userId })}
      alt=""
      width={size}
      height={size}
      className={`inline-block rounded-full bg-surface ${className}`}
      style={{ width: size, height: size }}
    />
  )
}
