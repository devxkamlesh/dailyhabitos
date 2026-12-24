'use client'

import { Reorder, useDragControls } from 'framer-motion'
import { GripVertical } from 'lucide-react'
import { useState } from 'react'
import { useHabits } from '@/components/providers/HabitsProvider'
import { useDialog } from '@/components/ui/dialog'
import type { Habit } from '@/lib/habits/types'
import { HabitIcon } from './HabitIcon'

/** Drag by the handle, or press the arrow keys on it. Saved after every move. */
export function ReorderList({ habits }: { habits: Habit[] }) {
  const { order } = useHabits()
  const dialog = useDialog()
  const [ids, setIds] = useState(() => habits.map((h) => h.id))

  const save = async (next: string[]) => {
    const problem = await order(next)
    if (problem) await dialog.error(problem)
  }
  const move = (id: string, by: number) => {
    const to = ids.indexOf(id) + by
    if (to < 0 || to >= ids.length) return
    const next = ids.filter((other) => other !== id)
    next.splice(to, 0, id)
    setIds(next)
    void save(next)
  }

  return (
    <Reorder.Group axis="y" values={ids} onReorder={setIds} className="space-y-2">
      {ids.map((id) => {
        const habit = habits.find((h) => h.id === id)
        return habit && <Item key={id} habit={habit} onDrop={() => void save(ids)} onMove={(by) => move(id, by)} />
      })}
    </Reorder.Group>
  )
}

function Item({ habit, onDrop, onMove }: { habit: Habit; onDrop: () => void; onMove: (by: number) => void }) {
  const controls = useDragControls()
  return (
    <Reorder.Item value={habit.id} dragListener={false} dragControls={controls} onDragEnd={onDrop} className="flex items-center gap-3 rounded-2xl border border-border bg-background p-3">
      <HabitIcon icon={habit.icon} color={habit.color} />
      <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">{habit.name}</span>
      <button
        type="button"
        aria-label={`Move ${habit.name}. Use the up and down arrow keys.`}
        onPointerDown={(event) => controls.start(event)}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
          event.preventDefault()
          onMove(event.key === 'ArrowUp' ? -1 : 1)
        }}
        className="flex h-11 w-11 cursor-grab touch-none items-center justify-center rounded-xl text-foreground-muted hover:bg-surface hover:text-foreground active:cursor-grabbing"
      >
        <GripVertical className="h-5 w-5" aria-hidden />
      </button>
    </Reorder.Item>
  )
}
