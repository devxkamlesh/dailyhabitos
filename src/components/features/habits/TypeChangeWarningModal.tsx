'use client'

import { AlertTriangle, X } from 'lucide-react'

interface TypeChangeWarningModalProps {
  isOpen: boolean
  onConfirm: () => void
  onCancel: () => void
  fromType: 'boolean' | 'numeric'
  toType: 'boolean' | 'numeric'
  habitName: string
  totalCompletions: number
}

export function TypeChangeWarningModal({
  isOpen,
  onConfirm,
  onCancel,
  fromType,
  toType,
  habitName,
  totalCompletions,
}: TypeChangeWarningModalProps) {
  if (!isOpen) return null

  const fromLabel = fromType === 'boolean' ? 'Yes/No' : 'Numeric Target'
  const toLabel = toType === 'boolean' ? 'Yes/No' : 'Numeric Target'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-md bg-card rounded-2xl border border-border shadow-2xl">
        <button
          onClick={onCancel}
          className="absolute right-4 top-4 rounded-lg p-2 text-foreground-muted hover:bg-surface hover:text-foreground transition"
        >
          <X size={20} />
        </button>

        <div className="p-6">
          {/* Warning Icon */}
          <div className="mb-4 flex justify-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-accent-warning/10">
              <AlertTriangle size={32} className="text-accent-warning" />
            </div>
          </div>

          {/* Title */}
          <h2 className="text-xl font-bold text-foreground mb-2 text-center">
            Change Tracking Type?
          </h2>

          {/* Description */}
          <div className="mb-6 space-y-3 text-sm text-foreground-muted">
            <p className="text-center">
              You're about to change <span className="font-semibold text-foreground">"{habitName}"</span> from{' '}
              <span className="font-semibold text-foreground">{fromLabel}</span> to{' '}
              <span className="font-semibold text-foreground">{toLabel}</span>.
            </p>

            <div className="rounded-xl border border-accent-warning/20 bg-accent-warning/5 p-4">
              <p className="font-semibold text-accent-warning mb-2">⚠️ Important:</p>
              <ul className="space-y-1.5 text-xs">
                <li className="flex items-start gap-2">
                  <span className="text-accent-warning mt-0.5">•</span>
                  <span>Your {totalCompletions} completion{totalCompletions !== 1 ? 's' : ''} will remain in history</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent-warning mt-0.5">•</span>
                  <span>Streak and XP earned are preserved</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent-warning mt-0.5">•</span>
                  <span>Future tracking will use the new type</span>
                </li>
                {toType === 'numeric' && (
                  <li className="flex items-start gap-2">
                    <span className="text-accent-warning mt-0.5">•</span>
                    <span>You'll need to set a target value and unit</span>
                  </li>
                )}
              </ul>
            </div>

            <p className="text-center text-xs">
              This change cannot be undone. Consider using "Duplicate Habit" if you want to keep both versions.
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={onCancel}
              className="flex-1 rounded-xl border-2 border-border bg-background py-3 font-medium text-foreground transition hover:border-foreground-muted hover:bg-surface"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className="flex-1 rounded-xl bg-accent-warning py-3 font-semibold text-white shadow-lg shadow-accent-warning/20 transition hover:opacity-90"
            >
              Change Type
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
