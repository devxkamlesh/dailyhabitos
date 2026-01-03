'use client'

import { useState } from 'react'
import { User, ShieldOff, UserCheck } from 'lucide-react'

interface BlockedUser {
  id: string
  blocked_user_id: string
  created_at: string
  user: {
    display_name: string | null
    avatar_url: string | null
  }
}

interface BlockedUsersProps {
  blockedUsers: BlockedUser[]
  onUnblock: (userId: string) => Promise<boolean>
}

export function BlockedUsers({ blockedUsers, onUnblock }: BlockedUsersProps) {
  const [unblocking, setUnblocking] = useState<string | null>(null)

  const handleUnblock = async (userId: string) => {
    if (!confirm('Are you sure you want to unblock this user?')) return
    setUnblocking(userId)
    await onUnblock(userId)
    setUnblocking(null)
  }

  const getTimeAgo = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diff = Math.floor((now.getTime() - date.getTime()) / (24 * 60 * 60 * 1000))

    if (diff === 0) return 'Today'
    if (diff === 1) return 'Yesterday'
    if (diff < 30) return `${diff} days ago`
    if (diff < 365) return `${Math.floor(diff / 30)} months ago`
    return `${Math.floor(diff / 365)} years ago`
  }

  if (blockedUsers.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-surface py-16 text-center">
        <div className="mx-auto mb-4 w-fit rounded-2xl bg-green-500/10 p-4">
          <UserCheck size={48} className="text-green-500" />
        </div>
        <h3 className="mb-2 text-xl font-semibold">No blocked users</h3>
        <p className="text-foreground-muted">
          You haven't blocked anyone
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-4">
        <p className="text-sm text-yellow-600">
          <strong>Note:</strong> Blocked users cannot see your profile, send you friend requests, or interact with you.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-surface">
        <div className="border-b border-border p-4">
          <h2 className="flex items-center gap-2 font-semibold">
            <ShieldOff size={18} className="text-red-500" />
            Blocked Users ({blockedUsers.length})
          </h2>
        </div>
        <div className="divide-y divide-border">
          {blockedUsers.map((blocked) => {
            const displayName = blocked.user.display_name || 'User'
            const isUnblocking = unblocking === blocked.blocked_user_id

            return (
              <div
                key={blocked.id}
                className="flex items-center justify-between p-4"
              >
                <div className="flex items-center gap-4">
                  {/* Avatar */}
                  <div className="h-12 w-12 overflow-hidden rounded-full bg-red-500/10">
                    {blocked.user.avatar_url ? (
                      <img
                        src={blocked.user.avatar_url}
                        alt={displayName}
                        className="h-full w-full object-cover opacity-50"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <User size={24} className="text-red-500 opacity-50" />
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div>
                    <p className="font-semibold text-foreground-muted">{displayName}</p>
                    <p className="text-sm text-foreground-muted">
                      Blocked {getTimeAgo(blocked.created_at)}
                    </p>
                  </div>
                </div>

                {/* Unblock Button */}
                <button
                  onClick={() => handleUnblock(blocked.blocked_user_id)}
                  disabled={isUnblocking}
                  className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground-muted transition hover:bg-background hover:text-foreground disabled:opacity-50"
                >
                  {isUnblocking ? 'Unblocking...' : 'Unblock'}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
