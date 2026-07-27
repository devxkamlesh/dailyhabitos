'use client'

import { useState } from 'react'
import { api } from '@/lib/api/client'
import { 
  Settings, 
  User, 
  Bell, 
  Shield, 
  Database, 
  Palette,
  Globe,
  Volume2,
  ChevronRight,
  Crown,
  Zap,
  Calendar,
  ExternalLink
} from 'lucide-react'
import Link from 'next/link'
import { UserAvatar } from '@/components/shared/UserAvatar'
import {
  ThemeSettings,
  NotificationSettings,
  TimezoneSettings,
  SoundSettings,
  PasswordChange,
  DataExport,
  SessionManagement,
  AccountDeletion,
} from '@/components/features/settings'

type SettingsSection = 'profile' | 'appearance' | 'notifications' | 'security' | 'data'

interface SettingsPageClientProps {
  initialSettings: any
  initialAccountInfo: any
  initialDeletionRequest: any
  exportFormats: {
    csv: boolean
    json: boolean
  }
}

export function SettingsPageClient({
  initialSettings,
  initialAccountInfo,
  initialDeletionRequest,
  exportFormats,
}: SettingsPageClientProps) {
  const [settings, setSettings] = useState(initialSettings)
  const [accountInfo] = useState(initialAccountInfo)
  const [deletionRequest, setDeletionRequest] = useState(initialDeletionRequest)
  const [sessions, setSessions] = useState<any[]>([])
  const [activeSection, setActiveSection] = useState<SettingsSection>('profile')
  const [saving, setSaving] = useState(false)

  const updateSettings = async (updates: any) => {
    setSaving(true)
    const response = await api.settings.update(updates)
    setSaving(false)
    if (response.success) {
      setSettings((prev: any) => ({ ...prev, ...updates }))
      return true
    }
    return false
  }

  const fetchSessions = async () => {
    const response = await api.settings.getSessions()
    if (response.success && response.data) {
      const data = response.data as { sessions?: any[] }
      setSessions(data.sessions || [])
    }
  }

  const revokeSession = async (sessionId: string) => {
    const response = await api.settings.revokeSession(sessionId)
    if (response.success) {
      setSessions((prev) => prev.filter((s) => s.id !== sessionId))
      return true
    }
    return false
  }

  const revokeAllSessions = async () => {
    const response = await api.settings.revokeAllSessions()
    if (response.success) {
      setSessions([])
      return true
    }
    return false
  }

  const changePassword = async (currentPassword: string, newPassword: string): Promise<{ success: boolean; error?: string }> => {
    // currentPassword was previously accepted and thrown away, which is why the
    // endpoint never verified it. It is now sent and checked server-side.
    const response = await api.settings.changePassword(currentPassword, newPassword, newPassword)
    if (response.success) {
      return { success: true }
    }
    return { success: false, error: response.error || 'Failed to change password' }
  }

  const exportData = async (exportType: 'habits' | 'journal' | 'all', format: 'json' | 'csv'): Promise<object | null> => {
    const response = await api.settings.exportData(exportType, format)
    return response.success && response.data ? response.data : null
  }

  const requestDeletion = async (reason?: string) => {
    const response = await api.settings.requestDeletion(reason)
    if (response.success && response.data) {
      setDeletionRequest(response.data)
      return true
    }
    return false
  }

  const cancelDeletion = async () => {
    const response = await api.settings.cancelDeletion()
    if (response.success) {
      setDeletionRequest(null)
      return true
    }
    return false
  }

  const menuItems = [
    { id: 'profile' as const, label: 'Profile & Account', icon: User, description: 'Your personal information' },
    { id: 'appearance' as const, label: 'Appearance', icon: Palette, description: 'Theme, sounds & display' },
    { id: 'notifications' as const, label: 'Notifications', icon: Bell, description: 'Push, email & alerts' },
    { id: 'security' as const, label: 'Security', icon: Shield, description: 'Password & sessions', link: '/settings/security' },
    { id: 'data' as const, label: 'Data & Privacy', icon: Database, description: 'Export & delete account' },
  ]

  const getPlanBadge = () => {
    switch (accountInfo?.plan) {
      case 'premium':
        return { label: 'Premium', color: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white' }
      case 'pro':
        return { label: 'Pro', color: 'bg-gradient-to-r from-primary to-blue-500 text-white' }
      default:
        return { label: 'Free', color: 'bg-foreground-muted/20 text-foreground-muted' }
    }
  }

  const badge = getPlanBadge()
  const memberSince = accountInfo?.created_at 
    ? new Date(accountInfo.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : ''

  return (
    <div className="animate-fade-in min-h-screen">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5">
            <Settings size={24} className="text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Settings</h1>
            <p className="text-sm text-foreground-muted">Manage your account preferences</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar Navigation */}
        <div className="lg:w-72 flex-shrink-0">
          {/* User Card */}
          <div className="rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-5 mb-4">
            <div className="flex items-center gap-4">
              <div className="relative">
                <UserAvatar
                  userId={accountInfo?.id}
                  email={accountInfo?.email}
                  displayName={accountInfo?.name}
                  avatarConfig={accountInfo?.avatar_config}
                  size={56}
                  showOnline
                  isOnline
                />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="font-semibold text-foreground truncate">{accountInfo?.name || 'User'}</h2>
                <p className="text-xs text-foreground-muted truncate">{accountInfo?.email}</p>
              </div>
            </div>
            
            <div className="mt-4 flex items-center justify-between">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.color}`}>
                {badge.label}
              </span>
              <Link href="/subscription" className="text-xs text-primary hover:underline flex items-center gap-1">
                Upgrade <ExternalLink size={10} />
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 pt-4 border-t border-border/50">
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 text-purple-400">
                  <Crown size={12} />
                  <span className="text-sm font-semibold text-foreground">{accountInfo?.level || 1}</span>
                </div>
                <p className="text-[10px] text-foreground-muted">Level</p>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 text-primary">
                  <Zap size={12} />
                  <span className="text-sm font-semibold text-foreground">{(accountInfo?.total_xp || 0).toLocaleString()}</span>
                </div>
                <p className="text-[10px] text-foreground-muted">XP</p>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center gap-1 text-green-400">
                  <Calendar size={12} />
                  <span className="text-sm font-semibold text-foreground">{memberSince}</span>
                </div>
                <p className="text-[10px] text-foreground-muted">Joined</p>
              </div>
            </div>
          </div>

          {/* Navigation Menu */}
          <nav className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon
              const isActive = activeSection === item.id
              
              // If item has a link, render as Link component
              if (item.link) {
                return (
                  <Link
                    key={item.id}
                    href={item.link}
                    className={`w-full flex items-center gap-3 rounded-xl px-4 py-3 text-left transition-all ${
                      isActive
                        ? 'bg-primary/10 border border-primary/20'
                        : 'hover:bg-surface border border-transparent'
                    }`}
                  >
                    <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                      isActive ? 'bg-primary text-white' : 'bg-surface text-foreground-muted'
                    }`}>
                      <Icon size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${isActive ? 'text-primary' : 'text-foreground'}`}>
                        {item.label}
                      </p>
                      <p className="text-xs text-foreground-muted truncate">{item.description}</p>
                    </div>
                    <ChevronRight size={16} className={`${isActive ? 'text-primary' : 'text-foreground-muted/50'}`} />
                  </Link>
                )
              }
              
              // Otherwise render as button
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveSection(item.id)}
                  className={`w-full flex items-center gap-3 rounded-xl px-4 py-3 text-left transition-all ${
                    isActive
                      ? 'bg-primary/10 border border-primary/20'
                      : 'hover:bg-surface border border-transparent'
                  }`}
                >
                  <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                    isActive ? 'bg-primary text-white' : 'bg-surface text-foreground-muted'
                  }`}>
                    <Icon size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${isActive ? 'text-primary' : 'text-foreground'}`}>
                      {item.label}
                    </p>
                    <p className="text-xs text-foreground-muted truncate">{item.description}</p>
                  </div>
                  <ChevronRight size={16} className={`${isActive ? 'text-primary' : 'text-foreground-muted/50'}`} />
                </button>
              )
            })}
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1 min-w-0">
          <div className="rounded-2xl border border-border bg-card p-6">
            {/* Section Header */}
            <div className="mb-6 pb-4 border-b border-border">
              <h2 className="text-lg font-semibold text-foreground">
                {menuItems.find(m => m.id === activeSection)?.label}
              </h2>
              <p className="text-sm text-foreground-muted">
                {menuItems.find(m => m.id === activeSection)?.description}
              </p>
            </div>

            {/* Content */}
            <div className="space-y-6">
              {activeSection === 'profile' && (
                <ProfileSection accountInfo={accountInfo} />
              )}

              {activeSection === 'appearance' && (
                <>
                  <ThemeSettings
                    theme={settings?.theme || 'system'}
                    onUpdate={(theme: string) => updateSettings({ theme })}
                    saving={saving}
                  />
                  <TimezoneSettings
                    timezone={settings?.timezone || 'UTC'}
                    onUpdate={(timezone: string) => updateSettings({ timezone })}
                    saving={saving}
                  />
                  <SoundSettings
                    enabled={settings?.sound_effects ?? true}
                    onUpdate={(sound_effects: boolean) => updateSettings({ sound_effects })}
                    saving={saving}
                  />
                </>
              )}

              {activeSection === 'notifications' && (
                <NotificationSettings
                  settings={settings?.notification_settings}
                  onUpdate={(notification_settings) => updateSettings({ notification_settings: notification_settings as any })}
                  saving={saving}
                />
              )}

              {activeSection === 'security' && (
                <>
                  <PasswordChange onChangePassword={changePassword} saving={saving} />
                  <SessionManagement
                    sessions={sessions}
                    onFetchSessions={fetchSessions}
                    onRevokeSession={revokeSession}
                    onRevokeAll={revokeAllSessions}
                  />
                </>
              )}

              {activeSection === 'data' && (
                <>
                  <DataExport
                    availableFormats={exportFormats}
                    onExport={exportData}
                  />
                  <AccountDeletion
                    deletionRequest={deletionRequest}
                    onRequestDeletion={requestDeletion}
                    onCancelDeletion={cancelDeletion}
                  />
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Profile Section Component
function ProfileSection({ accountInfo }: { accountInfo: any }) {
  return (
    <div className="space-y-4">
      {/* Edit Profile Link */}
      <Link
        href="/profile"
        className="flex items-center justify-between rounded-xl border border-border bg-surface/50 p-4 transition-all hover:bg-surface hover:border-primary/30 group"
      >
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/5">
            <User className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h3 className="font-medium text-foreground group-hover:text-primary transition-colors">Edit Profile</h3>
            <p className="text-sm text-foreground-muted">Update your avatar, name, and bio</p>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-foreground-muted group-hover:text-primary transition-colors" />
      </Link>

      {/* Account Details */}
      <div className="rounded-xl border border-border bg-surface/50 p-4">
        <h3 className="font-medium text-foreground mb-4">Account Details</h3>
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2 border-b border-border/50">
            <span className="text-sm text-foreground-muted">Email</span>
            <span className="text-sm font-medium text-foreground">{accountInfo?.email || '-'}</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-border/50">
            <span className="text-sm text-foreground-muted">Display Name</span>
            <span className="text-sm font-medium text-foreground">{accountInfo?.name || 'Not set'}</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-border/50">
            <span className="text-sm text-foreground-muted">Current Plan</span>
            <span className="text-sm font-medium text-foreground capitalize">{accountInfo?.plan || 'Free'}</span>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="text-sm text-foreground-muted">Member Since</span>
            <span className="text-sm font-medium text-foreground">
              {accountInfo?.created_at 
                ? new Date(accountInfo.created_at).toLocaleDateString('en-US', { 
                    month: 'long', 
                    day: 'numeric',
                    year: 'numeric' 
                  })
                : '-'}
            </span>
          </div>
        </div>
      </div>

      {/* Subscription Link */}
      <Link
        href="/subscription"
        className="flex items-center justify-between rounded-xl border border-primary/30 bg-gradient-to-r from-primary/5 to-primary/10 p-4 transition-all hover:from-primary/10 hover:to-primary/15 group"
      >
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/20">
            <Crown className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h3 className="font-medium text-foreground group-hover:text-primary transition-colors">Manage Subscription</h3>
            <p className="text-sm text-foreground-muted">View plans and billing details</p>
          </div>
        </div>
        <ChevronRight className="h-5 w-5 text-primary" />
      </Link>
    </div>
  )
}
