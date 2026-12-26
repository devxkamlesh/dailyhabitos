'use client'

import { useDialog } from '@/lib/hooks/use-dialog'

/** The menu that slides over the page on a phone. Escape or a tap beside it closes it. */
export function Drawer({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  const ref = useDialog(onClose)
  return (
    <div className="fixed inset-0 z-50 h-dvh bg-black/60 lg:hidden" onClick={onClose}>
      <div
        ref={ref} role="dialog" aria-modal="true" aria-label="Menu" tabIndex={-1} onClick={(event) => event.stopPropagation()}
        className="h-full w-72 border-r border-border bg-background shadow-2xl focus:outline-none"
      >
        {children}
      </div>
    </div>
  )
}
