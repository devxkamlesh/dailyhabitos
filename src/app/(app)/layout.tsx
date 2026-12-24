import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AppShell } from '@/components/layout/AppShell'
import { AppLayoutClient } from '@/components/layout/AppLayoutClient'
import { RouteErrorBoundary } from '@/components/error/ErrorBoundary'
import { getCurrentUser } from '@/lib/auth/server'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // The middleware only knows that the cookie is ours. This asks the database whether the session still exists.
  if (!(await getCurrentUser())) {
    const path = (await headers()).get('x-habitos-path') ?? '/dashboard'
    redirect(`/auth/expired?next=${encodeURIComponent(path)}`)
  }

  return (
    <RouteErrorBoundary>
      <AppShell>
        <AppLayoutClient>{children}</AppLayoutClient>
      </AppShell>
    </RouteErrorBoundary>
  )
}
