'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { X, AlertCircle, CheckCircle, Info, AlertTriangle } from 'lucide-react'
import { createContext, useContext, useState, ReactNode, useEffect } from 'react'
import { setGlobalDialogContext } from '@/lib/utils/dialog-helpers'

// ============================================
// TYPES
// ============================================

type DialogType = 'alert' | 'confirm' | 'info' | 'success' | 'warning' | 'error'

interface DialogOptions {
  title?: string
  message: string
  type?: DialogType
  confirmText?: string
  cancelText?: string
  onConfirm?: () => void | Promise<void>
  onCancel?: () => void
}

interface DialogContextType {
  showDialog: (options: DialogOptions) => Promise<boolean>
  alert: (message: string, title?: string) => Promise<void>
  confirm: (message: string, title?: string) => Promise<boolean>
  success: (message: string, title?: string) => Promise<void>
  error: (message: string, title?: string) => Promise<void>
  warning: (message: string, title?: string) => Promise<void>
}

// ============================================
// CONTEXT
// ============================================

const DialogContext = createContext<DialogContextType | null>(null)

export function useDialog() {
  const context = useContext(DialogContext)
  if (!context) {
    throw new Error('useDialog must be used within DialogProvider')
  }
  return context
}

// ============================================
// PROVIDER
// ============================================

export function DialogProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const [options, setOptions] = useState<DialogOptions | null>(null)
  const [resolvePromise, setResolvePromise] = useState<((value: boolean) => void) | null>(null)

  const showDialog = (opts: DialogOptions): Promise<boolean> => {
    return new Promise((resolve) => {
      setOptions(opts)
      setIsOpen(true)
      setResolvePromise(() => resolve)
    })
  }

  const handleConfirm = async () => {
    if (options?.onConfirm) {
      await options.onConfirm()
    }
    setIsOpen(false)
    resolvePromise?.(true)
  }

  const handleCancel = () => {
    if (options?.onCancel) {
      options.onCancel()
    }
    setIsOpen(false)
    resolvePromise?.(false)
  }

  const handleClose = () => {
    setIsOpen(false)
    resolvePromise?.(false)
  }

  // Helper methods
  const alert = (message: string, title?: string): Promise<void> => {
    return showDialog({
      message,
      title: title || 'Alert',
      type: 'alert',
      confirmText: 'OK',
    }).then(() => {})
  }

  const confirm = (message: string, title?: string): Promise<boolean> => {
    return showDialog({
      message,
      title: title || 'Confirm',
      type: 'confirm',
      confirmText: 'Confirm',
      cancelText: 'Cancel',
    })
  }

  const success = (message: string, title?: string): Promise<void> => {
    return showDialog({
      message,
      title: title || 'Success',
      type: 'success',
      confirmText: 'OK',
    }).then(() => {})
  }

  const error = (message: string, title?: string): Promise<void> => {
    return showDialog({
      message,
      title: title || 'Error',
      type: 'error',
      confirmText: 'OK',
    }).then(() => {})
  }

  const warning = (message: string, title?: string): Promise<void> => {
    return showDialog({
      message,
      title: title || 'Warning',
      type: 'warning',
      confirmText: 'OK',
    }).then(() => {})
  }

  const contextValue = { showDialog, alert, confirm, success, error, warning }

  // Set global context for use outside React components
  useEffect(() => {
    setGlobalDialogContext(contextValue)
  }, [])

  const getIcon = () => {
    switch (options?.type) {
      case 'success':
        return <CheckCircle className="h-6 w-6 text-accent-success" />
      case 'error':
        return <AlertCircle className="h-6 w-6 text-accent-error" />
      case 'warning':
        return <AlertTriangle className="h-6 w-6 text-accent-warning" />
      case 'info':
        return <Info className="h-6 w-6 text-primary" />
      default:
        return <Info className="h-6 w-6 text-primary" />
    }
  }

  const getIconBg = () => {
    switch (options?.type) {
      case 'success':
        return 'bg-accent-success/10'
      case 'error':
        return 'bg-accent-error/10'
      case 'warning':
        return 'bg-accent-warning/10'
      default:
        return 'bg-primary/10'
    }
  }

  return (
    <DialogContext.Provider value={contextValue}>
      {children}
      
      <AnimatePresence>
        {isOpen && options && (
          <>
            {/* Backdrop */}
            <motion.div
              className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleClose}
            />

            {/* Dialog */}
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div
                className="relative w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl"
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                transition={{ type: 'spring', duration: 0.3 }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Close button */}
                <button
                  onClick={handleClose}
                  className="absolute right-4 top-4 rounded-lg p-1 text-foreground-muted transition-colors hover:bg-surface hover:text-foreground"
                >
                  <X size={20} />
                </button>

                {/* Icon */}
                <div className="mb-4 flex justify-center">
                  <div className={`rounded-full p-3 ${getIconBg()}`}>
                    {getIcon()}
                  </div>
                </div>

                {/* Title */}
                {options.title && (
                  <h2 className="mb-2 text-center text-xl font-bold text-foreground">
                    {options.title}
                  </h2>
                )}

                {/* Message */}
                <p className="mb-6 text-center text-foreground-muted">
                  {options.message}
                </p>

                {/* Actions */}
                <div className="flex gap-3">
                  {options.type === 'confirm' && (
                    <button
                      onClick={handleCancel}
                      className="flex-1 rounded-lg border border-border bg-surface px-4 py-2.5 font-medium text-foreground transition-colors hover:bg-surface-secondary"
                    >
                      {options.cancelText || 'Cancel'}
                    </button>
                  )}
                  <button
                    onClick={handleConfirm}
                    className={`flex-1 rounded-lg px-4 py-2.5 font-medium text-white transition-colors ${
                      options.type === 'error'
                        ? 'bg-accent-error hover:bg-accent-error/90'
                        : options.type === 'warning'
                        ? 'bg-accent-warning hover:bg-accent-warning/90'
                        : options.type === 'success'
                        ? 'bg-accent-success hover:bg-accent-success/90'
                        : 'bg-primary hover:bg-primary/90'
                    }`}
                  >
                    {options.confirmText || 'OK'}
                  </button>
                </div>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>
    </DialogContext.Provider>
  )
}
