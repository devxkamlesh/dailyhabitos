import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

// Default cron jobs — must match REAL routes under /api/cron/*
const DEFAULT_CRON_JOBS = [
  {
    name: 'Reset Daily Streaks',
    description: 'Zero out streaks for users who missed yesterday',
    schedule: '0 0 * * *', // Every day at midnight
    endpoint: '/api/cron/reset-streaks',
  },
  {
    name: 'Habit Reminders',
    description: 'Send push reminders for habits due now',
    schedule: '*/5 * * * *', // Every 5 minutes
    endpoint: '/api/cron/habit-reminders',
  },
  {
    name: 'Streak Alerts',
    description: 'Warn users whose streaks are at risk today',
    schedule: '0 19 * * *', // 7pm daily
    endpoint: '/api/cron/streak-alerts',
  },
  {
    name: 'Process Subscription Renewals',
    description: 'Process subscription renewals and expirations',
    schedule: '0 1 * * *', // Every day at 1am
    endpoint: '/api/cron/process-subscriptions',
  },
  {
    name: 'Plan Expiry Notifications',
    description: 'Notify users whose plans expire soon',
    schedule: '0 2 * * *', // Every day at 2am
    endpoint: '/api/cron/plan-expiry-notifications',
  },
  {
    name: 'Process Notification Queue',
    description: 'Send queued push/email notifications',
    schedule: '*/5 * * * *', // Every 5 minutes
    endpoint: '/api/cron/process-notifications',
  },
  {
    name: 'Process Account Deletions',
    description: 'Execute scheduled GDPR account deletions',
    schedule: '0 4 * * *', // Every day at 4am
    endpoint: '/api/cron/process-deletions',
  },
  {
    name: 'Clean Old API Logs',
    description: 'Delete API logs older than 30 days',
    schedule: '0 3 * * 0', // Every Sunday at 3am
    endpoint: '/api/cron/clean-logs',
  },
  {
    name: 'Cleanup Stale Orders',
    description: 'Expire unpaid orders past their window',
    schedule: '0 */6 * * *', // Every 6 hours
    endpoint: '/api/cron/cleanup-orders',
  },
  {
    name: 'Calculate Weekly Stats',
    description: 'Generate weekly statistics and leaderboards',
    schedule: '0 0 * * 1', // Every Monday at midnight
    endpoint: '/api/cron/weekly-stats',
  },
  {
    name: 'Send Weekly Summary',
    description: 'Send weekly progress summary emails',
    schedule: '0 9 * * 1', // Every Monday at 9am
    endpoint: '/api/cron/weekly-summary',
  },
  {
    name: 'Award Daily Login Bonus',
    description: 'Award coins to users who logged in today',
    schedule: '59 23 * * *', // Every day at 11:59pm
    endpoint: '/api/cron/daily-bonus',
  },
]

export async function GET() {
  try {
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

    // Try to fetch from database
    const { data: jobs, error } = await serviceClient
      .from('cron_job')
      .select('*')
      .order('name', { ascending: true })

    if (error) {
      // Table doesn't exist yet, return default jobs
      console.log('Cron jobs table not found, returning defaults')
      const defaultJobs = DEFAULT_CRON_JOBS.map((job, i) => ({
        id: `default-${i}`,
        ...job,
        status: 'active',
        last_run: null,
        next_run: getNextRun(job.schedule),
        last_status: null,
        last_duration: null,
        error_count: 0,
        created_at: new Date().toISOString(),
      }))
      return NextResponse.json({ success: true, data: defaultJobs })
    }

    // If no jobs in DB, seed with defaults
    if (!jobs || jobs.length === 0) {
      const defaultJobs = DEFAULT_CRON_JOBS.map((job, i) => ({
        id: `default-${i}`,
        ...job,
        status: 'active',
        last_run: null,
        next_run: getNextRun(job.schedule),
        last_status: null,
        last_duration: null,
        error_count: 0,
        created_at: new Date().toISOString(),
      }))
      return NextResponse.json({ success: true, data: defaultJobs })
    }

    return NextResponse.json({ success: true, data: jobs })
  } catch (error) {
    console.error('Cron jobs error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch cron jobs' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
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

    const body = await request.json()
    const { name, description, schedule, endpoint } = body

    const { data: job, error } = await serviceClient
      .from('cron_job')
      .insert({
        name,
        description,
        schedule,
        endpoint,
        status: 'active',
        next_run: getNextRun(schedule),
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 })
    }

    return NextResponse.json({ success: true, data: job })
  } catch (error) {
    console.error('Create cron job error:', error)
    return NextResponse.json({ success: false, error: 'Failed to create cron job' }, { status: 500 })
  }
}

// Helper to calculate next run time from cron expression
function getNextRun(schedule: string): string {
  // Simple implementation - just return next hour for now
  // In production, use a proper cron parser library
  const now = new Date()
  const parts = schedule.split(' ')
  
  if (parts.length !== 5) return new Date(now.getTime() + 3600000).toISOString()
  
  const [minute, hour] = parts
  const nextRun = new Date(now)
  
  if (hour !== '*') {
    const hours = hour.split(',').map(Number)
    const currentHour = now.getHours()
    const nextHour = hours.find(h => h > currentHour) || hours[0]
    nextRun.setHours(nextHour, minute === '*' ? 0 : parseInt(minute), 0, 0)
    if (nextHour <= currentHour) nextRun.setDate(nextRun.getDate() + 1)
  } else if (minute !== '*') {
    nextRun.setMinutes(parseInt(minute), 0, 0)
    if (parseInt(minute) <= now.getMinutes()) nextRun.setHours(nextRun.getHours() + 1)
  } else {
    nextRun.setTime(now.getTime() + 3600000)
  }
  
  return nextRun.toISOString()
}
