'use client'

import { useState } from 'react'
import { INPUT, MAIN_BUTTON, PLAIN_BUTTON, RED_BUTTON, Result } from '@/components/features/settings/SettingBlock'
import { useDialog } from '@/components/ui/dialog'
import { Modal } from '@/components/ui/modal'
import { ROLE_WORDS, ROLES, type Role } from '@/lib/admin/roles'
import { plural } from '@/lib/habits/words'
import { Section } from './parts'
import { useChange } from './useChange'

interface Props {
  id: string; name: string; email: string; role: Role | null; closed: boolean; sessions: number
  yourself: boolean
  /** The admin who looks is an owner. */
  owner: boolean
}

export function UserActions({ id, name, email, role, closed, sessions, yourself, owner }: Props) {
  const dialog = useDialog()
  const { busy, error, done, change } = useChange()
  const [closing, setClosing] = useState(false)
  const [reason, setReason] = useState('')
  const [newRole, setNewRole] = useState<Role | ''>(role ?? '')
  const act = (action: string, then: string, more: object = {}) => change(action, then, 'PATCH', `users/${id}`, { action, ...more })

  if (yourself) return <Section title="Your own account"><p className="text-sm text-foreground-muted">You change your own account in Settings. Another owner can change your role.</p></Section>
  if (role && !owner) return <Section title="Actions"><p className="text-sm text-foreground-muted">Only an owner can do something to another admin.</p></Section>

  const logOut = async () => {
    const sure = await dialog.showDialog({ type: 'confirm', title: `Log ${name} out?`, message: `They have to log in again on ${plural(sessions, 'device')}. Nothing is lost.`, confirmText: 'Log out' })
    if (sure) await act('log-out', 'Logged out everywhere.')
  }
  const saveRole = async (event: React.FormEvent) => {
    event.preventDefault()
    const sure = await dialog.showDialog({
      type: 'confirm',
      title: newRole ? `Make ${name} ${newRole === 'support' ? 'support' : `an ${newRole}`}?` : `Take the admin rights of ${name} away?`,
      message: newRole ? `${email} gets this: ${ROLE_WORDS[newRole].text.toLowerCase()}. They need two-step login before they get in.` : 'They cannot open the admin area any more. Their account stays.',
      confirmText: newRole ? 'Give this role' : 'Take away',
    })
    if (sure) await act('role', newRole ? `${name} is ${ROLE_WORDS[newRole].name.toLowerCase()} now.` : `${name} is not an admin any more.`, { role: newRole || null })
  }

  return (
    <Section title="Actions">
      <div className="space-y-5">
        <Result error={error} done={done} />
        <div className="flex flex-wrap gap-3">
          {!closed && <button type="button" disabled={busy !== null} onClick={() => act('send-reset', `A link for a new password is on its way to ${email}.`)} className={PLAIN_BUTTON}>{busy === 'send-reset' ? 'Sending...' : 'Send a password link'}</button>}
          {sessions > 0 && <button type="button" disabled={busy !== null} onClick={logOut} className={PLAIN_BUTTON}>Log out everywhere</button>}
          {closed
            ? <button type="button" disabled={busy !== null} onClick={() => act('open', 'The account is open again.')} className={MAIN_BUTTON}>Open the account again</button>
            : !role && <button type="button" disabled={busy !== null} onClick={() => setClosing(true)} className={RED_BUTTON}>Close the account</button>}
        </div>
        {owner && !closed && (
          <form onSubmit={saveRole} className="flex flex-wrap items-end gap-3 border-t border-border pt-5">
            <label className="min-w-0 flex-1 space-y-2">
              <span className="block text-sm font-medium text-foreground">Admin role</span>
              <select value={newRole} onChange={(event) => setNewRole(event.target.value as Role | '')} className={INPUT}>
                <option value="">None</option>
                {ROLES.map((value) => <option key={value} value={value}>{ROLE_WORDS[value].name}: {ROLE_WORDS[value].text}</option>)}
              </select>
            </label>
            <button type="submit" disabled={busy !== null || newRole === (role ?? '')} className={PLAIN_BUTTON}>Save the role</button>
          </form>
        )}
      </div>
      {closing && (
        <Modal title={`Close the account of ${name}?`} onClose={() => setClosing(false)}>
          <form
            onSubmit={async (event) => {
              event.preventDefault()
              await act('close', 'The account is closed.', { reason })
              setClosing(false)
            }}
            className="space-y-4"
          >
            <p className="text-sm text-foreground-muted">They are logged out everywhere and cannot log in. Nothing is deleted, and you can open it again.</p>
            <label className="block space-y-2">
              <span className="text-sm font-medium text-foreground">Why? Only admins see this.</span>
              <input value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} className={INPUT} />
            </label>
            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={busy !== null} className={RED_BUTTON}>{busy ? 'Closing...' : 'Close it'}</button>
              <button type="button" onClick={() => setClosing(false)} className={PLAIN_BUTTON}>Cancel</button>
            </div>
          </form>
        </Modal>
      )}
    </Section>
  )
}
