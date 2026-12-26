'use client'

import { AccountNotices } from '@/components/layout/AccountNotices'
import { SyncNotice } from '@/components/layout/SyncNotice'
import { Sidebar } from '@/components/layout/Sidebar'
import { Header } from '@/components/layout/Header'
import { MobileBottomNav } from '@/components/layout/MobileBottomNav'
import { FeedbackProvider } from '@/components/features/feedback/Feedback'
import { CommandPalette } from '@/components/shared/CommandPalette'

interface AppShellProps {
  children: React.ReactNode
}

export function AppShell({ children }: AppShellProps) {
  return (
    <FeedbackProvider>
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        <SyncNotice />
        <AccountNotices />
        {/* `relative` holds the texts for screen readers inside. Otherwise they make the page around this longer, with nothing in it. */}
        <main className="relative flex-1 overflow-y-auto bg-background p-4 md:p-6 pb-20 lg:pb-6">{children}</main>
      </div>
      <MobileBottomNav />
      <CommandPalette />
    </div>
    </FeedbackProvider>
  )
}
