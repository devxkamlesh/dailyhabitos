import { Suspense } from 'react'
import { TwoFactorManagement } from '@/components/features/settings/TwoFactorManagement'
import { PasswordManagementCard } from '@/components/features/settings/PasswordManagementCard'
import { SessionManagementPending } from '@/components/features/settings/SessionManagementPending'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { Card, CardContent } from '@/components/ui/card'
import { Shield } from 'lucide-react'

export const metadata = {
  title: 'Security Settings | Daily Habit OS',
  description: 'Manage your account security settings including two-factor authentication',
}

export default function SecuritySettingsPage() {
  return (
    <div className="container max-w-4xl mx-auto py-8 px-4">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Shield className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Security Settings</h1>
            <p className="text-sm text-foreground-muted">
              Protect your account with additional security features
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {/* Two-Factor Authentication Section */}
        <Suspense fallback={
          <Card>
            <CardContent className="flex justify-center py-8">
              <LoadingSpinner />
            </CardContent>
          </Card>
        }>
          <TwoFactorManagement />
        </Suspense>

        {/* Password Management Section */}
        <Suspense fallback={
          <Card>
            <CardContent className="flex justify-center py-8">
              <LoadingSpinner />
            </CardContent>
          </Card>
        }>
          <PasswordManagementCard />
        </Suspense>

        {/* Session Management - Coming Soon */}
        <SessionManagementPending />
      </div>
    </div>
  )
}
