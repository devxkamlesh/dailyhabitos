import { InsightsPage } from '@/components/features/insights/InsightsPage'
import { getCurrentUser } from '@/lib/auth/server'
import { loadFocusDays } from '@/lib/focus/store'
import { addDays, dayIn } from '@/lib/habits/day'
import { firstDayShown } from '@/lib/habits/insights'
import { loadMoods } from '@/lib/journal/store'

export const metadata = { title: 'Insights' }

export default async function Page() {
  const user = await getCurrentUser()
  // The layout sends everyone else to the log in page.
  if (!user) return null
  // A day more, for a page that is open while the month changes.
  const from = addDays(firstDayShown(dayIn(user.timeZone)), -1)
  const [focus, moods] = await Promise.all([loadFocusDays(user.id, from), loadMoods(user.id, from)])
  return <InsightsPage focus={focus} moods={moods} />
}
