/**
 * What this browser can do as a phone app: sit on the home screen and get reminders. One shared state, read with
 * `usePhone`, so the settings, the habit form and the dashboard always say the same.
 */

import { useSyncExternalStore } from 'react'
import { api } from '@/lib/api/client'

export type Reminders =
  | 'unknown'
  | 'on'
  | 'off'
  /** The person said no once. Only they can change that, in the browser. */
  | 'blocked'
  /** An iPhone allows them only for apps on the home screen. */
  | 'needs-home-screen'
  | 'unsupported'

export interface Phone {
  kind: 'iphone' | 'android' | 'computer'
  /** Opened from the home screen. */
  installed: boolean
  /** The browser can ask the question itself. */
  canAsk: boolean
  reminders: Reminders
}

/** Chrome's own event, which is not in the types. */
interface InstallQuestion extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const UNKNOWN: Phone = { kind: 'computer', installed: false, canAsk: false, reminders: 'unknown' }
let phone = UNKNOWN
let question: InstallQuestion | null = null
const listeners = new Set<() => void>()

function set(change: Partial<Phone>) {
  phone = { ...phone, ...change }
  for (const listener of listeners) listener()
}

export const usePhone = (): Phone =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    () => phone,
    () => UNKNOWN
  )

/** Whose reminders come to this browser, so that the next person to log in here is asked again. */
const OWNER = 'habitos:reminders'

const worker = () => navigator.serviceWorker?.getRegistration()

function findKind(): Phone['kind'] {
  const agent = navigator.userAgent
  // An iPad says it is a Mac, but no Mac has a touch screen.
  if (/iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1)) return 'iphone'
  return /Android/.test(agent) ? 'android' : 'computer'
}

const isInstalled = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

/** Call once, as early as possible: the browser offers to install only once for each page load. */
export function watchPhone(): () => void {
  set({ kind: findKind(), installed: isInstalled() })
  const offered = (event: Event) => {
    event.preventDefault()
    question = event as InstallQuestion
    set({ canAsk: true })
  }
  const installed = () => set({ installed: true, canAsk: false })
  window.addEventListener('beforeinstallprompt', offered)
  window.addEventListener('appinstalled', installed)
  return () => {
    window.removeEventListener('beforeinstallprompt', offered)
    window.removeEventListener('appinstalled', installed)
  }
}

export async function install(): Promise<void> {
  const asked = question
  question = null
  set({ canAsk: false })
  await asked?.prompt()
}

/** Starts the background script and finds out whether reminders come to this browser. */
export async function startWorker(accountId: string): Promise<void> {
  if (!('serviceWorker' in navigator)) return set({ reminders: phone.kind === 'iphone' && !phone.installed ? 'needs-home-screen' : 'unsupported' })
  const version = process.env.NODE_ENV === 'production' ? process.env.NEXT_PUBLIC_BUILD : 'dev'
  await navigator.serviceWorker.register(`/sw.js?v=${version}`).catch((error) => console.warn('The background script did not start:', error))

  if (!('PushManager' in window) || !('Notification' in window)) {
    return set({ reminders: phone.kind === 'iphone' && !phone.installed ? 'needs-home-screen' : 'unsupported' })
  }
  if (Notification.permission === 'denied') return set({ reminders: 'blocked' })
  const subscription = await (await worker())?.pushManager.getSubscription()
  if (Notification.permission !== 'granted' || !subscription || localStorage.getItem(OWNER) !== accountId) return set({ reminders: 'off' })
  // Told again each time, because a new login does not know this browser yet.
  const { success, status } = await api.reminders.addDevice(addressOf(subscription))
  set({ reminders: success || status === 0 ? 'on' : 'off' })
}

function addressOf(subscription: PushSubscription) {
  const { endpoint, keys } = subscription.toJSON()
  return { endpoint: endpoint ?? '', p256dh: keys?.p256dh ?? '', auth: keys?.auth ?? '' }
}

const toBytes = (base64url: string) =>
  Uint8Array.from(atob(base64url.replace(/-/g, '+').replace(/_/g, '/')), (character) => character.charCodeAt(0))

/** Call from a tap. Says what went wrong, or nothing when reminders are on. */
export async function turnOnReminders(accountId: string): Promise<string | undefined> {
  // First of all, because an iPhone only allows this question right after a tap.
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    set({ reminders: permission === 'denied' ? 'blocked' : 'off' })
    return permission === 'denied' ? undefined : 'Your browser needs your permission first.'
  }
  const { success, data, error } = await api.reminders.key()
  if (!success) return error
  if (!data?.key) return 'Reminders are not set up on this server yet.'
  try {
    const registration = await navigator.serviceWorker.ready
    // One made with an older key cannot be used any more.
    await (await registration.pushManager.getSubscription())?.unsubscribe()
    const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(data.key) })
    const added = await api.reminders.addDevice(addressOf(subscription))
    if (!added.success) return added.error
  } catch (problem) {
    console.warn('Reminders could not be turned on:', problem)
    return 'Your browser did not allow it. In a private window, or in Brave with Google services off, reminders do not work.'
  }
  localStorage.setItem(OWNER, accountId)
  set({ reminders: 'on' })
}

export async function turnOffReminders(): Promise<string | undefined> {
  const subscription = await (await worker())?.pushManager.getSubscription()
  if (subscription) {
    const { success, error } = await api.reminders.removeDevice(subscription.endpoint)
    if (!success) return error
    await subscription.unsubscribe().catch(() => undefined)
  }
  localStorage.removeItem(OWNER)
  set({ reminders: 'off' })
}
