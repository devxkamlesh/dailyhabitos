/**
 * DISABLED: Database Statistics Endpoint
 * 
 * This endpoint has been disabled for security reasons.
 * Exposing database schema and table information poses security risks.
 * 
 * Use /api/admin/metrics for system statistics instead.
 */

import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json(
    { 
      success: false, 
      error: 'This endpoint has been disabled for security reasons. Use /api/admin/metrics instead.' 
    }, 
    { status: 403 }
  )
}
