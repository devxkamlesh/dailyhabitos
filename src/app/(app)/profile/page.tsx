import { redirect } from 'next/navigation'
import { ProfilePageClient } from '@/components/features/profile'
import { getCurrentUser } from '@/lib/auth/server'

export const metadata = { title: 'Profile' }

export default async function ProfilePage() {
  const user = await getCurrentUser()
  if (!user) redirect('/auth/expired?next=/profile')
  return <ProfilePageClient user={user} />
}
