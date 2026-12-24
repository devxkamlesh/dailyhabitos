'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { Bug, CheckCircle2, HelpCircle, Lightbulb, Loader2, MessageSquare, Newspaper, type LucideIcon } from 'lucide-react'
import { FOCUS, PRIMARY, SECONDARY, TEXT_LINK } from './ui'

const REASONS: { value: string; label: string; icon: LucideIcon; hint: string }[] = [
  { value: 'support', label: 'I need help', icon: HelpCircle, hint: 'What were you trying to do, and what happened instead?' },
  { value: 'bug', label: 'Something is broken', icon: Bug, hint: 'What did you press, what did you see, and on which phone or browser?' },
  { value: 'feedback', label: 'I have an idea', icon: Lightbulb, hint: 'What would you like Habitos to do, and when would you use it?' },
  { value: 'business', label: 'Press or business', icon: Newspaper, hint: 'Who are you, and what do you have in mind?' },
  { value: 'general', label: 'Something else', icon: MessageSquare, hint: 'Write whatever you like.' },
]

const FIELD =
  'mt-2 w-full rounded-xl border border-border-hover bg-background px-4 py-3 placeholder:text-foreground/50 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30'

export function ContactForm({ initialReason }: { initialReason?: string }) {
  const [reason, setReason] = useState(REASONS.find((r) => r.value === initialReason)?.value ?? 'general')
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [error, setError] = useState('')
  const hint = REASONS.find((r) => r.value === reason)!.hint

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (status === 'loading') return
    const form = new FormData(e.currentTarget)
    setStatus('loading')
    setError('')
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.get('name'), email: form.get('email'), message: form.get('message'), reason }),
      })
      if (res.ok) return setStatus('done')
      const data = await res.json().catch(() => ({}))
      setError(res.status < 500 && data.error ? data.error : 'Your message was not sent. Please try again, or email us instead.')
    } catch {
      setError('No connection. Your message was not sent.')
    }
    setStatus('error')
  }

  if (status === 'done') {
    return (
      <div role="status" className="flex min-h-80 flex-col items-center justify-center text-center">
        <CheckCircle2 className="h-12 w-12 text-accent-success" aria-hidden />
        <h2 className="mt-4 text-2xl font-bold">Message sent</h2>
        <p className="mt-2 max-w-sm text-foreground/70">You will get an answer by email within 24 to 48 hours.</p>
        <button type="button" onClick={() => setStatus('idle')} className={`${SECONDARY} mt-6 px-5 py-2.5 text-sm`}>Write another</button>
      </div>
    )
  }

  return (
    <form onSubmit={send} className="space-y-6">
      <fieldset>
        <legend className="text-sm font-medium">What is it about?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {REASONS.map((r) => (
            <button
              key={r.value}
              type="button"
              aria-pressed={reason === r.value}
              onClick={() => setReason(r.value)}
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors ${FOCUS} ${
                reason === r.value ? 'border-primary bg-primary/10' : 'border-border-hover text-foreground/70 hover:border-primary/40 hover:text-foreground'
              }`}
            >
              <r.icon className="h-4 w-4" aria-hidden />
              {r.label}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-6 sm:grid-cols-2">
        <label className="text-sm font-medium">Your name<input name="name" required minLength={2} autoComplete="name" className={FIELD} /></label>
        <label className="text-sm font-medium">Your email<input name="email" type="email" required autoComplete="email" placeholder="you@example.com" className={FIELD} /></label>
      </div>
      <label className="block text-sm font-medium">
        Message
        <textarea name="message" required minLength={10} rows={6} placeholder={hint} className={`${FIELD} resize-y`} />
      </label>
      {error && <p role="alert" className="text-sm text-accent-error">{error}</p>}
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={status === 'loading'} className={`${PRIMARY} px-6 py-3 disabled:opacity-60`}>
          {status === 'loading' && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          Send message
        </button>
        <p className="text-sm text-foreground/65">
          We only use your email to answer you. <Link href="/privacy" className={TEXT_LINK}>Privacy policy</Link>
        </p>
      </div>
    </form>
  )
}
