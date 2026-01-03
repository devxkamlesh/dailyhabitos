'use client'

import { useState } from 'react'
import { AlertTriangle, Trash2, X, ShieldAlert } from 'lucide-react'

interface AccountDeletionProps {
  deletionRequest: { scheduled_at: string } | null
  onRequestDeletion: (reason?: string) => Promise<boolean>
  onCancelDeletion: () => Promise<boolean>
}

export function AccountDeletion({ deletionRequest, onRequestDeletion, onCancelDeletion }: AccountDeletionProps) {
  const [showModal, setShowModal] = useState(false)
  const [reason, setReason] = useState('')
  const [confirming, setConfirming] = useState(false)

  const handleRequestDeletion = async () => {
    setConfirming(true)
    const success = await onRequestDeletion(reason)
    setConfirming(false)
    if (success) {
      setShowModal(false)
      setReason('')
    }
  }

  const handleCancelDeletion = async () => {
    setConfirming(true)
    await onCancelDeletion()
    setConfirming(false)
  }

  if (deletionRequest) {
    const scheduledDate = new Date(deletionRequest.scheduled_at).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })

    return (
      <div className="rounded-xl border-2 border-red-500/30 bg-gradient-to-br from-red-500/5 to-red-500/10 p-5">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/20">
            <AlertTriangle className="h-6 w-6 text-red-500" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-red-500">Account Deletion Scheduled</h3>
            <p className="mt-1 text-sm text-foreground-muted">
              Your account will be permanently deleted on <span className="font-medium text-foreground">{scheduledDate}</span>.
              All data will be removed and cannot be recovered.
            </p>
            <button
              onClick={handleCancelDeletion}
              disabled={confirming}
              className="mt-4 rounded-xl bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-all hover:bg-foreground/90 disabled:opacity-50"
            >
              {confirming ? 'Cancelling...' : 'Cancel Deletion'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10">
            <ShieldAlert className="h-5 w-5 text-red-500" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-red-500">Danger Zone</h3>
            <p className="text-xs text-foreground-muted mt-0.5">Permanently delete your account and all data</p>
          </div>
        </div>

        <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4">
          <p className="text-sm text-foreground-muted mb-4">
            Once you delete your account, there is no going back. All your habits, journal entries, and progress will be permanently removed.
          </p>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 rounded-xl border border-red-500/30 px-4 py-2.5 text-sm font-medium text-red-500 transition-all hover:bg-red-500/10"
          >
            <Trash2 className="h-4 w-4" />
            Delete My Account
          </button>
        </div>
      </div>

      {/* Deletion Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/20">
                  <AlertTriangle className="h-5 w-5 text-red-500" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">Delete Account</h3>
              </div>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-lg text-foreground-muted hover:text-foreground hover:bg-surface">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-4 mb-4">
              <p className="text-sm text-red-400">
                This will schedule your account for deletion in 7 days. You can cancel anytime before then.
              </p>
            </div>

            <div className="mb-6">
              <label className="text-xs font-medium text-foreground-muted">Why are you leaving? (optional)</label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                className="mt-2 w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm text-foreground placeholder:text-foreground-muted/50 focus:border-primary focus:outline-none resize-none"
                placeholder="Help us improve..."
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 rounded-xl border border-border px-4 py-3 text-sm font-medium text-foreground hover:bg-surface transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleRequestDeletion}
                disabled={confirming}
                className="flex-1 rounded-xl bg-red-500 px-4 py-3 text-sm font-medium text-white hover:bg-red-600 transition-colors disabled:opacity-50"
              >
                {confirming ? 'Processing...' : 'Delete Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
