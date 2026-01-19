'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Monitor, Clock } from 'lucide-react'

export function SessionManagementPending() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Monitor className="h-5 w-5 text-primary" />
          Session Management
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <Clock className="h-8 w-8 text-primary" />
          </div>
          <h3 className="mb-2 text-lg font-semibold text-foreground">Coming Soon</h3>
          <p className="mb-4 max-w-md text-sm text-foreground-muted">
            Session management features are currently under development. Soon you'll be able to view and manage all your active sessions across different devices.
          </p>
          <div className="rounded-lg bg-primary/10 border border-primary/20 p-4 max-w-md">
            <p className="text-xs text-foreground-muted">
              <strong>What's coming:</strong>
            </p>
            <ul className="mt-2 space-y-1 text-left text-xs text-foreground-muted">
              <li>• View all active sessions</li>
              <li>• See device and location information</li>
              <li>• Remotely log out from other devices</li>
              <li>• Session activity monitoring</li>
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
