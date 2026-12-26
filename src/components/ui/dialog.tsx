'use client'

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, Info } from 'lucide-react'
import { useDialog as useFocusTrap } from '@/lib/hooks/use-dialog'

interface Question {
  title: string
  message: string
  /** `confirm` asks, and has a way back. `error` only tells. */
  type: 'confirm' | 'error'
  confirmText?: string
  cancelText?: string
}

interface DialogContextType {
  /** True when they pressed the button, and false when they closed it in any other way. */
  showDialog: (question: Question) => Promise<boolean>
  error: (message: string) => Promise<void>
}

const DialogContext = createContext<DialogContextType | null>(null)

export function useDialog() {
  const context = useContext(DialogContext)
  if (!context) throw new Error('useDialog must be used within DialogProvider')
  return context
}

export function DialogProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<(Question & { answer: (yes: boolean) => void }) | null>(null)

  const value = useMemo<DialogContextType>(() => {
    const showDialog = (question: Question) =>
      new Promise<boolean>((resolve) => setOpen({
        ...question,
        answer: (yes) => {
          setOpen(null)
          resolve(yes)
        },
      }))
    return { showDialog, error: async (message) => { await showDialog({ type: 'error', title: 'That did not work', message }) } }
  }, [])

  return (
    <DialogContext.Provider value={value}>
      {children}
      <AnimatePresence>{open && <Box key="dialog" {...open} />}</AnimatePresence>
    </DialogContext.Provider>
  )
}

const BUTTON = 'min-w-0 flex-1 rounded-xl px-4 py-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-card'

function Box({ title, message, type, confirmText = 'OK', cancelText = 'Cancel', answer }: Question & { answer: (yes: boolean) => void }) {
  const ref = useFocusTrap(() => answer(false))
  const failed = type === 'error'
  const Icon = failed ? AlertCircle : Info
  return (
    <motion.div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}
      onClick={() => answer(false)}
    >
      <motion.div
        ref={ref} role="alertdialog" aria-modal="true" aria-labelledby="dialog-title" aria-describedby="dialog-text" tabIndex={-1}
        className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-2xl focus:outline-none"
        initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }} transition={{ type: 'spring', duration: 0.3 }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className={`mx-auto mb-4 w-fit rounded-full p-3 ${failed ? 'bg-accent-error/10 text-accent-error' : 'bg-primary/10 text-primary'}`}>
          <Icon className="h-6 w-6" aria-hidden />
        </div>
        <h2 id="dialog-title" className="text-xl font-bold text-foreground [overflow-wrap:anywhere]">{title}</h2>
        <p id="dialog-text" className="mb-6 mt-2 text-foreground-muted [overflow-wrap:anywhere]">{message}</p>
        <div className="flex gap-3">
          {!failed && <button type="button" onClick={() => answer(false)} className={`${BUTTON} border border-border bg-surface text-foreground hover:bg-card-hover`}>{cancelText}</button>}
          <button type="button" onClick={() => answer(true)} className={`${BUTTON} bg-primary text-white hover:bg-primary-hover`}>{confirmText}</button>
        </div>
      </motion.div>
    </motion.div>
  )
}
