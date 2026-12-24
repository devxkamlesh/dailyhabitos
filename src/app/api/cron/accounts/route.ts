/**
 * POST /api/cron/accounts: deletes the accounts whose 7 days are over, and clears out what has expired.
 * Run it once an hour (GET works too, which is what Vercel uses), with `Authorization: Bearer <CRON_SECRET>`.
 */

import { NextResponse, type NextRequest } from 'next/server'
import { deleteDueAccounts, removeExpired } from '@/lib/auth/deletion'
import { sendDeletedEmail } from '@/lib/auth/email'
import { verifyCronSecret } from '@/lib/middleware/cron-auth'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  if (!verifyCronSecret(request)) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  try {
    const emails = await deleteDueAccounts()
    await removeExpired()
    for (const email of emails) await sendDeletedEmail(email)
    return NextResponse.json({ success: true, data: { deleted: emails.length } })
  } catch (error) {
    console.error('Deleting accounts failed', error)
    return NextResponse.json({ success: false, error: 'Failed. See the server log.' }, { status: 500 })
  }
}

export const GET = POST
