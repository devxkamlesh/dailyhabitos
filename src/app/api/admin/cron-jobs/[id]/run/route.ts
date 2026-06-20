import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const serviceClient = createServiceClient()

    // Check admin
    const { data: role } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()

    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    // Default job endpoints mapping — index must match DEFAULT_CRON_JOBS order
    const DEFAULT_ENDPOINTS: Record<string, string> = {
      'default-0': '/api/cron/reset-streaks',
      'default-1': '/api/cron/habit-reminders',
      'default-2': '/api/cron/streak-alerts',
      'default-3': '/api/cron/process-subscriptions',
      'default-4': '/api/cron/plan-expiry-notifications',
      'default-5': '/api/cron/process-notifications',
      'default-6': '/api/cron/process-deletions',
      'default-7': '/api/cron/clean-logs',
      'default-8': '/api/cron/cleanup-orders',
      'default-9': '/api/cron/weekly-stats',
      'default-10': '/api/cron/weekly-summary',
      'default-11': '/api/cron/daily-bonus',
    }

    // Get the job
    const { data: job } = await serviceClient
      .from('cron_job')
      .select('*')
      .eq('id', id)
      .single()

    // Determine endpoint - from DB or default
    let endpoint = job?.endpoint
    if (!endpoint && id.startsWith('default-')) {
      endpoint = DEFAULT_ENDPOINTS[id]
    }

    if (!endpoint) {
      return NextResponse.json({ 
        success: false, 
        error: 'Job not found or no endpoint configured'
      }, { status: 404 })
    }

    const startTime = Date.now()

    // Update job to running status (if exists in DB)
    if (job) {
      await serviceClient
        .from('cron_job')
        .update({ last_status: 'running' })
        .eq('id', id)
    }

    // Try to call the endpoint
    let success = true
    let errorMessage = null

    try {
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
      const cronSecret = process.env.CRON_SECRET
      
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      }
      
      // Add authorization header if secret is configured
      if (cronSecret) {
        headers['Authorization'] = `Bearer ${cronSecret}`
      }
      
      const res = await fetch(`${baseUrl}${endpoint}`, {
        method: 'POST',
        headers,
        body: JSON.stringify({}),
      })
      if (!res.ok) {
        success = false
        errorMessage = `HTTP ${res.status}`
      }
    } catch (err) {
      success = false
      errorMessage = err instanceof Error ? err.message : 'Unknown error'
    }

    const duration = Date.now() - startTime

    // Update job with results (if exists in DB)
    if (job) {
      await serviceClient
        .from('cron_job')
        .update({
          last_run: new Date().toISOString(),
          last_status: success ? 'success' : 'failed',
          last_duration: duration,
          error_count: success ? 0 : (job.error_count || 0) + 1,
          last_error: errorMessage,
        })
        .eq('id', id)

      // Log the execution
      await serviceClient
        .from('cron_job_log')
        .insert({
          job_id: id,
          status: success ? 'success' : 'failed',
          duration,
          error_message: errorMessage,
          triggered_by: user.id,
        })
    }

    return NextResponse.json({ 
      success: true, 
      data: {
        job_id: id,
        status: success ? 'success' : 'failed',
        duration,
        error: errorMessage,
      }
    })
  } catch (error) {
    console.error('Run cron job error:', error)
    return NextResponse.json({ success: false, error: 'Failed to run cron job' }, { status: 500 })
  }
}
