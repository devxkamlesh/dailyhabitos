'use client'

import { useSyncExternalStore } from 'react'

/** The visitor's answer about analytics cookies. `null` until they have answered. */
export type Consent = 'yes' | 'no' | null

const KEY = 'analytics-consent'
const CHANGED = 'analytics-consent-changed'
/** Used when the browser blocks storage, so an answer still counts until the page is closed. */
let fallback: Consent = null

function read(): Consent {
  try {
    const saved = localStorage.getItem(KEY)
    return saved === 'yes' || saved === 'no' ? saved : fallback
  } catch {
    return fallback
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(CHANGED, onChange)
    window.removeEventListener('storage', onChange)
  }
}

/** `undefined` while the page is still loading, so nothing flashes for people who already answered. */
export function useConsent(): Consent | undefined {
  return useSyncExternalStore<Consent | undefined>(subscribe, read, () => undefined)
}

export function setConsent(answer: 'yes' | 'no') {
  const before = read()
  fallback = answer
  try {
    localStorage.setItem(KEY, answer)
  } catch {
    // Storage is blocked. The answer lasts until the page is closed.
  }
  if (before === 'yes' && answer === 'no') {
    removeAnalyticsCookies()
    // Google's script cannot be unloaded, only left behind.
    window.location.reload()
    return
  }
  window.dispatchEvent(new Event(CHANGED))
}

function removeAnalyticsCookies() {
  const host = window.location.hostname
  const domains = ['', ...host.split('.').map((_, i, parts) => `; domain=.${parts.slice(i).join('.')}`)]
  for (const cookie of document.cookie.split('; ')) {
    const name = cookie.split('=')[0]
    if (name !== '_ga' && !name.startsWith('_ga_')) continue
    for (const domain of domains) document.cookie = `${name}=; max-age=0; path=/${domain}`
  }
}
