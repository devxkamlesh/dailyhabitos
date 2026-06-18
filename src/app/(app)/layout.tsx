import { AppShell } from '@/components/layout/AppShell'
import { HeartbeatProvider } from '@/components/providers/HeartbeatProvider'
import { AppLayoutClient } from '@/components/layout/AppLayoutClient'
import { RouteErrorBoundary } from '@/components/error/ErrorBoundary'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <RouteErrorBoundary>
      <HeartbeatProvider>
        <AppShell>
          <AppLayoutClient>{children}</AppLayoutClient>
        </AppShell>
      </HeartbeatProvider>
    </RouteErrorBoundary>
  )
}
