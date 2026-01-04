'use client'

import { useState } from 'react'
import { User, Check, X, Clock } from 'lucide-react'

interface FriendRequest {
  id: string
  from_user_id: string
  status: string
  created_at: string
  from_user: {
    id: string
    display_name: string | null
    avatar_url: string | null
  }
}

interface FriendRequestsProps {
  requests: FriendRequest[]
  onAccept: (requestId: string) => Promise<boolean>
  onDecline: (requestId: string) => Promise<boolean>
}

export function FriendRequests({ requests, onAccept, onDecline }: FriendRequestsProps) {
  const [processing, setProcessing] = useState<string | null>(null)

  const handleAccept = async (requestId: string) => {
    setProcessing(requestId)
    await onAccept(requestId)
    setProcessing(null)
  }

  const handleDecline = async (requestId: string) => {
    setProcessing(requestId)
    await onDecline(requestId)
    setProcessing(null)
  }

  const getTimeAgo = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000)

    if (diff < 60) return 'Just now'
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
    return `${Math.floor(diff / 86400)}d ago`
  }

  if (requests.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-surface py-16 text-center">
        <div className="mx-auto mb-4 w-fit rounded-2xl bg-green-500/10 p-4">
          <Check size={48} className="text-green-500" />
        </div>
        <h3 className="mb-2 text-xl font-semibold">All caught up!</h3>
        <p className="text-foreground-muted">No pending friend requests</p>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-border bg-surface">
      <div className="border-b border-border p-4">
        <h2 className="font-semibold">Pending Requests ({requests.length})</h2>
      </div>
      <div className="divide-y divide-border">
        {requests.map((request) => {
          const displayName = request.from_user.display_name || 'User'
          const isProcessing = processing === request.id

          return (
            <div
              key={request.id}
              className="flex items-center justify-between p-4"
            >
              <div className="flex items-center gap-4">
                {/* Avatar */}
                <div className="h-12 w-12 overflow-hidden rounded-full bg-primary/10">
                  {request.from_user.avatar_url ? (
                    <img
                      src={request.from_user.avatar_url}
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
                  <p className="flex items-center gap-1 text-sm text-foreground-muted">
                    <Clock size={12} />
                    {getTimeAgo(request.created_at)}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleAccept(request.id)}
                  disabled={isProcessing}
                  className="flex items-center gap-1 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-primary-hover disabled:opacity-50"
                >
                  <Check size={16} />
                  Accept
                </button>
                <button
                  onClick={() => handleDecline(request.id)}
                  disabled={isProcessing}
                  className="flex items-center gap-1 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground-muted transition hover:bg-background hover:text-foreground disabled:opacity-50"
                >
                  <X size={16} />
                  Decline
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
