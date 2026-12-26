/** GET /api/health: 200 when the app runs and reaches its database, otherwise 503. Docker and the deploy ask this. */

import { NextResponse } from 'next/server'
import { APP_VERSION } from '@/lib/app-version'
import { query } from '@/lib/db/pg'

export const dynamic = 'force-dynamic'

export async function GET() {
  let database: 'up' | 'down' = 'up'
  try {
    await query('select 1')
  } catch (error) {
    console.error('Health check: the database does not answer.', error instanceof Error ? error.message : error)
    database = 'down'
  }
  const healthy = database === 'up'
  return NextResponse.json(
    { status: healthy ? 'healthy' : 'unhealthy', version: APP_VERSION, database, uptime: Math.floor(process.uptime()) },
    { status: healthy ? 200 : 503, headers: { 'Cache-Control': 'no-store' } }
  )
}
