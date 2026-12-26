'use client'

import { useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { PRIMARY } from './ui'

/** `token` is set when someone arrives from the link in an email. One button is enough then. */
export function UnsubscribeForm({ token }: { token: string | null }) {
  const [link, setLink] = useState(token)
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [message, setMessage] = useState('')

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (status === 'loading') return
    const email = new FormData(e.currentTarget).get('email')
    setStatus('loading')
    try {
      const res = await fetch('/api/newsletter/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(link ? { token: link } : { email }),
      })
      const data = await res.json().catch(() => ({}))
      setStatus(res.ok ? 'done' : 'error')
      if (res.ok) return
      setMessage(res.status < 500 && data.error ? data.error : 'That did not work. Please try again in a moment.')
      if (res.status === 400) setLink(null)
    } catch {
      setStatus('error')
      setMessage('No connection. Please try again.')
    }
  }

  if (status === 'done') {
    return (
      <div role="status">
        <h1 className="text-2xl font-bold">You are unsubscribed</h1>
        <p className="mt-2 text-foreground/70">You will not get the newsletter any more.</p>
      </div>
    )
  }

  return (
    <form onSubmit={submit}>
      <h1 className="text-2xl font-bold">Stop the newsletter</h1>
      <p className="mt-2 text-foreground/70">
        {link ? 'Press the button and you are off the list.' : 'Type the address you signed up with.'} If you have an account, it stays.
      </p>
      {!link && (
        <label className="mt-6 block text-sm font-medium">
          Email address
          <input
            name="email" type="email" required autoComplete="email" placeholder="you@example.com"
            className="mt-2 w-full rounded-xl border border-border-hover bg-background px-4 py-3 placeholder:text-foreground/50 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </label>
      )}
      {status === 'error' && <p role="alert" className="mt-3 text-sm text-accent-error">{message}</p>}
      <button type="submit" disabled={status === 'loading'} className={`${PRIMARY} mt-6 w-full px-5 py-3 disabled:opacity-60`}>
        {status === 'loading' && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        Unsubscribe
      </button>
    </form>
  )
}
