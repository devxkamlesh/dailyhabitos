import { createHash, timingSafeEqual } from 'node:crypto'
import type { NextRequest } from 'next/server'

const hash = (text: string) => createHash('sha256').update(text).digest()

/** True for `Authorization: Bearer <CRON_SECRET>`. Hashes have one length, so the time it takes says nothing about the secret. */
export function verifyCronSecret(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret) {
    console.error('[cron] CRON_SECRET is empty, so nobody may call this.')
    return false
  }
  return timingSafeEqual(hash(request.headers.get('authorization') ?? ''), hash(`Bearer ${secret}`))
}
