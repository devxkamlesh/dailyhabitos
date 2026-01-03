import { Suspense } from 'react'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { CalendarPageClient } from '@/components/features/calendar'

// Skeleton component
function CalendarSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-8 w-32 bg-surface rounded-lg animate-pulse" />
          <div className="h-4 w-48 bg-surface rounded-lg animate-pulse" />
        </div>
        <div className="flex gap-2">
          <div className="h-10 w-10 bg-surface rounded-lg animate-pulse" />
          <div className="h-10 w-32 bg-surface rounded-lg animate-pulse" />
          <div className="h-10 w-10 bg-surface rounded-lg animate-pulse" />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="h-4 w-20 bg-surface rounded animate-pulse" />
              <div className="h-8 w-8 bg-surface rounded-lg animate-pulse" />
            </div>
            <div className="h-8 w-16 bg-surface rounded animate-pulse mb-1" />
            <div className="h-3 w-24 bg-surface rounded animate-pulse" />
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="h-7 w-40 bg-surface rounded-lg animate-pulse" />
          <div className="flex gap-2">
            <div className="h-9 w-9 bg-surface rounded-lg animate-pulse" />
            <div className="h-9 w-9 bg-surface rounded-lg animate-pulse" />
          </div>
        </div>
        
        <div className="grid grid-cols-7 gap-2 mb-4">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, i) => (
            <div key={i} className="text-center">
              <div className="h-6 w-full bg-surface rounded-lg animate-pulse" />
            </div>
          ))}
        </div>
        
        <div className="grid grid-cols-7 gap-2">
          {[...Array(35)].map((_, i) => (
            <div key={i} className="aspect-square rounded-xl border border-border bg-surface p-3" />
          ))}
        </div>
      </div>
    </div>
  )
}

// Server-side data fetching
async function getCalendarData() {
  const cookieStore = await cookies()
  
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll() {},
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  const startOfMonth = new Date(year, month, 1).toISOString().split('T')[0]
  const endOfMonth = new Date(year, month + 1, 0).toISOString().split('T')[0]

  // V2: Parallel data fetching
  const [habitsResult, allHabitsResult, logsResult] = await Promise.all([
    // Active habits for syncing
    supabase
      .from('habit')
      .select('id, name, icon, is_active, start_time, reminder_time, description')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .eq('is_deleted', false),
    
    // All non-deleted habits for stats
    supabase
      .from('habit')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('is_deleted', false),
    
    supabase
      .from('habit_completion')
      .select('completion_date, habit_id, value')
      .eq('user_id', user.id)
      .gte('completion_date', startOfMonth)
      .lte('completion_date', endOfMonth)
  ])

  // Log any errors for debugging
  if (habitsResult.error) {
    console.error('Calendar habits query error:', habitsResult.error)
  }
  if (logsResult.error) {
    console.error('Calendar logs query error:', logsResult.error)
  }

  const habits = habitsResult.data || []
  const logs = logsResult.data || []
  // Use active habits count, or fall back to all habits count
  const totalHabits = habits.length > 0 ? habits.length : (allHabitsResult.count || 0)

  // Build calendar data - V2: all records in habit_completion are completions
  const calendarData: Record<string, { completed: number; total: number; completionRate: number; isPerfectDay: boolean }> = {}
  
  logs.forEach((log: any) => {
    const date = log.completion_date
    if (!calendarData[date]) {
      calendarData[date] = { completed: 0, total: totalHabits, completionRate: 0, isPerfectDay: false }
    }
    // V2: existence in habit_completion = completed
    calendarData[date].completed++
  })

  // Calculate completion rates
  Object.keys(calendarData).forEach((date) => {
    const data = calendarData[date]
    data.completionRate = data.total > 0 ? Math.round((data.completed / data.total) * 100) : 0
    data.isPerfectDay = data.total > 0 && data.completed === data.total
  })

  // Calculate stats
  const totalDays = Object.keys(calendarData).length
  const completedDays = Object.values(calendarData).filter(d => d.completed > 0).length
  const perfectDays = Object.values(calendarData).filter(d => d.isPerfectDay).length
  const averageCompletion = totalDays > 0 
    ? Math.round(Object.values(calendarData).reduce((sum, d) => sum + d.completionRate, 0) / totalDays)
    : 0

  return {
    year,
    month,
    calendarData,
    habits,
    stats: { 
      totalHabits: totalHabits, // Add total habits count
      totalDays, 
      completedDays, 
      perfectDays, 
      averageCompletion 
    },
  }
}

export default async function CalendarPage() {
  const data = await getCalendarData()

  if (!data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-foreground-muted">Please log in to view your calendar</p>
      </div>
    )
  }

  return (
    <Suspense fallback={<CalendarSkeleton />}>
      <CalendarPageClient initialData={data} />
    </Suspense>
  )
}
