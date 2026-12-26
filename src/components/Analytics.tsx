'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import Script from 'next/script'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/components/providers/AuthProvider'
import { setConsent, useConsent } from '@/lib/consent'
import { SECONDARY, TEXT_LINK } from '@/components/site/ui'

const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || 'G-HKVXQT8XRY'

/** Our own visits while building the app are not counted. */
const COUNTING = process.env.NODE_ENV === 'production'

/** Links to these pages can carry a secret, and people here are busy getting in. Nothing is counted or asked. */
const AUTH_PAGES = /^\/(login|signup|forgot-password|reset-password|verify|offline)(\/|$)/

type Gtag = (...args: unknown[]) => void

/** Google's own snippet queues its arguments object, and does not accept an array in its place. */
function gtag(...args: unknown[]) {
  const w = window as unknown as { dataLayer?: unknown[]; gtag?: Gtag }
  w.dataLayer ??= []
  w.gtag ??= function () {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments)
  }
  w.gtag(...args)
}

/** Page views, only after the visitor said yes. Asks once, and loads nothing before that. */
export function Analytics() {
  const consent = useConsent()
  const { user, loading } = useAuth()
  const pathname = usePathname()
  const quiet = AUTH_PAGES.test(pathname)

  useEffect(() => {
    if (!COUNTING || consent !== 'yes' || quiet) return
    // The address without anything after `?`, which can be personal.
    const page = { page_location: window.location.origin + pathname, page_path: pathname }
    if (!document.documentElement.dataset.analytics) {
      document.documentElement.dataset.analytics = 'on'
      gtag('js', new Date())
      gtag('config', GA_ID, { send_page_view: false, ...page })
    }
    gtag('set', page)
    gtag('event', 'page_view', page)
  }, [consent, pathname, quiet])
  if (quiet) return null

  if (consent === 'yes') {
    return COUNTING ? <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" /> : null
  }
  // Not inside the app: the question would lie on top of the habits. No answer means no analytics.
  return consent === null && !loading && !user ? <ConsentBanner /> : null
}

function ConsentBanner() {
  return (
    <section
      aria-label="Analytics cookies"
      className="fixed inset-x-4 bottom-20 z-50 rounded-2xl border border-border-hover bg-card p-4 text-foreground shadow-xl sm:left-auto sm:w-96 lg:bottom-4"
    >
      <p className="text-sm leading-relaxed">
        May we count your visit with Google Analytics? It helps us see which pages get used. Everything works the same if you
        say no. <Link href="/cookies" className={TEXT_LINK}>About cookies</Link>
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setConsent('no')} className={`${SECONDARY} h-11 text-sm`}>No</button>
        <button type="button" onClick={() => setConsent('yes')} className={`${SECONDARY} h-11 text-sm`}>Yes</button>
      </div>
    </section>
  )
}

/** On the cookies page: shows the current answer and lets the visitor change it. */
export function ConsentChoice() {
  const consent = useConsent()
  if (consent === undefined) return null
  return (
    <div className="not-prose mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-border-hover bg-card p-4">
      <p role="status" className="!m-0 flex-1 text-sm">
        {consent === 'yes' ? 'Analytics is on for this browser.' : 'Analytics is off for this browser.'}
      </p>
      <button type="button" onClick={() => setConsent(consent === 'yes' ? 'no' : 'yes')} className={`${SECONDARY} h-11 px-4 text-sm`}>
        {consent === 'yes' ? 'Turn it off' : 'Turn it on'}
      </button>
    </div>
  )
}
