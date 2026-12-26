'use client'

import { useEffect, useRef, useState } from 'react'
import { NewsletterForm } from './NewsletterForm'

/** Sends the link back as soon as the page is open. Programs that only read the link in the email do not do this. */
export function ConfirmNewsletter({ token }: { token: string }) {
  const [state, setState] = useState<'busy' | 'done' | 'failed'>('busy')
  const [message, setMessage] = useState('')
  const sent = useRef(false)

  useEffect(() => {
    if (sent.current) return
    sent.current = true
    fetch('/api/newsletter/confirm', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}))
        setState(response.ok ? 'done' : 'failed')
        setMessage(data.error ?? 'That did not work. Please try again.')
      })
      .catch(() => {
        setState('failed')
        setMessage('No connection. Please try again.')
      })
  }, [token])

  return (
    <div>
      <div role="status">
        <h1 className="text-2xl font-bold">{{ busy: 'One moment', done: 'You are on the list', failed: 'That link did not work' }[state]}</h1>
        <p className="mt-2 text-foreground/70">
          {{ busy: 'We are putting you on the list.', done: 'We write when there is something new. Every email has a link to stop.', failed: message }[state]}
        </p>
      </div>
      {state === 'failed' && <div className="mt-6"><NewsletterForm source="newsletter" /></div>}
    </div>
  )
}
