'use client'

import { MoreHorizontal, Pause, Pencil, Play, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useHabits } from '@/components/providers/HabitsProvider'
import { useDialog } from '@/components/ui/dialog'
import { Modal } from '@/components/ui/modal'
import type { Habit } from '@/lib/habits/types'
import { isPaused, plural } from '@/lib/habits/words'
import { HabitForm } from './HabitForm'

const ITEM = 'flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm transition-colors'

/** The menu of one habit: edit, pause and delete. */
export function HabitActions({ habit, onDeleted }: { habit: Habit; onDeleted?: () => void }) {
  const { pause, remove } = useHabits()
  const dialog = useDialog()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const paused = isPaused(habit)

  useEffect(() => {
    if (!open) return
    const away = (event: PointerEvent) => !box.current?.contains(event.target as Node) && setOpen(false)
    const escape = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  const act = async (action: () => Promise<string | undefined>) => {
    const problem = await action()
    if (problem) await dialog.error(problem)
    return !problem
  }

  const askToDelete = async () => {
    const ticks = habit.amounts.size
    const sure = await dialog.showDialog({
      title: `Delete ${habit.name}?`,
      message: `${ticks ? `Its ${plural(ticks, 'tick')} will go with it.` : 'It has no ticks yet.'} This cannot be undone.${paused || !ticks ? '' : ' To stop for a while and keep them, pause it instead.'}`,
      type: 'warning',
      confirmText: 'Delete',
      cancelText: 'Keep it',
    })
    if (sure && (await act(() => remove(habit.id)))) onDeleted?.()
  }

  const choose = (action: () => void) => () => {
    setOpen(false)
    action()
  }

  return (
    <div ref={box} className="relative">
      <button
        type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`More for ${habit.name}`}
        className="flex h-10 w-10 items-center justify-center rounded-xl text-foreground-muted transition-colors hover:bg-surface hover:text-foreground"
      >
        <MoreHorizontal className="h-5 w-5" aria-hidden />
      </button>
      {open && (
        <div className="absolute right-0 top-11 z-20 w-44 rounded-xl border border-border bg-background p-1 shadow-xl">
          <button type="button" className={`${ITEM} text-foreground hover:bg-surface`} onClick={choose(() => setEditing(true))}>
            <Pencil className="h-4 w-4" aria-hidden /> Edit
          </button>
          <button type="button" className={`${ITEM} text-foreground hover:bg-surface`} onClick={choose(() => void act(() => pause(habit.id, !paused)))}>
            {paused ? <Play className="h-4 w-4" aria-hidden /> : <Pause className="h-4 w-4" aria-hidden />} {paused ? 'Start again' : 'Pause'}
          </button>
          <button type="button" className={`${ITEM} text-accent-error hover:bg-accent-error/10`} onClick={choose(() => void askToDelete())}>
            <Trash2 className="h-4 w-4" aria-hidden /> Delete
          </button>
        </div>
      )}
      {editing && (
        <Modal title="Edit habit" onClose={() => setEditing(false)} wide>
          <HabitForm habit={habit} onDone={() => setEditing(false)} onCancel={() => setEditing(false)} />
        </Modal>
      )}
    </div>
  )
}
