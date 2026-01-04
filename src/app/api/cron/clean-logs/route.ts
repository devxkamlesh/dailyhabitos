import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

function verifyCronSecret(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret) { console.error('CRON_SECRET not configured'); return false }
  if (!authHeader) return false
  return authHeader.replace('Bearer ', '') === cronSecret
}

export async function POST(request: NextRequest) {
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const serviceClient = createServiceClient()
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    // Delete old API logs
    const { error: apiError } = await serviceClient
      .from('api_logs')
      .delete()
      .lt('created_at', thirtyDaysAgo.toISOString())

    // Delete old cron job logs
    const { error: cronError } = await serviceClient
      .from('cron_job_log')
      .delete()
      .lt('created_at', thirtyDaysAgo.toISOString())

    return NextResponse.json({ 
      success: true, 
      message: 'Old logs cleaned',
      errors: { api: apiError?.message, cron: cronError?.message }
    })
  } catch (error) {
    console.error('Clean logs cron error:', error)
    return NextResponse.json({ success: false, error: 'Failed to clean logs' }, { status: 500 })
  }
}
