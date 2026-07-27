'use client'

import { useState, useTransition } from 'react'
import { PROGRESS_ORDER, type ProgressStatus } from '@/types/interview-prep'
import { nextStatus, STATUS_META } from '@/lib/interview-prep/status'

type ChangeHandler = (topicId: string, status: ProgressStatus) => Promise<boolean> | void

/**
 * One-click confidence cycling.
 *
 * This is the interaction used hundreds of times across 300+ topics, so it stays
 * narrow and the full label lives in the accessible name rather than on screen.
 */
export function StatusCycle({
  topicId,
  status,
  title,
  onChange,
}: {
  topicId: string
  status: ProgressStatus
  title: string
  onChange: ChangeHandler
}) {
  const [pending, startTransition] = useTransition()
  const meta = STATUS_META[status]

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => void onChange(topicId, nextStatus(status)))}
      aria-label={`${title}: ${meta.label}. Change confidence`}
      className={`inline-flex w-[104px] shrink-0 items-center gap-1.5 rounded-lg border border-border bg-surface px-2 py-1 text-[11px] font-medium transition-colors hover:border-border-hover disabled:opacity-60 ${meta.text}`}
    >
      <span aria-hidden className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.fill}`} />
      {meta.label}
    </button>
  )
}

/** Explicit picker for the topic detail panel, where space is not tight. */
export function StatusPicker({
  topicId,
  status,
  onChange,
}: {
  topicId: string
  status: ProgressStatus
  onChange: ChangeHandler
}) {
  const [saving, setSaving] = useState(false)

  return (
    <div role="group" aria-label="Confidence" className="flex flex-wrap gap-1.5">
      {PROGRESS_ORDER.map((option) => {
        const meta = STATUS_META[option]
        const active = option === status

        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            title={meta.description}
            disabled={saving}
            onClick={async () => {
              setSaving(true)
              await onChange(topicId, option)
              setSaving(false)
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-60 ${
              active
                ? 'border-border-hover bg-surface text-foreground'
                : 'border-border text-foreground-muted hover:text-foreground'
            }`}
          >
            <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${meta.fill}`} />
            {meta.label}
          </button>
        )
      })}
    </div>
  )
}
