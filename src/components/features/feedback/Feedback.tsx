'use client'

import { Bug, CheckCircle2, LifeBuoy, Lightbulb, MessageSquare, Send, type LucideIcon } from 'lucide-react'
import { createContext, useContext, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { INPUT, MAIN_BUTTON, PLAIN_BUTTON, Result } from '@/components/features/settings/SettingBlock'
import { useAuth } from '@/components/providers/AuthProvider'
import { Modal } from '@/components/ui/modal'
import { api } from '@/lib/api/client'
import { kindName, type Kind } from '@/lib/messages'

const CHOICES: { kind: Kind; icon: LucideIcon; color: string; ask: string; hint: string }[] = [
  { kind: 'feedback', icon: Lightbulb, color: 'text-accent-warning', ask: 'What would make Habitos better for you?', hint: 'I would like to...' },
  { kind: 'bug', icon: Bug, color: 'text-accent-error', ask: 'What did you do, and what happened then?', hint: 'I pressed..., and then...' },
  { kind: 'support', icon: LifeBuoy, color: 'text-primary', ask: 'What do you need help with?', hint: 'How do I...' },
  { kind: 'general', icon: MessageSquare, color: 'text-accent-purple', ask: 'What do you want to tell us?', hint: '' },
]
const SHORTEST = 10
const LONGEST = 10_000

const FeedbackContext = createContext<(() => void) | null>(null)
/** Opens the pop-up, from anywhere in the app. */
export function useFeedback() {
  const open = useContext(FeedbackContext)
  if (!open) throw new Error('useFeedback must be used inside FeedbackProvider')
  return open
}

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  // Kept here, so that a tap beside the pop-up does not lose what somebody wrote.
  const [kind, setKind] = useState<Kind>('feedback')
  const [message, setMessage] = useState('')

  // The old address /feedback leads here.
  useEffect(() => {
    const address = new URL(window.location.href)
    if (!address.searchParams.has('feedback')) return
    address.searchParams.delete('feedback')
    window.history.replaceState(null, '', address)
    setOpen(true)
  }, [])

  const show = useMemo(() => () => setOpen(true), [])
  return (
    <FeedbackContext.Provider value={show}>
      {children}
      {open && <FeedbackDialog kind={kind} setKind={setKind} message={message} setMessage={setMessage} onClose={() => setOpen(false)} />}
    </FeedbackContext.Provider>
  )
}

function FeedbackDialog({ kind, setKind, message, setMessage, onClose }: {
  kind: Kind
  setKind: (kind: Kind) => void
  message: string
  setMessage: (message: string) => void
  onClose: () => void
}) {
  const { user } = useAuth()
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState<string | null>(null)
  const { ask, hint } = CHOICES.find((choice) => choice.kind === kind)!
  const missing = SHORTEST - message.trim().length

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setState('sending')
    setError(null)
    const result = await api.feedback.send(kind, message)
    setState(result.success ? 'sent' : 'idle')
    if (result.success) setMessage('')
    else setError(result.error ?? 'That could not be sent. Try again.')
  }

  if (state === 'sent') {
    return (
      <Modal title="Feedback" onClose={onClose}>
        <div role="status" className="flex flex-col items-center pb-2 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent-success/15 text-accent-success ring-8 ring-accent-success/10"><CheckCircle2 size={32} aria-hidden /></span>
          <p className="mt-6 text-lg font-semibold text-foreground">Thank you, we have it</p>
          <p className="mt-1 text-sm text-foreground-muted [overflow-wrap:anywhere]">If we have an answer or a question, it goes to {user?.email ?? 'your email address'}.</p>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button type="button" onClick={() => setState('idle')} className={PLAIN_BUTTON}>Write another</button>
          <button type="button" onClick={onClose} className={MAIN_BUTTON}>Done</button>
        </div>
      </Modal>
    )
  }

  return (
    <Modal title="Feedback" subtitle="A person reads every message." onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <fieldset disabled={state === 'sending'}>
          <legend className="mb-2 text-sm font-medium text-foreground">What is it about?</legend>
          <div className="grid grid-cols-2 gap-2">
            {CHOICES.map(({ kind: value, icon: Icon, color }) => (
              <label
                key={value}
                className="relative flex cursor-pointer flex-col gap-2 rounded-xl border border-border bg-card p-3 text-sm font-medium text-foreground transition-colors hover:border-primary/40 has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary"
              >
                <input type="radio" name="kind" value={value} checked={kind === value} onChange={() => setKind(value)} className="sr-only" />
                <Icon size={20} className={color} aria-hidden />
                {kindName(value)}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="feedback-message" className="mb-2 block text-sm font-medium text-foreground">{ask}</label>
          <textarea
            id="feedback-message" value={message} onChange={(event) => setMessage(event.target.value)} placeholder={hint} rows={5} required maxLength={LONGEST}
            readOnly={state === 'sending'} aria-describedby="feedback-note" className={`${INPUT} field-sizing-content max-h-[40dvh] min-h-32 resize-none !text-base sm:!text-sm`}
          />
          <p id="feedback-note" className="mt-2 text-xs text-foreground-muted [overflow-wrap:anywhere]">
            {message.trim() && missing > 0 ? 'A few more words, please.' : `We answer to ${user?.email ?? 'your email address'}.`}
          </p>
        </div>
        <Result error={error} />
        <button type="submit" disabled={state === 'sending' || missing > 0} className={`${MAIN_BUTTON} w-full`}>
          <Send size={16} aria-hidden /> {state === 'sending' ? 'Sending...' : 'Send'}
        </button>
      </form>
    </Modal>
  )
}
