import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

// Default cron jobs that should exist in the system
const DEFAULT_CRON_JOBS = [
  {
    name: 'Reset Daily Streaks',
    description: 'Check and reset streaks for users who missed their habits yesterday',
    schedule: '0 0 * * *', // Every day at midnight
    endpoint: '/api/cron/reset-streaks',
  },
  {
    name: 'Send Reminder Notifications',
    description: 'Send push notifications to remind users about their habits',
    schedule: '0 8,12,18 * * *', // 8am, 12pm, 6pm
    endpoint: '/api/cron/send-reminders',
  },
  {
    name: 'Process Subscription Renewals',
    description: 'Check and process subscription renewals and expirations',
    schedule: '0 1 * * *', // Every day at 1am
    endpoint: '/api/cron/process-subscriptions',
  },
  {
    name: 'Clean Old API Logs',
    description: 'Delete API logs older than 30 days to save storage',
    schedule: '0 3 * * 0', // Every Sunday at 3am
    endpoint: '/api/cron/clean-logs',
  },
  {
    name: 'Calculate Weekly Stats',
    description: 'Generate weekly statistics and leaderboards',
    schedule: '0 0 * * 1', // Every Monday at midnight
    endpoint: '/api/cron/weekly-stats',
  },
  {
    name: 'Send Weekly Digest',
    description: 'Send weekly progress digest emails to users',
    schedule: '0 9 * * 1', // Every Monday at 9am
    endpoint: '/api/cron/weekly-digest',
  },
  {
    name: 'Expire Inactive Sessions',
    description: 'Clean up sessions that have been inactive for more than 24 hours',
    schedule: '0 */6 * * *', // Every 6 hours
    endpoint: '/api/cron/expire-sessions',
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
