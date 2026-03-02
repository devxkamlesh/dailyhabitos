'use client'

import { useState, useEffect } from 'react'
import type { HabitWithStatus, HabitCategory, HabitType, HabitFrequency } from '@/types/database'
import type { CreateHabitRequest, UpdateHabitRequest } from '@/types/api'
import { useInventory } from '@/lib/hooks/use-inventory'
import * as LucideIcons from 'lucide-react'
import { X, Plus, Zap, CheckCircle2, Star, ShoppingCart, Clock, Calendar } from 'lucide-react'
import { categories, frequencies, habitTypes, predefinedUnits, dayNames, habitColors, timePresets } from './habitFormConfig'

interface HabitFormProps {
  habit?: HabitWithStatus | null
  onSubmit: (data: CreateHabitRequest | UpdateHabitRequest) => Promise<boolean>
  onCancel: () => void
}

function getIconComponent(iconName: string | any) {
  // Handle if iconName is an object (defensive programming)
  if (typeof iconName !== 'string') {
    console.warn('getIconComponent received non-string:', iconName)
    return null
  }
  
  if (!iconName) return null
  
  const pascalCase = iconName.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('')
  return (LucideIcons as any)[pascalCase] || null
}

export function HabitForm({ habit, onSubmit, onCancel }: HabitFormProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<HabitCategory>('general')
  const [type, setType] = useState<HabitType>('boolean')
  const [targetValue, setTargetValue] = useState<number>(1)
  const [targetUnit, setTargetUnit] = useState('')
  const [customUnit, setCustomUnit] = useState('')
  const [frequency, setFrequency] = useState<HabitFrequency>('daily')
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([1, 2, 3, 4, 5, 6, 7])
  
  // Time window
  const [startTime, setStartTime] = useState<string>('')
  const [endTime, setEndTime] = useState<string>('')
  const [reminderTime, setReminderTime] = useState<string>('')
  
  // Habit duration
  const [startDate, setStartDate] = useState<string>('')
  const [endDate, setEndDate] = useState<string>('')
  
  const [color, setColor] = useState<string>('#6366f1')
  const [icon, setIcon] = useState<string>('check')
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { icons, loading: iconsLoading } = useInventory()

  // Ensure icons structure is always valid
  const safeIcons = {
    default: Array.isArray(icons?.default) ? icons.default : [],
    unlocked: Array.isArray(icons?.unlocked) ? icons.unlocked : [],
    locked: Array.isArray(icons?.locked) ? icons.locked : [],
  }

  const isEditing = !!habit
  const actualUnit = targetUnit === 'other' ? customUnit : targetUnit
  const isFocusHabit = actualUnit === 'minutes'

  useEffect(() => {
    if (habit) {
      setName(habit.name)
      setDescription(habit.description || '')
      setCategory(habit.category)
      setType(habit.type)
      setTargetValue(habit.target_value || 1)
      const isPredefined = predefinedUnits.some(u => u.value === habit.target_unit && u.value !== 'other')
      if (isPredefined) setTargetUnit(habit.target_unit || '')
      else if (habit.target_unit) { setTargetUnit('other'); setCustomUnit(habit.target_unit) }
      setFrequency(habit.frequency)
      setDaysOfWeek(habit.days_of_week || [1, 2, 3, 4, 5, 6, 7])
      setStartTime(habit.start_time || '')
      setEndTime(habit.end_time || '')
      setReminderTime(habit.reminder_time || '')
      setStartDate(habit.start_date || '')
      setEndDate(habit.end_date || '')
      setColor(habit.color || '#6366f1')
      setIcon(habit.icon || 'check')
      setTags(habit.tags || [])
    }
  }, [habit])

  useEffect(() => {
    if (frequency === 'daily') setDaysOfWeek([1, 2, 3, 4, 5, 6, 7])
    else if (frequency === 'weekdays') setDaysOfWeek([1, 2, 3, 4, 5])
    else if (frequency === 'weekends') setDaysOfWeek([6, 7])
  }, [frequency])

  // Auto-set time window for focus habits
  useEffect(() => {
    if (isFocusHabit && startTime && !endTime) {
      const [hours, minutes] = startTime.split(':').map(Number)
      const endMinutes = minutes + (targetValue || 25)
      const endHours = hours + Math.floor(endMinutes / 60)
      const finalMinutes = endMinutes % 60
      setEndTime(`${String(endHours % 24).padStart(2, '0')}:${String(finalMinutes).padStart(2, '0')}`)
    }
  }, [isFocusHabit, startTime, targetValue, endTime])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!name.trim()) { setError('Habit name is required'); return }
    if (type === 'numeric' && (!targetValue || targetValue <= 0)) { setError('Target value must be greater than 0'); return }
    if (type === 'numeric' && !actualUnit) { setError('Please select a unit'); return }
    if (startTime && endTime && startTime >= endTime) { setError('End time must be after start time'); return }
    if (startDate && endDate && startDate >= endDate) { setError('End date must be after start date'); return }
    
    setSubmitting(true)
    const data: CreateHabitRequest = {
      name: name.trim(),
      description: description.trim() || undefined,
      category,
      type,
      target_value: type === 'numeric' ? targetValue : undefined,
      target_unit: type === 'numeric' ? actualUnit : undefined,
      frequency,
      days_of_week: daysOfWeek,
      start_time: startTime || undefined,
      end_time: endTime || undefined,
      reminder_time: reminderTime || undefined,
      start_date: startDate || undefined,
      end_date: endDate || undefined,
      color,
      icon,
      xp_reward: 10,
      tags: tags.length > 0 ? tags : undefined,
    }
    const success = await onSubmit(data)
    if (!success) setError('Failed to save habit. Please try again.')
    setSubmitting(false)
  }

  const addTag = () => {
    const tag = tagInput.trim().toLowerCase().replace(/[^a-z0-9-]/g, '')
    if (tag && !tags.includes(tag) && tags.length < 10) { setTags([...tags, tag]); setTagInput('') }
  }

  const toggleDay = (day: number) => {
    setDaysOfWeek(daysOfWeek.includes(day) ? daysOfWeek.filter(d => d !== day) : [...daysOfWeek, day].sort())
  }

  const applyTimePreset = (time: string) => {
    setStartTime(time)
    setReminderTime(time)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && <div className="rounded-xl bg-accent-error/10 p-4 text-sm text-accent-error">{error}</div>}

      {/* Name & Description */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium">Habit Name *</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Morning Meditation" maxLength={100}
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground transition placeholder:text-foreground-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" autoFocus />
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium">Description</label>
          <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Why is this habit important?" maxLength={500}
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground transition placeholder:text-foreground-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
        </div>
      </div>

      {/* Category */}
      <div>
        <label className="mb-3 block text-sm font-medium">Category *</label>
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => {
            const Icon = cat.icon
            return (
              <button key={cat.value} type="button" onClick={() => setCategory(cat.value)}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium transition-all ${category === cat.value ? 'border-primary bg-primary text-white' : 'border-border bg-background text-foreground-muted hover:border-primary/50'}`}>
                <Icon size={16} />{cat.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Tracking Type */}
      <div>
        <label className="mb-3 block text-sm font-medium">Tracking Type *</label>
        <div className="grid gap-4 md:grid-cols-2">
          {habitTypes.map((t) => (
            <label key={t.value} className={`flex cursor-pointer items-center gap-4 rounded-xl border-2 p-4 transition-all ${type === t.value ? 'border-primary bg-primary/10' : 'border-border bg-background hover:border-primary/50'} ${isEditing ? 'cursor-not-allowed opacity-60' : ''}`}>
              <input type="radio" checked={type === t.value} onChange={() => !isEditing && setType(t.value)} disabled={isEditing} className="h-4 w-4 accent-primary" />
              <div className="flex-1"><div className="font-medium">{t.label}</div><div className="text-sm text-foreground-muted">{t.desc}</div></div>
            </label>
          ))}
        </div>
      </div>

      {/* Numeric Target */}
      {type === 'numeric' && (
        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">{isFocusHabit ? 'Target Time (minutes) *' : 'Target Value *'}</label>
              <input type="number" value={targetValue} onChange={(e) => setTargetValue(Math.max(1, parseInt(e.target.value) || 1))} min={1} max={10000}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium">Unit *</label>
              <div className="flex flex-wrap gap-2">
                {predefinedUnits.map((unit) => {
                  const Icon = unit.icon
                  return (
                    <button key={unit.value} type="button" onClick={() => setTargetUnit(unit.value)}
                      className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm transition-all ${targetUnit === unit.value ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background text-foreground-muted hover:border-primary/50'}`}>
                      <Icon size={14} />{unit.label}
                    </button>
                  )
                })}
              </div>
              {targetUnit === 'other' && (
                <input type="text" value={customUnit} onChange={(e) => setCustomUnit(e.target.value)} placeholder="Enter your unit" maxLength={50}
                  className="mt-3 w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground transition placeholder:text-foreground-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Focus Notice */}
      {type === 'numeric' && isFocusHabit && (
        <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-500/20 p-2"><Zap size={18} className="text-blue-400" /></div>
            <div><h3 className="font-medium">Focus Integration</h3><p className="text-sm text-foreground-muted">Auto-enabled. Earn 20 XP + 3 coins per completion.</p></div>
          </div>
        </div>
      )}

      {/* Time Window */}
      <div>
        <label className="mb-3 flex items-center gap-2 text-sm font-medium"><Clock size={16} />Time Window</label>
        
        {/* Anytime Toggle - Only show for numeric type */}
        {type === 'numeric' && (
          <div className="mb-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setStartTime('')
                setEndTime('')
                setReminderTime('')
              }}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-all ${
                !startTime && !endTime
                  ? 'border-primary bg-primary text-white'
                  : 'border-border bg-background text-foreground-muted hover:border-primary/50'
              }`}
            >
              <Star size={16} /> Anytime
            </button>
            <button
              type="button"
              onClick={() => {
                if (!startTime) setStartTime('09:00')
              }}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-all ${
                startTime
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border bg-background text-foreground-muted hover:border-primary/50'
              }`}
            >
              <Clock size={16} /> Scheduled
            </button>
          </div>
        )}

        {/* Time inputs - show for boolean always, for numeric only when scheduled */}
        {(type === 'boolean' || startTime || endTime) && (
          <>
            <div className="mb-3 flex flex-wrap gap-2">
              {timePresets.map((preset) => (
                <button key={preset.time} type="button" onClick={() => applyTimePreset(preset.time)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${startTime === preset.time ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background text-foreground-muted hover:border-primary/50'}`}>
                  {preset.label}
                </button>
              ))}
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs text-foreground-muted">Start Time</label>
                <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-foreground transition focus:border-primary focus:outline-none" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-foreground-muted">End Time</label>
                <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-foreground transition focus:border-primary focus:outline-none" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs text-foreground-muted">Reminder Time</label>
                <input type="time" value={reminderTime} onChange={(e) => setReminderTime(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-foreground transition focus:border-primary focus:outline-none" />
              </div>
            </div>
          </>
        )}

        {/* Reminder only for anytime numeric habits */}
        {type === 'numeric' && !startTime && !endTime && (
          <div className="p-4 bg-surface/50 rounded-xl">
            <label className="mb-1.5 block text-xs text-foreground-muted">Daily Reminder (Optional)</label>
            <input type="time" value={reminderTime} onChange={(e) => setReminderTime(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-foreground transition focus:border-primary focus:outline-none" />
          </div>
        )}
      </div>

      {/* Habit Duration (for challenges) */}
      <div>
        <label className="mb-3 flex items-center gap-2 text-sm font-medium"><Calendar size={16} />Habit Duration <span className="text-xs text-foreground-muted">(optional, for challenges)</span></label>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs text-foreground-muted">Start Date</label>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-foreground transition focus:border-primary focus:outline-none" />
          </div>
          <div>
            <label className="mb-1.5 block text-xs text-foreground-muted">End Date</label>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-foreground transition focus:border-primary focus:outline-none" />
          </div>
        </div>
      </div>

      {/* Frequency */}
      <div>
        <label className="mb-3 block text-sm font-medium">Frequency</label>
        <div className="flex flex-wrap gap-2">
          {frequencies.map((freq) => (
            <button key={freq.value} type="button" onClick={() => setFrequency(freq.value)}
              className={`rounded-xl border px-4 py-2 text-sm font-medium transition-all ${frequency === freq.value ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background text-foreground-muted hover:border-primary/50'}`}>
              {freq.label}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Days */}
      {frequency === 'custom' && (
        <div>
          <label className="mb-3 block text-sm font-medium">Select Days</label>
          <div className="flex gap-2">
            {dayNames.map((day, index) => (
              <button key={day} type="button" onClick={() => toggleDay(index + 1)}
                className={`flex h-10 w-10 items-center justify-center rounded-xl border text-sm font-medium transition-all ${daysOfWeek.includes(index + 1) ? 'border-primary bg-primary text-white' : 'border-border bg-background text-foreground-muted hover:border-primary/50'}`}>
                {day}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Color */}
      <div>
        <label className="mb-3 block text-sm font-medium">Color</label>
        <div className="flex flex-wrap gap-3">
          {habitColors.map((c) => (
            <button key={c.value} type="button" onClick={() => setColor(c.value)} style={{ backgroundColor: c.value }} title={c.label}
              className={`relative h-9 w-9 rounded-xl transition-all ${color === c.value ? 'ring-2 ring-white ring-offset-2 ring-offset-background scale-110' : 'hover:scale-105'}`}>
              {color === c.value && <CheckCircle2 size={14} className="absolute inset-0 m-auto text-white drop-shadow-md" />}
            </button>
          ))}
        </div>
      </div>

      {/* Icon */}
      <div>
        <label className="mb-3 block text-sm font-medium">Icon {safeIcons.unlocked.length > 0 && <span className="ml-2 text-xs text-primary">+{safeIcons.unlocked.length} unlocked</span>}</label>
        {iconsLoading ? <div className="text-sm text-foreground-muted">Loading icons...</div> : (
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs text-foreground-muted">Default Icons</p>
              <div className="flex flex-wrap gap-2">
                {safeIcons.default.map((iconData) => {
                  const IconComponent = getIconComponent(iconData.icon)
                  if (!IconComponent) return null
                  return (
                    <button key={iconData.icon} type="button" onClick={() => setIcon(iconData.icon)} title={iconData.name}
                      className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all ${icon === iconData.icon ? 'border-primary bg-primary/10 text-primary scale-110' : 'border-border bg-background text-foreground-muted hover:border-primary/50'}`}>
                      <IconComponent size={16} />
                    </button>
                  )
                })}
              </div>
            </div>
            {safeIcons.unlocked.length > 0 && (
              <div>
                <p className="mb-2 flex items-center gap-1 text-xs text-primary"><Star size={12} />Unlocked Icons</p>
                <div className="flex flex-wrap gap-2">
                  {safeIcons.unlocked.map((iconData) => {
                    const IconComponent = getIconComponent(iconData.icon)
                    if (!IconComponent) return null
                    return (
                      <button key={iconData.icon} type="button" onClick={() => setIcon(iconData.icon)} title={`${iconData.name} (${iconData.source_name})`}
                        className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all ${icon === iconData.icon ? 'border-primary bg-primary/10 text-primary scale-110' : 'border-primary/30 bg-primary/5 text-primary hover:border-primary/50'}`}>
                        <IconComponent size={16} />
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
            {safeIcons.locked.length > 0 && (
              <div>
                <p className="mb-2 flex items-center gap-1 text-xs text-foreground-muted"><ShoppingCart size={12} />Available in Shop</p>
                <div className="flex flex-wrap gap-2">
                  {safeIcons.locked.slice(0, 10).map((iconData) => {
                    const IconComponent = getIconComponent(iconData.icon)
                    if (!IconComponent) return null
                    return (
                      <button
                        key={iconData.icon}
                        type="button"
                        onClick={() => window.open('/shop', '_blank')}
                        title={`${iconData.name} - ${iconData.pack_name} (${iconData.price} coins)`}
                        className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background text-foreground-muted opacity-50 transition-all hover:opacity-75 hover:border-primary/30"
                      >
                        <IconComponent size={16} />
                        <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/40">
                          <ShoppingCart size={10} className="text-white" />
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
            <a href="/shop" className="inline-flex items-center gap-2 text-xs text-foreground-muted hover:text-primary transition"><ShoppingCart size={12} />Get more icons from the Shop</a>
          </div>
        )}
      </div>

      {/* Tags */}
      <div>
        <label className="mb-2 block text-sm font-medium">Tags <span className="text-foreground-muted">({tags.length}/10)</span></label>
        <div className="flex gap-2">
          <input type="text" value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())} placeholder="Add tag..." maxLength={30}
            className="flex-1 rounded-xl border border-border bg-background px-4 py-2.5 text-foreground transition placeholder:text-foreground-muted focus:border-primary focus:outline-none" />
          <button type="button" onClick={addTag} disabled={!tagInput.trim() || tags.length >= 10} className="rounded-xl bg-surface px-4 py-2.5 text-foreground-muted transition hover:bg-card-hover disabled:opacity-50"><Plus size={18} /></button>
        </div>
        {tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {tags.map((tag) => (
              <span key={tag} className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary">
                #{tag}<button type="button" onClick={() => setTags(tags.filter(t => t !== tag))} className="transition hover:text-accent-error"><X size={12} /></button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-4 border-t border-border pt-6">
        <button type="button" onClick={onCancel} className="flex-1 rounded-xl border-2 border-border bg-background py-3 font-medium text-foreground transition hover:border-foreground-muted hover:bg-surface">Cancel</button>
        <button type="submit" disabled={submitting || !name.trim()} className="flex-1 rounded-xl bg-primary py-3 font-semibold text-white shadow-lg shadow-primary/20 transition hover:opacity-90 disabled:opacity-50">
          {submitting ? 'Saving...' : isEditing ? 'Update Habit' : 'Create Habit'}
        </button>
      </div>
    </form>
  )
}
