import { AppShell } from '@/components/layout/AppShell'
import { HeartbeatProvider } from '@/components/providers/HeartbeatProvider'
import { AppLayoutClient } from '@/components/layout/AppLayoutClient'
import { OnboardingProvider } from '@/components/features/onboarding/OnboardingProvider'
import { RouteErrorBoundary } from '@/components/error/ErrorBoundary'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <RouteErrorBoundary>
      <HeartbeatProvider>
        <OnboardingProvider>
          <AppShell>
            <AppLayoutClient>{children}</AppLayoutClient>
          </AppShell>
        </OnboardingProvider>
      </HeartbeatProvider>
    </RouteErrorBoundary>
  )
}
