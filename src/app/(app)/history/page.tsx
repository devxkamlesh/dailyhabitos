import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { HistoryPageClient } from '@/components/features/history/HistoryPageClient'

async function getHistoryData() {
  const cookieStore = await cookies()
  
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll() {},
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // Get last 7 days
  const today = new Date()
  const sevenDaysAgo = new Date(today)
  sevenDaysAgo.setDate(today.getDate() - 6)
  const startDate = sevenDaysAgo.toISOString().split('T')[0]
  const endDate = today.toISOString().split('T')[0]

  // V2: Get all active habits
  const { data: habits } = await supabase
    .from('habit')
    .select('id, name, type, target_value, target_unit, category, icon, color, requires_focus')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .eq('is_deleted', false)
    .order('sort_order', { ascending: true })

  // V2: Get habit completions for last 7 days
  const { data: habitLogs } = await supabase
    .from('habit_completion')
    .select('id, habit_id, completion_date, value, notes, completed_at')
    .eq('user_id', user.id)
    .gte('completion_date', startDate)
    .lte('completion_date', endDate)
    .order('completion_date', { ascending: false })

  // V2: Get focus sessions for last 7 days
  const { data: focusSessions } = await supabase
    .from('focus_session')
    .select('id, habit_id, duration_minutes, started_at, completed_at, status')
    .eq('user_id', user.id)
    .gte('started_at', `${startDate}T00:00:00`)
    .lte('started_at', `${endDate}T23:59:59`)
    .order('started_at', { ascending: false })

  // V2: Transform habit logs to include completed: true (all records are completions)
  const transformedLogs = (habitLogs || []).map((log: any) => ({
    ...log,
    date: log.completion_date,
    completed: true,
  }))

  // V2: Transform focus sessions to match expected format
  const transformedSessions = (focusSessions || []).map((session: any) => ({
    ...session,
    duration: session.duration_minutes,
  }))

  return {
    habits: habits || [],
    habitLogs: transformedLogs,
    focusSessions: transformedSessions,
    dateRange: { start: startDate, end: endDate },
  }
}

export default async function HistoryPage() {
  const data = await getHistoryData()

  if (!data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-foreground-muted">Please log in to view your history</p>
      </div>
    )
  }

  return <HistoryPageClient {...data} />
}
