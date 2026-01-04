'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  User,
  UserMinus,
  ShieldOff,
  MoreVertical,
  Calendar,
  ExternalLink,
} from 'lucide-react'

interface Friend {
  id: string
  friend_id: string
  created_at: string
  friend_streak?: number
  friend: {
    id: string
    username?: string | null
    display_name: string | null
    avatar_url: string | null
  }
}

interface FriendsListProps {
  friends: Friend[]
  onRemove: (friendId: string) => Promise<boolean>
  onBlock: (userId: string) => Promise<boolean>
}

export function FriendsList({ friends, onRemove, onBlock }: FriendsListProps) {
  const [menuOpen, setMenuOpen] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)

  const handleRemove = async (friendId: string) => {
    if (!confirm('Are you sure you want to remove this friend?')) return
    setRemoving(friendId)
    await onRemove(friendId)
    setRemoving(null)
    setMenuOpen(null)
  }

  const handleBlock = async (userId: string) => {
    if (!confirm('Are you sure you want to block this user? This will also remove them from your friends.')) return
    await onBlock(userId)
    setMenuOpen(null)
  }

  const getFriendStreak = (createdAt: string) => {
    const created = new Date(createdAt)
    const now = new Date()
    return Math.floor((now.getTime() - created.getTime()) / (24 * 60 * 60 * 1000))
  }

  if (friends.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-surface py-16 text-center">
        <div className="mx-auto mb-4 w-fit rounded-2xl bg-primary/10 p-4">
          <User size={48} className="text-primary" />
        </div>
        <h3 className="mb-2 text-xl font-semibold">No friends yet</h3>
        <p className="mb-4 text-foreground-muted">
          Search for friends to connect and stay motivated together
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-border bg-surface">
      <div className="divide-y divide-border">
        {friends.map((friend) => {
          const displayName = friend.friend.display_name || 'User'
          const friendDays = getFriendStreak(friend.created_at)

          return (
            <div
              key={friend.id}
              className="flex items-center justify-between p-4 transition hover:bg-background/50"
            >
              <div className="flex items-center gap-4">
                {/* Avatar */}
                <div className="h-12 w-12 overflow-hidden rounded-full bg-primary/10">
                  {friend.friend.avatar_url ? (
                    <img
                      src={friend.friend.avatar_url}
                      alt={displayName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <User size={24} className="text-primary" />
                    </div>
                  )}
                </div>

                {/* Info */}
                <div>
                  <p className="font-semibold">{displayName}</p>
                  <div className="flex items-center gap-3 text-sm text-foreground-muted">
                    <span className="flex items-center gap-1">
                      <Calendar size={12} />
                      Friends for {friendDays} days
                    </span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                <Link
                  href={`/u/${encodeURIComponent(friend.friend.username || friend.friend_id)}`}
                  className="rounded-lg p-2 text-foreground-muted transition hover:bg-background hover:text-primary"
                  title="View Profile"
                >
                  <ExternalLink size={18} />
                </Link>

                <div className="relative">
                  <button
                    onClick={() => setMenuOpen(menuOpen === friend.id ? null : friend.id)}
                    className="rounded-lg p-2 text-foreground-muted transition hover:bg-background hover:text-foreground"
                  >
                    <MoreVertical size={18} />
                  </button>

                  {menuOpen === friend.id && (
                    <>
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setMenuOpen(null)}
                      />
                      <div className="absolute right-0 top-full z-20 mt-1 w-48 rounded-xl border border-border bg-surface py-1 shadow-lg">
                        <button
                          onClick={() => handleRemove(friend.friend_id)}
                          disabled={removing === friend.friend_id}
                          className="flex w-full items-center gap-2 px-4 py-2 text-sm text-foreground-muted hover:bg-background hover:text-foreground"
                        >
                          <UserMinus size={16} />
                          {removing === friend.friend_id ? 'Removing...' : 'Remove Friend'}
                        </button>
                        <button
                          onClick={() => handleBlock(friend.friend_id)}
                          className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-500 hover:bg-red-500/10"
                        >
                          <ShieldOff size={16} />
                          Block User
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
