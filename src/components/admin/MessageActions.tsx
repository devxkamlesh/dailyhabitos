'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { INPUT, MAIN_BUTTON, PLAIN_BUTTON, Result } from '@/components/features/settings/SettingBlock'
import { useDialog } from '@/components/ui/dialog'
import { Section } from './parts'
import { useChange } from './useChange'

export function MessageActions({ id, email, done: answered, note: savedNote }: { id: string; email: string | null; done: boolean; note: string }) {
  const router = useRouter()
  const dialog = useDialog()
  const { busy, error, done, change } = useChange()
  const [answer, setAnswer] = useState('')
  const [note, setNote] = useState(savedNote)
  const path = `messages/${id}`

  const remove = async () => {
    const sure = await dialog.showDialog({ type: 'confirm', title: 'Delete this message?', message: 'It cannot be brought back. Use this for spam.', confirmText: 'Delete' })
    if (sure && (await change('delete', null, 'DELETE', path))) router.push('/admin/messages')
  }

  return (
    <>
      <Result error={error} done={done} />
      {!answered && email && (
        <Section title="Answer" text={`Goes to ${email} by email, with their message below it.`}>
          <form onSubmit={(event) => { event.preventDefault(); void change('answer', 'Sent.', 'POST', path, { answer }) }} className="space-y-4">
            <textarea value={answer} onChange={(event) => setAnswer(event.target.value)} rows={8} maxLength={10_000} aria-label="Your answer" placeholder="The email starts with Hello and their name." className={`${INPUT} resize-y`} />
            <button type="submit" disabled={busy !== null || !answer.trim()} className={MAIN_BUTTON}>{busy === 'answer' ? 'Sending...' : 'Send the answer'}</button>
          </form>
        </Section>
      )}
      <Section title="Note" text="Only admins see this.">
        <form onSubmit={(event) => { event.preventDefault(); void change('note', 'Note saved.', 'PATCH', path, { note }) }} className="flex flex-wrap gap-3">
          <input value={note} onChange={(event) => setNote(event.target.value)} maxLength={5000} aria-label="Note" className={`${INPUT} min-w-0 flex-1`} />
          <button type="submit" disabled={busy !== null || note.trim() === savedNote} className={PLAIN_BUTTON}>Save</button>
        </form>
      </Section>
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={busy !== null} onClick={() => change('mark', null, 'PATCH', path, { answered: !answered })} className={PLAIN_BUTTON}>
          {answered ? 'Open again' : 'Done without an answer'}
        </button>
        <button type="button" disabled={busy !== null} onClick={remove} className={`${PLAIN_BUTTON} !text-accent-error`}>Delete</button>
      </div>
    </>
  )
}
