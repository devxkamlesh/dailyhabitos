'use client'

import { useState } from 'react'
import { Bug, CheckCircle2, LifeBuoy, Lightbulb, MessageSquare, type LucideIcon } from 'lucide-react'
import { INPUT, MAIN_BUTTON, PLAIN_BUTTON, Result } from '@/components/features/settings/SettingBlock'
import { useAuth } from '@/components/providers/AuthProvider'
import { api } from '@/lib/api/client'
import { kindName, type Kind } from '@/lib/messages'

const CHOICES: { kind: Kind; icon: LucideIcon; ask: string }[] = [
  { kind: 'feedback', icon: Lightbulb, ask: 'What would make Habitos better for you?' },
  { kind: 'bug', icon: Bug, ask: 'What did you do, and what happened then?' },
  { kind: 'support', icon: LifeBuoy, ask: 'What do you need help with?' },
  { kind: 'general', icon: MessageSquare, ask: 'What do you want to tell us?' },
]

export default function FeedbackPage() {
  const { user } = useAuth()
  const [kind, setKind] = useState<Kind>('feedback')
  const [message, setMessage] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState<string | null>(null)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setState('sending')
    setError(null)
    const result = await api.feedback.send(kind, message)
    setState(result.success ? 'sent' : 'idle')
    if (result.success) setMessage('')
    else setError(result.error ?? 'That could not be sent. Try again.')
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Feedback</h1>
        <p className="mt-1 text-sm text-foreground-muted">A person reads every message.</p>
      </div>

      {state === 'sent' ? (
        <div role="status" className="rounded-2xl border border-border bg-card p-6 sm:p-8">
          <CheckCircle2 className="h-8 w-8 text-accent-success" aria-hidden />
          <h2 className="mt-4 text-lg font-semibold text-foreground">Thank you, we have it</h2>
          <p className="mt-1 text-sm text-foreground-muted">If we have an answer or a question, it goes to {user?.email ?? 'your email address'}.</p>
          <button type="button" onClick={() => setState('idle')} className={`${PLAIN_BUTTON} mt-6`}>Write another one</button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-foreground">What is it about?</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {CHOICES.map(({ kind: value, icon: Icon }) => (
                <label
                  key={value}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface p-4 text-sm font-medium text-foreground transition-colors hover:border-primary/40 has-[:checked]:border-primary has-[:checked]:bg-primary/10 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary"
                >
                  <input type="radio" name="kind" value={value} checked={kind === value} onChange={() => setKind(value)} className="sr-only" />
                  <Icon className="h-5 w-5 shrink-0 text-primary" aria-hidden />
                  {kindName(value)}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-foreground">{CHOICES.find((choice) => choice.kind === kind)!.ask}</span>
            <textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={7} required minLength={10} maxLength={10_000} className={`${INPUT} resize-y`} />
          </label>
          <Result error={error} />
          <button type="submit" disabled={state === 'sending' || message.trim().length < 10} className={MAIN_BUTTON}>{state === 'sending' ? 'Sending...' : 'Send'}</button>
        </form>
      )}
    </div>
  )
}
