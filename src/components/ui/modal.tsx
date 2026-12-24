'use client'

import { X } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useDialog } from '@/lib/hooks/use-dialog'

/** Drawn at the end of the page, because a moving parent would otherwise hold it inside itself. Only render it when open. */
export function Modal({ title, subtitle, onClose, wide, children }: {
  title: string
  subtitle?: string
  onClose: () => void
  wide?: boolean
  children: ReactNode
}) {
  const ref = useDialog(onClose)
  const id = useId()
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className={`max-h-[92dvh] w-full animate-fade-in overflow-y-auto rounded-t-2xl border border-border bg-background p-5 shadow-2xl focus:outline-none sm:rounded-2xl sm:p-6 ${wide ? 'sm:max-w-2xl' : 'sm:max-w-md'}`}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id={id} className="truncate text-lg font-semibold text-foreground">{title}</h2>
            {subtitle && <p className="text-sm text-foreground-muted">{subtitle}</p>}
          </div>
          <button onClick={onClose} aria-label="Close" className="-m-2 rounded-lg p-3 text-foreground-muted transition-colors hover:text-foreground">
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  )
}
