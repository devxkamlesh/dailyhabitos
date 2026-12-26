'use client'

import { useEffect, useState } from 'react'
import { Bell, Database, Mail, MessageSquare, Palette, Shield, User } from 'lucide-react'
import { useFeedback } from '@/components/features/feedback/Feedback'
import { ProfileEditModal } from '@/components/features/profile/ProfileEditModal'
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
import { PLAIN_BUTTON, Result, SettingBlock, Status } from './SettingBlock'
import { SoundSettings } from './SoundSettings'
import { ThemeSettings } from './ThemeSettings'
import { TimeZoneSettings } from './TimeZoneSettings'
import { TwoStepSettings } from './TwoStepSettings'

/** `short` is for the tabs on a phone, where five have to fit beside each other. */
const SECTIONS = [
  { id: 'profile', label: 'Profile & account', short: 'Account', icon: User, text: 'Your name, picture, email and time zone.' },
  { id: 'phone', label: 'Phone & reminders', short: 'Phone', icon: Bell, text: 'Home screen, reminders and quiet hours.' },
  { id: 'appearance', label: 'Appearance', short: 'Look', icon: Palette, text: 'Theme and sound.' },
  { id: 'security', label: 'Security', short: 'Security', icon: Shield, text: 'Password, two-step login and devices.' },
  { id: 'data', label: 'Data & privacy', short: 'Data', icon: Database, text: 'Download or delete everything.' },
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
  const openFeedback = useFeedback()
  const [active, setActive] = useState<Section>(find(section)?.id ?? 'profile')
  const [sound, setSound] = useState(initial.sound)
  const [phone, setPhone] = useState(initial.phone)
  const [methods, setMethods] = useState(initial.methods)
  const [twoStep, setTwoStep] = useState(initial.twoStep)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)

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
    <div className="mx-auto max-w-5xl pb-8">
      <div className="mb-4 flex items-center justify-between gap-4 lg:mb-6">
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <button type="button" onClick={openFeedback} className={`${PLAIN_BUTTON} !py-2.5`}><MessageSquare size={18} className="text-primary" aria-hidden /> Feedback</button>
      </div>

      <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-8">
        {/* On a phone these are tabs that stay in sight, beside the page on anything wider. */}
        <nav aria-label="Settings" className="sticky top-0 z-20 -mx-4 mb-5 bg-background px-4 py-2 md:-mx-6 md:px-6 lg:top-0 lg:mx-0 lg:mb-0 lg:p-0">
          <ul className="grid grid-cols-5 gap-1 rounded-2xl border border-border bg-card p-1 lg:grid-cols-1 lg:p-2">
            {SECTIONS.map(({ id, label, short, icon: Icon }) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => {
                    setActive(id)
                    setError(null)
                    // Keeps the address right for the back button and for sharing, without loading the page again.
                    window.history.replaceState(null, '', `/settings?section=${id}`)
                  }}
                  aria-current={active === id ? 'page' : undefined}
                  className={`flex w-full flex-col items-center gap-1 rounded-xl px-1 py-2 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:flex-row lg:gap-3 lg:px-3 lg:py-3 lg:text-sm ${
                    active === id ? 'bg-primary/10 text-primary' : 'text-foreground-muted hover:bg-foreground/5 hover:text-foreground'
                  }`}
                >
                  <Icon size={18} className="shrink-0" aria-hidden />
                  <span className="lg:hidden">{short}</span>
                  <span className="hidden lg:inline">{label}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-foreground">{current.label}</h2>
          <p className="mb-4 text-sm text-foreground-muted">{current.text}</p>

          <div className="space-y-4">
            <Result error={error} />

            {active === 'profile' && (
              <>
                <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
                  <UserAvatar userId={user.id} avatar={user.avatar} size={64} className="shrink-0" />
                  <div className="min-w-0 flex-[1_1_10rem]">
                    <h3 className="text-lg font-semibold text-foreground [overflow-wrap:anywhere]">{user.fullName}</h3>
                    <p className="text-sm text-foreground-muted">Only you can see your name and picture.</p>
                  </div>
                  <button type="button" onClick={() => setEditing(true)} className={PLAIN_BUTTON}>Edit profile</button>
                </section>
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
                  <p className="rounded-2xl border border-accent-warning/30 bg-accent-warning/10 p-4 text-sm text-foreground">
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
      {editing && <ProfileEditModal user={user} onClose={() => setEditing(false)} />}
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
      title={<>Email <Status good={user.emailVerified}>{user.emailVerified ? 'Confirmed' : 'Not confirmed'}</Status></>}
      text={<><span className="[overflow-wrap:anywhere]">{user.email}</span>{!user.emailVerified && '. Confirm it, so you can always get back into your account.'}{google && '. You can log in with Google.'}</>}
      action={!user.emailVerified && !result.done && (
        <button type="button" onClick={send} disabled={sending} className={PLAIN_BUTTON}>{sending ? 'Sending...' : 'Send the link again'}</button>
      )}
    >
      {(result.error || result.done) && <Result {...result} />}
    </SettingBlock>
  )
}
