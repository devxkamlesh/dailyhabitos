import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AppShell } from '@/components/layout/AppShell'
import { AppLayoutClient } from '@/components/layout/AppLayoutClient'
import { RouteErrorBoundary } from '@/components/error/ErrorBoundary'
import { KnownUser } from '@/components/providers/AuthProvider'
import { FocusProvider } from '@/components/providers/FocusProvider'
import { HabitsProvider } from '@/components/providers/HabitsProvider'
import { getCurrentUser } from '@/lib/auth/server'
import { dayIn } from '@/lib/habits/day'
import { loadHabits } from '@/lib/habits/store'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // The middleware only knows that the cookie is ours. This asks the database whether the session still exists.
  const user = await getCurrentUser()
  if (!user) {
    const path = (await headers()).get('x-habitos-path') ?? '/dashboard'
    redirect(`/auth/expired?next=${encodeURIComponent(path)}`)
  }

  return (
    <RouteErrorBoundary>
      <KnownUser user={user}>
      <HabitsProvider initial={await loadHabits(user.id, dayIn(user.timeZone))} person={{ name: user.fullName, timeZone: user.timeZone }}>
        <FocusProvider>
          <AppShell>
            <AppLayoutClient>{children}</AppLayoutClient>
          </AppShell>
        </FocusProvider>
      </HabitsProvider>
      </KnownUser>
    </RouteErrorBoundary>
  )
}
