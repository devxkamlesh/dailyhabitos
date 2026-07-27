import { createClient as createUserClient, getServiceClient } from '@/lib/db/server'
import { redirect } from 'next/navigation'
import { AdminShell } from '@/components/admin/AdminShell'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Resolves the user from the self-hosted session cookie. Building a client
  // inline here read the old Supabase auth cookie, which no longer exists.
  const supabase = await createUserClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login?redirect=/admin')

  // Check admin using service client (bypasses RLS)
  const serviceClient = getServiceClient()

  const { data: adminRole } = await serviceClient
    .from('user_admin_role')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()

  if (!adminRole) redirect('/dashboard?error=admin_required')

  return <AdminShell>{children}</AdminShell>
}
