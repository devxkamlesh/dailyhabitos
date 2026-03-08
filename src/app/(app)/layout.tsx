import { AppShell } from '@/components/layout/AppShell'
import { HeartbeatProvider } from '@/components/providers/HeartbeatProvider'
import { AppLayoutClient } from '@/components/layout/AppLayoutClient'
import { OnboardingProvider } from '@/components/features/onboarding/OnboardingProvider'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <HeartbeatProvider>
      <OnboardingProvider>
        <AppShell>
          <AppLayoutClient>{children}</AppLayoutClient>
        </AppShell>
      </OnboardingProvider>
    </HeartbeatProvider>
  )
}
