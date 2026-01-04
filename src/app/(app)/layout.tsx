import { AppShell } from '@/components/layout/AppShell'
import { HeartbeatProvider } from '@/components/providers/HeartbeatProvider'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <HeartbeatProvider>
      <AppShell>{children}</AppShell>
    </HeartbeatProvider>
  )
}
