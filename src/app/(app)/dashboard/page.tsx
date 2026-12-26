import { Dashboard } from '@/components/features/dashboard/Dashboard'
import { getCurrentUser } from '@/lib/auth/server'
import { dayIn } from '@/lib/habits/day'
import { loadEntry } from '@/lib/journal/store'

export const metadata = { title: 'Dashboard' }

export default async function DashboardPage() {
  const user = await getCurrentUser()
  // The layout sends everyone else to the log in page.
  if (!user) return null
  const hour = Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: user.timeZone }).format(new Date()))
  return <Dashboard name={user.fullName} hour={hour} entry={await loadEntry(user.id, dayIn(user.timeZone))} />
}
