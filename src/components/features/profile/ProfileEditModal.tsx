'use client'

import { useMemo, useState } from 'react'
import { Check, X } from 'lucide-react'
import { UserAvatar } from '@/components/shared/UserAvatar'
import { INPUT, MAIN_BUTTON, PLAIN_BUTTON, Result } from '@/components/features/settings/SettingBlock'
import { useAuth } from '@/components/providers/AuthProvider'
import { api } from '@/lib/api/client'
import { AVATAR_STYLES, isAvatarStyle, POPULAR_STYLES, type AvatarStyle } from '@/lib/avatar'
import { useDialog } from '@/lib/hooks/use-dialog'
import type { AuthUser } from '@/types/api'

/** Changes the name and the picture. */
export function ProfileEditModal({ user, onClose }: { user: AuthUser; onClose: () => void }) {
  const { refresh } = useAuth()
  const [name, setName] = useState(user.fullName)
  const [style, setStyle] = useState<AvatarStyle>(isAvatarStyle(user.avatar?.style) ? user.avatar.style : 'adventurer')
  const [seed, setSeed] = useState(user.avatar?.seed ?? user.id)
  const [allStyles, setAllStyles] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const dialog = useDialog(onClose)

  // The one in use now comes first, and choosing another does not shuffle the rest.
  const seeds = useMemo(() => {
    const first = user.avatar?.seed ?? user.id
    return [first, ...Array.from({ length: 7 }, (_, i) => `${user.id}-${i}`).filter((other) => other !== first)]
  }, [user])
  const styles = allStyles ? (Object.keys(AVATAR_STYLES) as AvatarStyle[]) : [...new Set([style, ...POPULAR_STYLES])]

  const save = async (event: React.FormEvent) => {
    event.preventDefault()
    setSaving(true)
    const { success, error } = await api.settings.update({ name: name.trim(), avatar: { style, seed } })
    if (success) {
      await refresh()
      return onClose()
    }
    setSaving(false)
    setError(error ?? 'That could not be saved. Try again.')
  }

  const choice = (chosen: boolean) =>
    `relative flex flex-col items-center gap-2 rounded-xl p-2 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${chosen ? 'bg-primary/10 ring-2 ring-primary' : 'bg-background hover:bg-primary/5'}`
  const tick = <span className="absolute -right-1 -top-1 rounded-full bg-primary p-1 text-white"><Check size={12} aria-hidden="true" /></span>

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-profile"
        tabIndex={-1}
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-2xl focus:outline-none"
      >
        <div className="flex items-center justify-between border-b border-border p-6">
          <h2 id="edit-profile" className="text-xl font-bold">Edit profile</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-xl p-2 text-foreground-muted transition hover:bg-background hover:text-foreground">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-6 overflow-y-auto p-6">
            <Result error={error} />
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <UserAvatar avatar={{ style, seed }} size={96} className="shrink-0" />
              <label className="w-full space-y-2">
                <span className="text-sm font-medium">Name</span>
                <input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} autoComplete="name" className={INPUT} />
              </label>
            </div>

            <fieldset>
              <legend className="mb-3 text-sm font-medium">Style</legend>
              <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
                {styles.map((option) => (
                  <button key={option} type="button" aria-pressed={style === option} onClick={() => setStyle(option)} className={choice(style === option)}>
                    <UserAvatar avatar={{ style: option, seed }} size={48} />
                    {style === option && tick}
                    <span className="line-clamp-1 text-xs text-foreground-muted">{AVATAR_STYLES[option]}</span>
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => setAllStyles(!allStyles)} className="mt-3 text-sm font-medium text-primary hover:underline">
                {allStyles ? 'Show fewer styles' : 'Show all styles'}
              </button>
            </fieldset>

            <fieldset>
              <legend className="mb-3 text-sm font-medium">Face</legend>
              <div className="grid grid-cols-4 gap-3">
                {seeds.map((option, index) => (
                  <button key={option} type="button" aria-label={`Face ${index + 1}`} aria-pressed={seed === option} onClick={() => setSeed(option)} className={choice(seed === option)}>
                    <UserAvatar avatar={{ style, seed: option }} size={56} />
                    {seed === option && tick}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>

          <div className="flex gap-3 border-t border-border p-4">
            <button type="button" onClick={onClose} className={`${PLAIN_BUTTON} flex-1`}>Cancel</button>
            <button type="submit" disabled={saving || !name.trim()} className={`${MAIN_BUTTON} flex-1`}>{saving ? 'Saving...' : 'Save'}</button>
          </div>
        </form>
      </div>
    </div>
  )
}
