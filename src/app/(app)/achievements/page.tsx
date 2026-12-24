import { Award, Lock } from 'lucide-react'
import { createClient } from '@/lib/db/server'
import { streakService } from '@/lib/services/streak-service'
import { badgesFor } from '@/lib/badges'

export default async function BadgesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return <p className="py-16 text-center text-foreground-muted">Please log in to see your badges</p>

  const { data: streak } = await streakService.getStreakProgress(user.id)
  const longest = streak?.longestStreak ?? 0
  const badges = badgesFor(longest)

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Badges</h1>
        <p className="text-sm text-foreground-muted">
          {badges.filter((b) => b.earned).length} of {badges.length} earned. Your longest streak is {longest}{' '}
          {longest === 1 ? 'day' : 'days'}.
        </p>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {badges.map((badge) => (
          <li
            key={badge.days}
            className={`rounded-2xl border p-5 ${
              badge.earned ? 'border-accent-success/40 bg-accent-success/5' : 'border-border bg-card'
            }`}
          >
            {badge.earned ? (
              <Award className="h-8 w-8 text-accent-success" aria-hidden />
            ) : (
              <Lock className="h-8 w-8 text-foreground-muted" aria-hidden />
            )}
            <h2 className="mt-3 font-semibold text-foreground">{badge.name}</h2>
            <p className="text-sm text-foreground-muted">
              {badge.earned ? `Earned for a ${badge.days}-day streak` : `${badge.days - longest} more days in a row`}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}
