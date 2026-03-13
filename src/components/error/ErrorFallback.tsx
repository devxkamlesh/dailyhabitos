'use client'

import { AlertCircle, RefreshCw, Home } from 'lucide-react'
import { motion } from 'framer-motion'

interface ErrorFallbackProps {
  error?: Error
  resetError?: () => void
  title?: string
  message?: string
}

export function ErrorFallback({
  error,
  resetError,
  title = 'Something went wrong',
  message = 'We encountered an unexpected error. Please try again.',
}: ErrorFallbackProps) {
  return (
    <div className="flex items-center justify-center min-h-[400px] p-6">
      <motion.div
        className="max-w-md w-full text-center"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
      >
        <div className="rounded-full bg-accent-error/10 w-16 h-16 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="h-8 w-8 text-accent-error" />
        </div>

        <h2 className="text-xl font-semibold text-foreground mb-2">{title}</h2>
        <p className="text-foreground-muted mb-6">{message}</p>

        {error && process.env.NODE_ENV === 'development' && (
          <details className="mb-6 text-left">
            <summary className="text-sm text-foreground-muted cursor-pointer hover:text-foreground mb-2">
              Error Details
            </summary>
            <pre className="text-xs text-accent-error bg-surface p-3 rounded-lg overflow-x-auto">
              {error.message}
            </pre>
          </details>
        )}

        <div className="flex gap-3 justify-center">
          {resetError && (
            <button
              onClick={resetError}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
              Try Again
            </button>
          )}
          <button
            onClick={() => (window.location.href = '/dashboard')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-card hover:bg-surface transition-colors"
          >
            <Home className="h-4 w-4" />
            Go Home
          </button>
        </div>
      </motion.div>
    </div>
  )
}

// Compact version for inline errors
export function InlineErrorFallback({ error, resetError }: ErrorFallbackProps) {
  return (
    <div className="rounded-lg border border-accent-error/30 bg-accent-error/5 p-4">
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-accent-error flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="text-sm font-medium text-foreground mb-1">Error loading content</p>
          <p className="text-sm text-foreground-muted mb-3">
            {error?.message || 'An unexpected error occurred'}
          </p>
          {resetError && (
            <button
              onClick={resetError}
              className="text-sm text-primary hover:underline inline-flex items-center gap-1"
            >
              <RefreshCw className="h-3 w-3" />
              Try again
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
