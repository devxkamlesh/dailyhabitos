import { JournalPage } from '@/components/features/journal/JournalPage'
import { getCurrentUser } from '@/lib/auth/server'
import { dayIn, isDay } from '@/lib/habits/day'
import { loadEntry, loadOverview, searchEntries } from '@/lib/journal/store'

export const metadata = { title: 'Journal' }

export default async function Page({ searchParams }: { searchParams: Promise<{ day?: string | string[] }> }) {
  const user = await getCurrentUser()
  // The layout sends everyone else to the log in page.
  if (!user) return null
  const { day } = await searchParams
  const today = dayIn(user.timeZone)
  const [entry, overview, past] = await Promise.all([
    loadEntry(user.id, isDay(day) && day <= today ? day : today), loadOverview(user.id), searchEntries(user.id, {}),
  ])
  return <JournalPage key={user.id} accountId={user.id} first={entry} overview={overview} past={past} />
}
