'use client'

import { useState, useEffect } from 'react'
import { Bell, Mail, Smartphone, Trophy, Flame, Users, Moon, Send, Check, X, AlertCircle } from 'lucide-react'
import { usePushNotifications } from '@/lib/hooks/use-push-notifications'

interface NotificationSettingsProps {
  settings?: {
    habit_reminders: boolean
    streak_warnings: boolean
    friend_activity: boolean
    achievements: boolean
    email_notifications: boolean
    push_notifications: boolean
    quiet_hours_start?: string
    quiet_hours_end?: string
    quiet_hours_enabled?: boolean
  }
  onUpdate: (settings: Record<string, boolean | string | null>) => void
  saving: boolean
}

export function NotificationSettings({ settings, onUpdate, saving }: NotificationSettingsProps) {
  const [mounted, setMounted] = useState(false)
  const [testSending, setTestSending] = useState(false)
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null)
  const [subscribeError, setSubscribeError] = useState<string | null>(null)
  
  const { 
    isSupported, 
    isSubscribed, 
    isLoading: pushLoading, 
    permission, 
    subscribe, 
    unsubscribe 
  } = usePushNotifications()

  useEffect(() => {
    setMounted(true)
  }, [])

  const defaultSettings = {
    habit_reminders: true,
    streak_warnings: true,
    friend_activity: true,
    achievements: true,
    email_notifications: false,
    push_notifications: true,
    quiet_hours_enabled: false,
    quiet_hours_start: '22:00',
    quiet_hours_end: '08:00',
    ...settings,
  }

  const toggleSetting = (key: string) => {
    onUpdate({ ...defaultSettings, [key]: !defaultSettings[key as keyof typeof defaultSettings] })
  }

  const handlePushToggle = async () => {
    setSubscribeError(null)
    if (isSubscribed) {
      await unsubscribe()
      onUpdate({ ...defaultSettings, push_notifications: false })
    } else {
      const success = await subscribe()
      if (success) {
        onUpdate({ ...defaultSettings, push_notifications: true })
      } else {
        setSubscribeError('Failed to enable push notifications')
      }
    }
  }

  const sendTestNotification = async () => {
    setTestSending(true)
    setTestResult(null)
    try {
      const res = await fetch('/api/notifications/test', { method: 'POST' })
      setTestResult(res.ok ? 'success' : 'error')
    } catch {
      setTestResult('error')
    }
    setTestSending(false)
    setTimeout(() => setTestResult(null), 3000)
  }

  const notificationTypes = [
    { key: 'habit_reminders', label: 'Habit Reminders', desc: 'Get reminded at scheduled times', icon: Bell, color: 'text-blue-500 bg-blue-500/10' },
    { key: 'streak_warnings', label: 'Streak Alerts', desc: 'Alert when streak is at risk', icon: Flame, color: 'text-orange-500 bg-orange-500/10' },
    { key: 'achievements', label: 'Achievements', desc: 'New badges & level ups', icon: Trophy, color: 'text-amber-500 bg-amber-500/10' },
    { key: 'friend_activity', label: 'Friend Activity', desc: 'Updates from friends', icon: Users, color: 'text-purple-500 bg-purple-500/10' },
  ]

  return (
    <div className="space-y-6">
      {/* Push Notifications */}
      <div className="space-y-4">
        <h3 className="text-sm font-medium text-foreground">Push Notifications</h3>
        
        {mounted && !isSupported ? (
          <div className="flex items-center gap-3 rounded-xl border border-border bg-surface/50 p-4 text-foreground-muted">
            <AlertCircle size={20} />
            <span className="text-sm">Push notifications not supported in this browser</span>
          </div>
        ) : mounted && permission === 'denied' ? (
          <div className="flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-red-500">
            <X size={20} />
            <span className="text-sm">Notifications blocked. Enable in browser settings.</span>
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-surface/50 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                  isSubscribed ? 'bg-primary/10' : 'bg-foreground-muted/10'
                }`}>
                  <Smartphone className={`h-5 w-5 ${isSubscribed ? 'text-primary' : 'text-foreground-muted'}`} />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Browser Push</p>
                  <p className="text-xs text-foreground-muted">
                    {isSubscribed ? 'Receiving push notifications' : 'Enable browser notifications'}
                  </p>
                </div>
              </div>
              <button
                onClick={handlePushToggle}
                disabled={pushLoading || !mounted}
                className={`relative h-7 w-12 rounded-full transition-all disabled:opacity-50 ${
                  isSubscribed ? 'bg-primary' : 'bg-foreground-muted/30'
                }`}
              >
                <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${
                  isSubscribed ? 'left-6' : 'left-1'
                }`} />
              </button>
            </div>

            {subscribeError && (
              <p className="text-xs text-red-500">{subscribeError}</p>
            )}

            {isSubscribed && (
              <button
                onClick={sendTestNotification}
                disabled={testSending}
                className="flex items-center gap-2 text-xs text-primary hover:underline disabled:opacity-50"
              >
                {testSending ? (
                  <span className="animate-pulse">Sending test...</span>
                ) : testResult === 'success' ? (
                  <>
                    <Check size={14} className="text-green-500" />
                    <span className="text-green-500">Test sent!</span>
                  </>
                ) : testResult === 'error' ? (
                  <>
                    <X size={14} className="text-red-500" />
                    <span className="text-red-500">Failed</span>
                  </>
                ) : (
                  <>
                    <Send size={14} />
                    <span>Send test notification</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Email Notifications */}
      <div className="space-y-4">
        <h3 className="text-sm font-medium text-foreground">Email Notifications</h3>
        <div className="flex items-center justify-between rounded-xl border border-border bg-surface/50 p-4">
          <div className="flex items-center gap-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${
              defaultSettings.email_notifications ? 'bg-green-500/10' : 'bg-foreground-muted/10'
            }`}>
              <Mail className={`h-5 w-5 ${defaultSettings.email_notifications ? 'text-green-500' : 'text-foreground-muted'}`} />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">Email Updates</p>
              <p className="text-xs text-foreground-muted">Weekly summary & important updates</p>
            </div>
          </div>
          <button
            onClick={() => toggleSetting('email_notifications')}
            disabled={saving}
            className={`relative h-7 w-12 rounded-full transition-all disabled:opacity-50 ${
              defaultSettings.email_notifications ? 'bg-green-500' : 'bg-foreground-muted/30'
            }`}
          >
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${
              defaultSettings.email_notifications ? 'left-6' : 'left-1'
            }`} />
          </button>
        </div>
      </div>

      {/* Notification Types */}
      <div className="space-y-4">
        <h3 className="text-sm font-medium text-foreground">Notification Types</h3>
        <div className="space-y-2">
          {notificationTypes.map((type) => {
            const Icon = type.icon
            const isEnabled = defaultSettings[type.key as keyof typeof defaultSettings]

            return (
              <div key={type.key} className="flex items-center justify-between rounded-xl border border-border bg-surface/50 p-4">
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${type.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{type.label}</p>
                    <p className="text-xs text-foreground-muted">{type.desc}</p>
                  </div>
                </div>
                <button
                  onClick={() => toggleSetting(type.key)}
                  disabled={saving}
                  className={`relative h-7 w-12 rounded-full transition-all disabled:opacity-50 ${
                    isEnabled ? 'bg-primary' : 'bg-foreground-muted/30'
                  }`}
                >
                  <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${
                    isEnabled ? 'left-6' : 'left-1'
                  }`} />
                </button>
              </div>
            )
          })}
        </div>
      </div>

      {/* Quiet Hours */}
      <div className="space-y-4">
        <h3 className="text-sm font-medium text-foreground">Quiet Hours</h3>
        <div className="rounded-xl border border-border bg-surface/50 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                defaultSettings.quiet_hours_enabled ? 'bg-indigo-500/10' : 'bg-foreground-muted/10'
              }`}>
                <Moon className={`h-5 w-5 ${defaultSettings.quiet_hours_enabled ? 'text-indigo-500' : 'text-foreground-muted'}`} />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Do Not Disturb</p>
                <p className="text-xs text-foreground-muted">Pause notifications during set times</p>
              </div>
            </div>
            <button
              onClick={() => toggleSetting('quiet_hours_enabled')}
              disabled={saving}
              className={`relative h-7 w-12 rounded-full transition-all disabled:opacity-50 ${
                defaultSettings.quiet_hours_enabled ? 'bg-indigo-500' : 'bg-foreground-muted/30'
              }`}
            >
              <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${
                defaultSettings.quiet_hours_enabled ? 'left-6' : 'left-1'
              }`} />
            </button>
          </div>

          {defaultSettings.quiet_hours_enabled && (
            <div className="flex items-center gap-4 pt-2 border-t border-border/50">
              <div className="flex-1">
                <label className="text-xs text-foreground-muted">From</label>
                <input
                  type="time"
                  value={defaultSettings.quiet_hours_start}
                  onChange={(e) => onUpdate({ ...defaultSettings, quiet_hours_start: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>
              <div className="flex-1">
                <label className="text-xs text-foreground-muted">To</label>
                <input
                  type="time"
                  value={defaultSettings.quiet_hours_end}
                  onChange={(e) => onUpdate({ ...defaultSettings, quiet_hours_end: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
