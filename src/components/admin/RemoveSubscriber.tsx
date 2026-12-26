'use client'

import { Trash2 } from 'lucide-react'
import { useDialog } from '@/components/ui/dialog'
import { useChange } from './useChange'

export function RemoveSubscriber({ id, email }: { id: string; email: string }) {
  const dialog = useDialog()
  const { busy, change, error } = useChange()
  const remove = async () => {
    const sure = await dialog.showDialog({ type: 'confirm', title: 'Remove this address?', message: `Everything we know about ${email} in the newsletter is deleted. They can sign up again.`, confirmText: 'Remove' })
    if (sure) await change('remove', null, 'DELETE', `subscribers/${id}`)
  }
  return (
    <>
      {error && <span role="alert" className="text-sm text-accent-error">{error}</span>}
      <button
        type="button" onClick={remove} disabled={busy !== null} aria-label={`Remove ${email}`}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-foreground-muted transition-colors hover:bg-accent-error/10 hover:text-accent-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
      >
        <Trash2 className="h-4 w-4" aria-hidden />
      </button>
    </>
  )
}
