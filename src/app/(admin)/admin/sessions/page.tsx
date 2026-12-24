'use client'

import { useState } from 'react'
import type { ActiveSession } from '@/lib/auth/service'
import { describeBrowser } from '@/lib/describe-browser'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Search } from 'lucide-react'

export default function AdminSessionsPage() {
  const [userId, setUserId] = useState('')
  const [sessions, setSessions] = useState<ActiveSession[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = async (method: 'GET' | 'DELETE') => {
    const result = await fetch(`/api/admin/sessions?userId=${encodeURIComponent(userId.trim())}`, { method })
      .then((response) => response.json())
      .catch(() => ({ success: false, error: 'Could not reach the server' }))
    setSessions(result.success ? result.data.sessions : null)
    setError(result.success ? null : result.error)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground mb-2">Session Management</h1>
        <p className="text-foreground-muted">
          See where somebody is logged in, and log them out. Owners only.
        </p>
      </div>

      {/* Search Card */}
      <Card>
        <CardHeader>
          <CardTitle>Search User Sessions</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={(event) => { event.preventDefault(); void load('GET') }} className="flex gap-3">
            <Input
              placeholder="Enter User ID (UUID)"
              value={userId}
              onChange={(e) => { setUserId(e.target.value); setSessions(null) }}
              className="flex-1"
            />
            <Button type="submit" disabled={!userId}>
              <Search size={16} className="mr-2" />
              Search
            </Button>
          </form>
          <p className="text-xs text-foreground-muted mt-2">
            User IDs are on the Users page.
          </p>
        </CardContent>
      </Card>

      {error && <p role="alert" className="text-sm text-accent-error">{error}</p>}
      {sessions && (
        <Card>
          <CardContent className="space-y-4 py-6">
            {sessions.length === 0 && <p className="text-foreground-muted">Not logged in anywhere.</p>}
            {sessions.map((session) => (
              <div key={session.id} className="border-b border-border pb-3 text-sm last:border-0">
                <p className="font-medium text-foreground">{describeBrowser(session.userAgent).name}</p>
                <p className="text-foreground-muted">{session.ip ?? 'No address'}, last used {new Date(session.lastSeenAt).toLocaleString('en-GB')}</p>
              </div>
            ))}
            {sessions.length > 0 && <Button onClick={() => load('DELETE')}>Log out everywhere</Button>}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
