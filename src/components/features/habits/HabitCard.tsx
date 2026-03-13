'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { HabitWithStatus } from '@/types/database'
import * as LucideIcons from 'lucide-react'
import {
  Minus, Plus, Target, Timer, Zap, Flame, Edit2, Trash2,
  CheckCircle2, Clock, RotateCcw, MoreHorizontal,
} from 'lucide-react'
import { categoryIcons, categoryColors } from './habitCardConfig'
import { SuccessAnimation } from '@/components/ui/success-animation'
import { useDialog } from '@/components/ui/dialog'

function getIconComponent(iconName: string): typeof Target | null {
  const pascalCase = iconName.split('-').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join('')
  return (LucideIcons as any)[pascalCase] || null
}

function formatTime(time?: string): string | null {
  if (!time) return null
  const [hours, minutes] = time.split(':').map(Number)
  const period = hours >= 12 ? 'PM' : 'AM'
  const displayHours = hours % 12 || 12
  return `${displayHours}:${String(minutes).padStart(2, '0')} ${period}`
}

interface HabitCardProps {
  habit: HabitWithStatus
  onComplete: (id: string, value?: number) => Promise<boolean>
  onEdit: (habit: HabitWithStatus) => void
  onDelete: (id: string) => Promise<boolean>
  onArchive?: (id: string) => Promise<boolean>
  onToggle?: (id: string) => Promise<boolean>
}

export function HabitCard({ habit, onComplete, onEdit, onDelete, onToggle }: HabitCardProps) {
  const [completing, setCompleting] = useState(false)
  const [value, setValue] = useState(habit.current_value || 0)
  const [showActions, setShowActions] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const router = useRouter()
  const dialog = useDialog()

  const isCompleted = habit.completed_today
  const CustomIcon = habit.icon ? getIconComponent(habit.icon) : null
  const CategoryIcon = CustomIcon || categoryIcons[habit.category] || Target
  const habitColor = habit.color || categoryColors[habit.category] || '#6366f1'

  const handleToggle = async () => {
    if (habit.requires_focus) { router.push(`/focus?habit=${habit.id}`); return }
    setCompleting(true)
    const success = onToggle ? await onToggle(habit.id) : await onComplete(habit.id)
    if (success && !habit.completed_today) {
      setShowSuccess(true)
    }
    setCompleting(false)
  }

  const handleNumericUpdate = async (newValue: number) => {
    if (habit.requires_focus) { router.push(`/focus?habit=${habit.id}`); return }
    if (newValue < 0) return
    setValue(newValue)
    setCompleting(true)
    const success = await onComplete(habit.id, newValue)
    if (success && newValue >= (habit.target_value || 0) && !habit.completed_today) {
      setShowSuccess(true)
    }
    setCompleting(false)
  }

  const handleDelete = async () => {
    const confirmed = await dialog.confirm(
      'Are you sure you want to delete this habit? This action cannot be undone.',
      'Delete Habit'
    )
    if (!confirmed) return
    await onDelete(habit.id)
  }

  const progress = habit.type === 'numeric' ? Math.min((value / (habit.target_value || 1)) * 100, 100) : 0

  return (
    <>
      <SuccessAnimation 
        show={showSuccess} 
        type="check" 
        message="Habit completed! 🎉"
        onComplete={() => setShowSuccess(false)}
        duration={1500}
      />
      <div className={`group relative rounded-2xl border bg-card transition-all duration-200 hover:shadow-lg ${isCompleted ? 'border-accent-success/30' : 'border-border hover:border-primary/30'} ${!habit.is_active ? 'opacity-60' : ''}`}>
      <div className="absolute left-0 top-4 bottom-4 w-1 rounded-full" style={{ backgroundColor: isCompleted ? 'var(--accent-success)' : habitColor }} />

      <div className="p-5 pl-6">
        {/* Header */}
        <div className="mb-4 flex items-start justify-between">
          <div className="flex items-start gap-3">
            <button onClick={handleToggle} disabled={completing || habit.requires_focus} className={`mt-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 transition-all ${completing ? 'animate-pulse opacity-50' : ''} ${isCompleted ? 'border-accent-success bg-accent-success text-white' : 'border-border hover:border-primary'} ${habit.requires_focus ? 'cursor-default' : 'cursor-pointer'}`}>
              {isCompleted && <CheckCircle2 size={14} />}
            </button>
            <div className="min-w-0 flex-1">
              <h3 className={`font-medium leading-tight ${isCompleted ? 'text-foreground-muted line-through' : 'text-foreground'}`}>{habit.name}</h3>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium" style={{ backgroundColor: `${categoryColors[habit.category] || habitColor}15`, color: categoryColors[habit.category] || habitColor }}>
                  <CategoryIcon size={10} />{habit.category}
                </span>
                {habit.start_time && <span className="flex items-center gap-1 text-xs text-foreground-muted"><Clock size={10} />{formatTime(habit.start_time)}</span>}
                {habit.current_streak > 0 && <span className="flex items-center gap-0.5 text-xs font-medium text-accent-warning"><Flame size={10} />{habit.current_streak}</span>}
              </div>
            </div>
          </div>

          <div className="relative">
            <button onClick={() => setShowActions(!showActions)} className="rounded-lg p-1.5 text-foreground-muted opacity-0 transition-all hover:bg-surface hover:text-foreground group-hover:opacity-100">
              <MoreHorizontal size={16} />
            </button>
            {showActions && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowActions(false)} />
                <div className="absolute right-0 top-8 z-20 w-36 rounded-xl border border-border bg-card p-1 shadow-lg">
                  <button onClick={() => { onEdit(habit); setShowActions(false) }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground-muted hover:bg-surface hover:text-foreground"><Edit2 size={14} />Edit</button>
                  <button onClick={() => { handleDelete(); setShowActions(false) }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-accent-error hover:bg-accent-error/10"><Trash2 size={14} />Delete</button>
                </div>
              </>
            )}
          </div>
        </div>

        {habit.description && <p className="mb-4 text-sm text-foreground-muted line-clamp-2">{habit.description}</p>}

        {habit.type === 'numeric' && (
          <div className="mb-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-foreground-muted">Progress</span>
              <span className="font-medium text-foreground">{value}/{habit.target_value} {habit.target_unit}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-surface">
              <div className="h-full rounded-full transition-all duration-300" style={{ width: `${progress}%`, backgroundColor: isCompleted ? 'var(--accent-success)' : habitColor }} />
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 text-xs text-foreground-muted">
            <span className="flex items-center gap-1"><Zap size={12} className="text-primary" />{habit.requires_focus ? 20 : habit.xp_reward || 10} XP</span>
            {habit.requires_focus && <span className="flex items-center gap-1"><Timer size={12} className="text-blue-500" />{habit.target_value || 25}m</span>}
          </div>

          <div className="flex items-center gap-2">
            {habit.requires_focus ? (
              <button onClick={() => router.push(`/focus?habit=${habit.id}`)} disabled={isCompleted} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${isCompleted ? 'bg-accent-success/10 text-accent-success' : 'bg-primary/10 text-primary hover:bg-primary/20'}`}>
                {isCompleted ? <><CheckCircle2 size={14} />Done</> : <><Timer size={14} />Start Focus</>}
              </button>
            ) : habit.type === 'numeric' ? (
              <div className="flex items-center gap-1">
                <button onClick={() => handleNumericUpdate(value - 1)} disabled={completing || value <= 0} className="rounded-lg border border-border bg-surface p-1.5 transition-all hover:border-primary disabled:opacity-40"><Minus size={14} /></button>
                <span className="min-w-[2rem] text-center text-sm font-medium">{value}</span>
                <button onClick={() => handleNumericUpdate(value + 1)} disabled={completing} className="rounded-lg border border-border bg-surface p-1.5 transition-all hover:border-primary"><Plus size={14} /></button>
                {isCompleted && <button onClick={() => handleNumericUpdate(0)} disabled={completing} className="ml-1 rounded-lg p-1.5 text-foreground-muted transition-all hover:bg-surface hover:text-accent-warning" title="Reset"><RotateCcw size={14} /></button>}
              </div>
            ) : (
              <button onClick={handleToggle} disabled={completing} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${isCompleted ? 'bg-accent-success/10 text-accent-success hover:bg-accent-warning/10 hover:text-accent-warning' : 'bg-primary text-white hover:opacity-90'}`}>
                {isCompleted ? <><RotateCcw size={14} />Undo</> : <><CheckCircle2 size={14} />Complete</>}
              </button>
            )}
          </div>
        </div>
      </div>
      </div>
    </>
  )
}
