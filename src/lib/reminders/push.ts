/** Sends notifications through the push service of each browser. Server only. */

import { createECDH } from 'node:crypto'
import webpush from 'web-push'

export interface Notice {
  title: string
  body: string
  /** A newer notice with the same tag takes the place of the older one. */
  tag: string
  /** What opens on a tap. The dashboard when left out. */
  page?: string
  /** Lets the notification tick the habit without opening the app. */
  tick?: { accountId: string; habitId: string; day: string }
}

export interface PushAddress { endpoint: string; p256dh: string; auth: string }

/** The key browsers ask for when they agree to notifications. It follows from the private one, so only that is a setting. */
export function pushKey(): string | null {
  const secret = process.env.VAPID_PRIVATE_KEY
  if (!secret) return null
  try {
    const pair = createECDH('prime256v1')
    pair.setPrivateKey(Buffer.from(secret, 'base64url'))
    return pair.getPublicKey('base64url')
  } catch {
    console.error('[push] VAPID_PRIVATE_KEY is not a key. See .env.local.example for how to make one.')
    return null
  }
}

const SERVICES = ['fcm.googleapis.com', 'push.services.mozilla.com', 'push.apple.com', 'notify.windows.com']

/** The browser tells us where to send, so anything but a known push service is refused. */
export function isPushService(endpoint: string): boolean {
  if (!URL.canParse(endpoint)) return false
  const { protocol, hostname, port } = new URL(endpoint)
  return protocol === 'https:' && !port && SERVICES.some((service) => hostname === service || hostname.endsWith(`.${service}`))
}

/** `gone` means that the browser took its permission back or was removed. */
export async function sendPush(to: PushAddress, notice: Notice): Promise<'sent' | 'gone' | 'failed'> {
  const publicKey = pushKey()
  if (!publicKey) return 'failed'
  try {
    await webpush.sendNotification(
      { endpoint: to.endpoint, keys: { p256dh: to.p256dh, auth: to.auth } },
      JSON.stringify(notice),
      {
        vapidDetails: {
          subject: process.env.VAPID_SUBJECT || 'mailto:hello@dailyhabitos.online',
          publicKey,
          privateKey: process.env.VAPID_PRIVATE_KEY!,
        },
        // A phone that was off for longer than an hour does not need this any more.
        TTL: 3600,
        urgency: 'high',
        timeout: 10_000,
      }
    )
    return 'sent'
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode
    if (status === 404 || status === 410) return 'gone'
    console.error('[push] Not sent:', status ?? (error instanceof Error ? error.message : error))
    return 'failed'
  }
}
