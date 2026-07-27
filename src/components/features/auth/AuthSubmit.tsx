'use client'

import { Loader2 } from 'lucide-react'

/**
 * Primary submit button for auth forms.
 *
 * The label changes while pending rather than only showing a spinner, so the state
 * is readable without relying on motion or colour.
 */
export function AuthSubmit({
  pending,
  pendingLabel,
  children,
  disabled,
}: {
  pending: boolean
  pendingLabel: string
  children: React.ReactNode
  disabled?: boolean
}) {
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      aria-busy={pending}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-[15px] font-semibold text-white shadow-sm transition-colors hover:bg-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {pending ? pendingLabel : children}
    </button>
  )
}
