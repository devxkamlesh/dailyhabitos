import { redirect } from 'next/navigation'
import { AdminShell } from '@/components/admin/AdminShell'
import { getCurrentUser } from '@/lib/auth/server'
import { hasTwoStep } from '@/lib/auth/two-step'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()
  if (!user) redirect('/auth/expired?next=/admin')
  if (!user.isAdmin) redirect('/dashboard')
  // Admins can see other people's data, so a password alone is not enough.
  if (!(await hasTwoStep(user.id))) redirect('/settings?section=security')

  return <AdminShell>{children}</AdminShell>
}
