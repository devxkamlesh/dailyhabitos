import { Dashboard } from '@/components/features/dashboard/Dashboard'
import { getCurrentUser } from '@/lib/auth/server'

export const metadata = { title: 'Dashboard' }

export default async function DashboardPage() {
  const user = await getCurrentUser()
  return <Dashboard name={user?.fullName ?? ''} />
}
