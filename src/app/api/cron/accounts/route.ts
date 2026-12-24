/**
 * POST /api/cron/accounts: deletes the accounts whose 7 days are over, and clears out what has expired.
 * The server does this by itself (src/lib/jobs.ts). This is for a host that cannot: call it once an hour, with
 * `Authorization: Bearer <CRON_SECRET>`. GET works too, which is what Vercel uses.
 */

import { NextResponse, type NextRequest } from 'next/server'
import { cleanUpAccounts } from '@/lib/jobs'
import { verifyCronSecret } from '@/lib/middleware/cron-auth'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  if (!verifyCronSecret(request)) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  try {
    return NextResponse.json({ success: true, data: { deleted: await cleanUpAccounts() } })
  } catch (error) {
    console.error('Deleting accounts failed', error)
    return NextResponse.json({ success: false, error: 'Failed. See the server log.' }, { status: 500 })
  }
}

export const GET = POST
