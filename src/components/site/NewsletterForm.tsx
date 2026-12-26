'use client'

import { useState, type FormEvent } from 'react'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { PRIMARY } from './ui'

export function NewsletterForm({ source }: { source: string }) {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [message, setMessage] = useState('')

  const subscribe = async (e: FormEvent) => {
    e.preventDefault()
    if (status === 'loading') return
    setStatus('loading')
    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, source }),
      })
      const data = await res.json().catch(() => ({}))
      setStatus(res.ok ? 'done' : 'error')
      setMessage(res.ok ? data.data?.message ?? 'Check your email.' : data.error || 'That did not work. Please try again.')
    } catch {
      setStatus('error')
      setMessage('No connection. Please try again.')
    }
  }

  if (status === 'done') {
    return (
      <p role="status" className="flex items-center gap-2 text-sm font-medium">
        <CheckCircle2 className="h-5 w-5 text-accent-success" aria-hidden />
        {message}
      </p>
    )
  }

  return (
    <form onSubmit={subscribe}>
      <div className="flex gap-2">
        <label htmlFor={`newsletter-${source}`} className="sr-only">Email address</label>
        <input
          id={`newsletter-${source}`}
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="min-w-0 flex-1 rounded-xl border border-border-hover bg-card px-3 py-2.5 text-sm placeholder:text-foreground/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
        <button type="submit" disabled={status === 'loading'} className={`${PRIMARY} shrink-0 px-4 py-2.5 text-sm disabled:opacity-60`}>
          {status === 'loading' && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          Subscribe
        </button>
      </div>
      {status === 'error' && <p role="alert" className="mt-2 text-sm text-accent-error">{message}</p>}
    </form>
  )
}
