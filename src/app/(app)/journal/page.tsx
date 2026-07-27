import { Suspense } from 'react'
import { createClient } from '@/lib/db/server'
import { JournalPageClient } from '@/components/features/journal'
import { JournalPageSkeleton } from '@/components/features/journal/JournalPageSkeleton'

// Server-side data fetching
async function getJournalData() {
  // Goes through lib/db/server, which resolves the user from the self-hosted
  // session cookie. Building a client inline here read the Supabase auth cookie,
  // which no longer exists, so `user` was always null and the page rendered
  // "Please log in" for a signed-in user.
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const today = new Date().toISOString().split('T')[0]

  // V2: Fetch today's entry, stats, user streak, and habits in parallel
  const [entryResult, statsResult, streakResult, habitsResult, logsResult] = await Promise.all([
    supabase
      .from('journal_entry')
      .select('*')
      .eq('user_id', user.id)
      .eq('entry_date', today)
      .maybeSingle(),
    supabase.rpc('get_journal_stats', { p_user_id: user.id }),
    supabase
      .from('habit_streak')
      .select('current_streak')
      .eq('user_id', user.id),
    // V2: Get active habits count
    supabase
      .from('habit')
      .select('id', { count: 'exact' })
      .eq('user_id', user.id)
      .eq('is_active', true)
      .eq('is_deleted', false),
    // V2: Get today's completed habits (all records in habit_completion are completions)
    supabase
      .from('habit_completion')
      .select('id', { count: 'exact' })
      .eq('user_id', user.id)
      .eq('completion_date', today),
  ])

  // V2: Calculate max streak from all habit streaks (handles no records case)
  const streaks = streakResult.data || []
  const currentStreak = Math.max(...streaks.map((s: any) => s.current_streak || 0), 0)

  // Merge streak and habits into stats
  const stats = {
    ...statsResult.data,
    current_streak: currentStreak,
    habits_total_today: habitsResult.count || 0,
    habits_completed_today: logsResult.count || 0,
  }

  return {
    entry: entryResult.data,
    stats,
    selectedDate: today,
  }
}

export default async function JournalPage() {
  const data = await getJournalData()

  if (!data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="text-foreground-muted">Please log in to access your journal</p>
      </div>
    )
  }

  return (
    <Suspense fallback={<JournalPageSkeleton />}>
      <JournalPageClient 
        initialEntry={data.entry}
        initialStats={data.stats}
        initialDate={data.selectedDate}
      />
    </Suspense>
  )
}
