'use client'

import { useState } from 'react'
import { User, X, Clock, Send } from 'lucide-react'

interface SentRequest {
  id: string
  to_user_id: string
  status: string
  created_at: string
  to_user: {
    id: string
    display_name: string | null
    avatar_url: string | null
  }
}

interface SentRequestsProps {
  requests: SentRequest[]
  onCancel: (requestId: string) => Promise<boolean>
}

export function SentRequests({ requests, onCancel }: SentRequestsProps) {
  const [processing, setProcessing] = useState<string | null>(null)

  const handleCancel = async (requestId: string) => {
    if (!confirm('Are you sure you want to cancel this friend request?')) return
    setProcessing(requestId)
    await onCancel(requestId)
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
        <div className="mx-auto mb-4 w-fit rounded-2xl bg-blue-500/10 p-4">
          <Send size={48} className="text-blue-500" />
        </div>
        <h3 className="mb-2 text-xl font-semibold">No sent requests</h3>
        <p className="text-foreground-muted">You haven't sent any friend requests yet</p>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-border bg-surface">
      <div className="border-b border-border p-4">
        <h2 className="font-semibold">Sent Requests ({requests.length})</h2>
        <p className="text-sm text-foreground-muted">Waiting for response</p>
      </div>
      <div className="divide-y divide-border">
        {requests.map((request) => {
          const displayName = request.to_user.display_name || 'User'
          const isProcessing = processing === request.id

          return (
            <div
              key={request.id}
              className="flex items-center justify-between p-4"
            >
              <div className="flex items-center gap-4">
                {/* Avatar */}
                <div className="h-12 w-12 overflow-hidden rounded-full bg-primary/10">
                  {request.to_user.avatar_url ? (
                    <img
                      src={request.to_user.avatar_url}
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
                    Sent {getTimeAgo(request.created_at)}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-yellow-500/10 px-3 py-1 text-xs font-medium text-yellow-500">
                  Pending
                </span>
                <button
                  onClick={() => handleCancel(request.id)}
                  disabled={isProcessing}
                  className="flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground-muted transition hover:bg-background hover:text-red-500 disabled:opacity-50"
                >
                  <X size={14} />
                  Cancel
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
