'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'
import { Monitor, Smartphone, Tablet, MapPin, Clock, Shield } from 'lucide-react'

interface Session {
  id: string
  user_id: string
  created_at: string
  updated_at: string
  ip_address?: string
  user_agent?: string
  is_current?: boolean
}

interface SessionManagementCardProps {
  userId?: string // If provided, shows sessions for specific user (admin view)
  showUserInfo?: boolean // Show user info in admin view
}

export function SessionManagementCard({ userId, showUserInfo = false }: SessionManagementCardProps) {
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [revoking, setRevoking] = useState<string | null>(null)

  useEffect(() => {
    fetchSessions()
  }, [userId])

  const fetchSessions = async () => {
    setLoading(true)
    setError('')

    try {
      const url = userId 
        ? `/api/admin/sessions?userId=${userId}`
        : '/api/settings/sessions'
      
      const response = await fetch(url)
      const result = await response.json()

      if (result.success && result.data) {
        setSessions(result.data.sessions || [])
      } else {
        setError(result.error || 'Failed to load sessions')
      }
    } catch (err) {
      setError('Network error')
    } finally {
      setLoading(false)
    }
  }

  const revokeSession = async (sessionId: string) => {
    setRevoking(sessionId)
    setError('')

    try {
      const url = userId
        ? `/api/admin/sessions/revoke`
        : '/api/settings/sessions/revoke'
      
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, userId }),
      })

      const result = await response.json()

      if (result.success) {
        setSessions(prev => prev.filter(s => s.id !== sessionId))
      } else {
        setError(result.error || 'Failed to revoke session')
      }
    } catch (err) {
      setError('Network error')
    } finally {
      setRevoking(null)
    }
  }

  const revokeAllSessions = async () => {
    if (!confirm('Are you sure you want to log out all other devices? You will remain logged in on this device.')) {
      return
    }

    setLoading(true)
    setError('')

    try {
      const url = userId
        ? `/api/admin/sessions/revoke-all`
        : '/api/settings/sessions/revoke-all'
      
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      })

      const result = await response.json()

      if (result.success) {
        fetchSessions()
      } else {
        setError(result.error || 'Failed to revoke sessions')
      }
    } catch (err) {
      setError('Network error')
    } finally {
      setLoading(false)
    }
  }

  const getDeviceIcon = (userAgent?: string) => {
    if (!userAgent) return Monitor
    const ua = userAgent.toLowerCase()
    if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone')) {
      return Smartphone
    }
    if (ua.includes('tablet') || ua.includes('ipad')) {
      return Tablet
    }
    return Monitor
  }

  const getDeviceInfo = (userAgent?: string) => {
    if (!userAgent) return { device: 'Unknown Device', browser: 'Unknown Browser' }
    
    let device = 'Desktop'
    let browser = 'Unknown'

    // Device detection
    if (userAgent.includes('Mobile') || userAgent.includes('Android') || userAgent.includes('iPhone')) {
      device = 'Mobile'
    } else if (userAgent.includes('Tablet') || userAgent.includes('iPad')) {
      device = 'Tablet'
    }

    // Browser detection
    if (userAgent.includes('Chrome')) browser = 'Chrome'
    else if (userAgent.includes('Firefox')) browser = 'Firefox'
    else if (userAgent.includes('Safari')) browser = 'Safari'
    else if (userAgent.includes('Edge')) browser = 'Edge'

    return { device, browser }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    if (days < 7) return `${days}d ago`
    return date.toLocaleDateString()
  }

  if (loading && sessions.length === 0) {
    return (
      <Card>
        <CardContent className="flex justify-center py-8">
          <LoadingSpinner />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Active Sessions</CardTitle>
          {sessions.length > 1 && (
            <Button
              variant="outline"
              size="sm"
              onClick={revokeAllSessions}
              disabled={loading}
            >
              Log Out All Other Devices
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}

        {sessions.length === 0 ? (
          <div className="text-center py-8">
            <Shield className="mx-auto h-12 w-12 text-foreground-muted mb-3" />
            <p className="text-foreground-muted">No active sessions found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {sessions.map((session) => {
              const { device, browser } = getDeviceInfo(session.user_agent)
              const DeviceIcon = getDeviceIcon(session.user_agent)
              const isCurrent = session.is_current

              return (
                <div
                  key={session.id}
                  className={`flex items-start gap-4 p-4 rounded-lg border ${
                    isCurrent
                      ? 'bg-primary/5 border-primary/20'
                      : 'bg-surface border-border'
                  }`}
                >
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                    isCurrent ? 'bg-primary text-white' : 'bg-background text-foreground-muted'
                  }`}>
                    <DeviceIcon size={20} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-semibold text-foreground">
                        {device} • {browser}
                      </p>
                      {isCurrent && (
                        <span className="px-2 py-0.5 bg-primary text-white text-xs rounded-full">
                          Current
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-foreground-muted">
                      {session.ip_address && (
                        <div className="flex items-center gap-1">
                          <MapPin size={12} />
                          <span>{session.ip_address}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1">
                        <Clock size={12} />
                        <span>Last active {formatDate(session.updated_at)}</span>
                      </div>
                    </div>
                  </div>

                  {!isCurrent && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => revokeSession(session.id)}
                      disabled={revoking === session.id}
                    >
                      {revoking === session.id ? <LoadingSpinner /> : 'Log Out'}
                    </Button>
                  )}
                </div>
              )
            })}
          </div>
        )}

        <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 mt-4">
          <p className="text-foreground-muted text-xs">
            💡 <strong>Security Tip:</strong> If you see a session you don't recognize, log it out immediately and change your password.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
