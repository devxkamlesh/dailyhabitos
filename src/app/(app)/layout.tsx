import { AppShell } from '@/components/layout/AppShell'
import { HeartbeatProvider } from '@/components/providers/HeartbeatProvider'
import { AppLayoutClient } from '@/components/layout/AppLayoutClient'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <HeartbeatProvider>
      <AppShell>
        <AppLayoutClient>{children}</AppLayoutClient>
      </AppShell>
    </HeartbeatProvider>
  )
}
