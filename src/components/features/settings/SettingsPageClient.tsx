'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronRight, Database, Mail, Palette, Settings, Shield, Smartphone, User, UserRound } from 'lucide-react'
import { useAuth } from '@/components/providers/AuthProvider'
import { useTheme } from '@/components/providers/ThemeProvider'
import { UserAvatar } from '@/components/shared/UserAvatar'
import { api } from '@/lib/api/client'
import type { AuthUser } from '@/types/api'
import { AccountDeletion } from './AccountDeletion'
import { DataExport } from './DataExport'
import { DeviceSettings } from './DeviceSettings'
import { PasswordSettings } from './PasswordSettings'
import { PhoneSettings, type ReminderSettings } from './PhoneSettings'
import { PLAIN_BUTTON, Result, SettingBlock } from './SettingBlock'
import { SoundSettings } from './SoundSettings'
import { ThemeSettings } from './ThemeSettings'
import { TimeZoneSettings } from './TimeZoneSettings'
import { TwoStepSettings } from './TwoStepSettings'

const SECTIONS = [
  { id: 'profile', label: 'Profile & account', icon: User, text: 'Name, email and time zone' },
  { id: 'phone', label: 'Phone & reminders', icon: Smartphone, text: 'Home screen, reminders and quiet hours' },
  { id: 'appearance', label: 'Appearance', icon: Palette, text: 'Theme and sounds' },
  { id: 'security', label: 'Security', icon: Shield, text: 'Password, two-step login and devices' },
  { id: 'data', label: 'Data & privacy', icon: Database, text: 'Download or delete everything' },
] as const
type Section = (typeof SECTIONS)[number]['id']
const find = (section: string | undefined) => SECTIONS.find(({ id }) => id === section)

interface SettingsPageClientProps {
  /** Shown until the browser has asked for the account itself. */
  user: AuthUser
  section: string | undefined
  sound: boolean
  phone: ReminderSettings
  methods: { password: boolean; google: boolean }
  twoStep: { on: boolean; backupCodesLeft: number }
}

export function SettingsPageClient({ user: initialUser, section, ...initial }: SettingsPageClientProps) {
  const { user: liveUser, refresh } = useAuth()
  const user = liveUser ?? initialUser
  const { theme, setTheme } = useTheme()
  const [active, setActive] = useState<Section>(find(section)?.id ?? 'profile')
  const [sound, setSound] = useState(initial.sound)
  const [phone, setPhone] = useState(initial.phone)
  const [methods, setMethods] = useState(initial.methods)
  const [twoStep, setTwoStep] = useState(initial.twoStep)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // For a link such as /settings?section=data that is followed while this page is already open.
  useEffect(() => {
    const next = find(section)
    if (next) setActive(next.id)
  }, [section])

  const update = async (changes: Parameters<typeof api.settings.update>[0]) => {
    setSaving(true)
    const result = await api.settings.update(changes)
    if (result.success) {
      if (changes.sound !== undefined) setSound(changes.sound)
      const { reminders, quiet } = changes
      setPhone((now) => ({ reminders: reminders ?? now.reminders, quiet: quiet === undefined ? now.quiet : quiet }))
      await refresh()
    }
    setError(result.success ? null : result.error ?? 'That could not be saved. Try again.')
    setSaving(false)
  }

  const current = find(active)!

  return (
    <div className="animate-fade-in">
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5">
          <Settings size={24} className="text-primary" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Settings</h1>
          <p className="text-sm text-foreground-muted">Manage your account</p>
        </div>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="shrink-0 lg:w-72">
          <div className="mb-4 flex items-center gap-4 rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-5">
            <UserAvatar userId={user.id} avatar={user.avatar} size={56} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-foreground">{user.fullName}</p>
              <p className="truncate text-sm text-foreground-muted">{user.email}</p>
            </div>
          </div>

          <nav aria-label="Settings" className="space-y-1">
            {SECTIONS.map(({ id, label, icon: Icon, text }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActive(id)
                  setError(null)
                  // Keeps the address right for the back button and for sharing, without loading the page again.
                  window.history.replaceState(null, '', `/settings?section=${id}`)
                }}
                aria-current={active === id ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  active === id ? 'border-primary/20 bg-primary/10' : 'border-transparent hover:bg-surface'
                }`}
              >
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${active === id ? 'bg-primary text-white' : 'bg-surface text-foreground-muted'}`}>
                  <Icon size={18} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm font-medium ${active === id ? 'text-primary' : 'text-foreground'}`}>{label}</span>
                  <span className="block truncate text-xs text-foreground-muted">{text}</span>
                </span>
                <ChevronRight size={16} className={active === id ? 'text-primary' : 'text-foreground-muted/50'} aria-hidden="true" />
              </button>
            ))}
          </nav>
        </div>

        <div className="min-w-0 flex-1 rounded-2xl border border-border bg-card p-6">
          <div className="mb-6 border-b border-border pb-4">
            <h2 className="text-lg font-semibold text-foreground">{current.label}</h2>
            <p className="text-sm text-foreground-muted">{current.text}</p>
          </div>

          <div className="space-y-6">
            <Result error={error} />

            {active === 'profile' && (
              <>
                <SettingBlock icon={UserRound} tone="blue" title={user.fullName} text="Your name and picture. Only you can see them.">
                  <Link href="/profile" className={PLAIN_BUTTON}>Edit profile</Link>
                </SettingBlock>
                <EmailSettings user={user} google={methods.google} />
                <TimeZoneSettings timeZone={user.timeZone} saving={saving} onChange={(timeZone) => update({ timeZone })} />
              </>
            )}

            {active === 'phone' && <PhoneSettings {...phone} saving={saving} onUpdate={update} />}

            {active === 'appearance' && (
              <>
                <ThemeSettings
                  theme={theme}
                  saving={saving}
                  onUpdate={(next) => {
                    setTheme(next)
                    void update({ theme: next })
                  }}
                />
                <SoundSettings enabled={sound} saving={saving} onUpdate={(next) => update({ sound: next })} />
              </>
            )}

            {active === 'security' && (
              <>
                {user.isAdmin && !twoStep.on && (
                  <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-foreground">
                    You are an admin. Turn on two-step login below, and the admin area opens.
                  </p>
                )}
                <PasswordSettings hasPassword={methods.password} onChanged={() => setMethods({ ...methods, password: true })} />
                <TwoStepSettings {...twoStep} hasPassword={methods.password} onChanged={setTwoStep} />
                <DeviceSettings />
              </>
            )}

            {active === 'data' && (
              <>
                <DataExport />
                <AccountDeletion user={user} hasPassword={methods.password} onChanged={refresh} />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function EmailSettings({ user, google }: { user: AuthUser; google: boolean }) {
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<{ error?: string; done?: string }>({})

  const send = async () => {
    setSending(true)
    const { success, data, error } = await api.auth.resendVerification()
    setSending(false)
    setResult(success ? { done: data?.message } : { error })
  }

  return (
    <SettingBlock
      icon={Mail}
      tone="cyan"
      title={user.email}
      text={`${user.emailVerified ? 'Confirmed.' : 'Not confirmed yet. Confirm it so you can always get back into your account.'}${google ? ' You can log in with Google.' : ''}`}
    >
      <Result {...result} />
      {!user.emailVerified && !result.done && (
        <button type="button" onClick={send} disabled={sending} className={PLAIN_BUTTON}>{sending ? 'Sending...' : 'Send the link again'}</button>
      )}
    </SettingBlock>
  )
}
