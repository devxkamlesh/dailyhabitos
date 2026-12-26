import type { Metadata } from 'next'
import { AdminShell } from '@/components/admin/AdminShell'
import { openMessages } from '@/lib/admin/messages'
import { adminPage } from '@/lib/admin/page'
import { may } from '@/lib/admin/roles'

export const metadata: Metadata = { title: { default: 'Admin', template: '%s | Habitos admin' }, robots: { index: false } }

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { admin, user } = await adminPage('overview')
  return <AdminShell role={admin.role} name={user.fullName} open={may(admin.role, 'messages') ? await openMessages() : 0}>{children}</AdminShell>
}
