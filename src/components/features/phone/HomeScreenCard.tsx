'use client'

import { Smartphone, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { usePhone } from '@/lib/phone'
import { InstallSteps } from './InstallSteps'

const KEY = 'habitos:home-screen-no'

/** Offers the home screen on a phone, until it is there or the person says no. */
export function HomeScreenCard() {
  const { kind, installed } = usePhone()
  // Hidden until this browser has been asked, so it never flashes up.
  const [hidden, setHidden] = useState(true)
  useEffect(() => setHidden(localStorage.getItem(KEY) !== null), [])
  if (hidden || installed || kind === 'computer') return null

  return (
    <section className="rounded-2xl border border-border bg-card p-4 sm:p-5" aria-labelledby="home-screen-title">
      <div className="mb-4 flex items-start gap-3">
        <span className="rounded-xl bg-primary/10 p-2"><Smartphone size={18} className="text-primary" aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <h2 id="home-screen-title" className="text-base font-semibold text-foreground">Put Habitos on your home screen</h2>
          <p className="text-xs text-foreground-muted">
            It opens like any other app{kind === 'iphone' ? ', and reminders need it on an iPhone.' : ', also without internet.'}
          </p>
        </div>
        <button
          type="button" aria-label="Not now"
          onClick={() => {
            localStorage.setItem(KEY, '1')
            setHidden(true)
          }}
          className="-mr-1 -mt-1 rounded-lg p-2 text-foreground-muted hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
      <InstallSteps />
    </section>
  )
}
