'use client'

import { useEffect, useState } from 'react'
import { Monitor, Smartphone, Tablet, Globe, Trash2, LogOut, RefreshCw } from 'lucide-react'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'

interface Session {
  id: string
  device_name: string | null
  device_type: string | null
  browser: string | null
  location: string | null
  last_active: string
  is_current: boolean
}

interface SessionManagementProps {
  sessions: Session[]
  onFetchSessions: () => Promise<void>
  onRevokeSession: (sessionId: string) => Promise<boolean>
  onRevokeAll: () => Promise<boolean>
}

export function SessionManagement({
  sessions,
  onFetchSessions,
  onRevokeSession,
  onRevokeAll,
}: SessionManagementProps) {
  const [loading, setLoading] = useState(false)
  const [revoking, setRevoking] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    onFetchSessions().finally(() => setLoading(false))
  }, [onFetchSessions])

  const getDeviceIcon = (type: string | null) => {
    switch (type) {
      case 'mobile': return Smartphone
      case 'tablet': return Tablet
      default: return Monitor
    }
  }

  const handleRevoke = async (sessionId: string) => {
    setRevoking(sessionId)
    await onRevokeSession(sessionId)
    setRevoking(null)
  }

  const handleRevokeAll = async () => {
    if (confirm('Log out of all other devices?')) {
      setRevoking('all')
      await onRevokeAll()
      setRevoking(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10">
            <Monitor className="h-5 w-5 text-cyan-500" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-foreground">Active Sessions</h3>
            <p className="text-xs text-foreground-muted">Manage logged-in devices</p>
          </div>
        </div>
        {sessions.length > 1 && (
          <button
            onClick={handleRevokeAll}
            disabled={revoking === 'all'}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-500 hover:bg-red-500/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            Log out all
          </button>
        )}
      </div>

      <div className="rounded-xl border border-border overflow-hidden">
        {loading ? (
          <div className="flex justify-center p-8"><LoadingSpinner /></div>
        ) : sessions.length === 0 ? (
          <div className="p-8 text-center">
            <Monitor className="h-10 w-10 mx-auto text-foreground-muted/50 mb-2" />
            <p className="text-sm text-foreground-muted">No active sessions</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {sessions.map((session) => {
              const DeviceIcon = getDeviceIcon(session.device_type)
              return (
                <div key={session.id} className="flex items-center justify-between p-4 bg-surface/50">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${session.is_current ? 'bg-green-500/10' : 'bg-foreground-muted/10'}`}>
                      <DeviceIcon className={`h-5 w-5 ${session.is_current ? 'text-green-500' : 'text-foreground-muted'}`} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-foreground">{session.device_name || session.browser || 'Unknown'}</p>
                        {session.is_current && <span className="rounded-full bg-green-500/20 px-2 py-0.5 text-[10px] font-medium text-green-500">Current</span>}
                      </div>
                      <p className="text-xs text-foreground-muted">{new Date(session.last_active).toLocaleString()}</p>
                    </div>
                  </div>
                  {!session.is_current && (
                    <button onClick={() => handleRevoke(session.id)} disabled={revoking === session.id} className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg">
                      {revoking === session.id ? <LoadingSpinner size="sm" /> : <Trash2 className="h-4 w-4" />}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
