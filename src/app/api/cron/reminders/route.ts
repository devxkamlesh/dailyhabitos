/**
 * POST /api/cron/reminders: sends the reminders that are due and ends focus timers. Only for a host that cannot keep the timer of
 * src/lib/jobs.ts running. Call it every minute, with `Authorization: Bearer <CRON_SECRET>`.
 */

import { NextResponse, type NextRequest } from 'next/server'
import { endDueTimers } from '@/lib/focus/store'
import { verifyCronSecret } from '@/lib/middleware/cron-auth'
import { sendDueReminders } from '@/lib/reminders/store'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  if (!verifyCronSecret(request)) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  try {
    return NextResponse.json({ success: true, data: { reminders: (await sendDueReminders()).sent, timers: (await endDueTimers()).ended } })
  } catch (error) {
    console.error('Sending reminders failed', error)
    return NextResponse.json({ success: false, error: 'Failed. See the server log.' }, { status: 500 })
  }
}

export const GET = POST
