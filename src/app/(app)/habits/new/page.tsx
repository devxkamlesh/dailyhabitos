'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Plus, Zap, CheckCircle2, Star, ShoppingCart, Clock, Calendar, X, AlertCircle } from 'lucide-react'
import * as LucideIcons from 'lucide-react'
import type { HabitCategory, HabitType, HabitFrequency } from '@/types/database'
import type { CreateHabitRequest } from '@/types/api'
import { useInventory } from '@/lib/hooks/use-inventory'
import { api } from '@/lib/api/client'
import { categories, frequencies, habitTypes, predefinedUnits, dayNames, habitColors, timePresets } from '@/components/features/habits/habitFormConfig'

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

function addMinutesToTime(time: string, minutes: number): string {
  const [hours, mins] = time.split(':').map(Number)
  const totalMinutes = hours * 60 + mins + minutes
  const newHours = Math.floor(totalMinutes / 60) % 24
  const newMins = totalMinutes % 60
  return `${String(newHours).padStart(2, '0')}:${String(newMins).padStart(2, '0')}`
}

export default function NewHabitPage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<HabitCategory>('general')
  const [type, setType] = useState<HabitType>('boolean')
  const [targetValue, setTargetValue] = useState<number>(30)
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
  const [usedTimes, setUsedTimes] = useState<{ time: string; habitName: string }[]>([])
  const { icons, loading: iconsLoading } = useInventory()

  const actualUnit = targetUnit === 'other' ? customUnit : targetUnit
  const isFocusHabit = actualUnit === 'minutes'

  // Fetch existing habit times to prevent duplicates
  useEffect(() => {
    const fetchUsedTimes = async () => {
      try {
        const res = await api.habits.getAll()
        if (res.success && res.data) {
          const times = res.data
            .filter(h => h.start_time && h.is_active)
            .map(h => ({ time: h.start_time as string, habitName: h.name }))
          setUsedTimes(times)
        }
      } catch (e) {
        console.error('Failed to fetch habits:', e)
      }
    }
    fetchUsedTimes()
  }, [])

  useEffect(() => {
    if (frequency === 'daily') setDaysOfWeek([1, 2, 3, 4, 5, 6, 7])
    else if (frequency === 'weekdays') setDaysOfWeek([1, 2, 3, 4, 5])
    else if (frequency === 'weekends') setDaysOfWeek([6, 7])
  }, [frequency])

  // Auto-set end_time when start_time changes (for focus habits)
  useEffect(() => {
    if (startTime && isFocusHabit) {
      const duration = Math.max(targetValue || 30, 30)
      setEndTime(addMinutesToTime(startTime, duration))
    }
  }, [startTime, targetValue, isFocusHabit])

  // Ensure minimum 30 minutes for focus habits
  useEffect(() => {
    if (isFocusHabit && targetValue < 30) {
      setTargetValue(30)
    }
  }, [isFocusHabit, targetValue])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    
    if (!name.trim()) { setError('Habit name is required'); return }
    if (type === 'numeric' && (!targetValue || targetValue <= 0)) { setError('Target value must be greater than 0'); return }
    if (type === 'numeric' && !actualUnit) { setError('Please select a unit'); return }
    if (isFocusHabit && targetValue < 30) { setError('Minimum focus time is 30 minutes'); return }
    if (startTime && endTime && startTime >= endTime) { setError('End time must be after start time'); return }
    if (startDate && endDate && startDate >= endDate) { setError('End date must be after start date'); return }
    
    const conflictingHabit = usedTimes.find(t => t.time === startTime)
    if (startTime && conflictingHabit) { 
      setError(`Time ${startTime} is already used by "${conflictingHabit.habitName}". Please choose a different time.`)
      return 
    }
    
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
    
    const result = await api.habits.create(data)
    if (result.success) {
      router.push('/habits')
    } else {
      setError(result.error || 'Failed to create habit')
    }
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
    const conflict = usedTimes.find(t => t.time === time)
    if (conflict) {
      setError(`Time ${time} is used by "${conflict.habitName}". Choose another time.`)
      return
    }
    setStartTime(time)
    setReminderTime(time)
    setError(null)
  }

  const isTimeUsed = (time: string) => usedTimes.some(t => t.time === time)
  const getConflictingHabit = (time: string) => usedTimes.find(t => t.time === time)

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-4 py-8">
        {/* Header */}
        <div className="mb-8 flex items-center gap-4">
          <Link href="/habits" className="rounded-xl border border-border bg-card p-2.5 hover:bg-surface transition">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Create New Habit</h1>
            <p className="text-sm text-foreground-muted">Build a new routine to track</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {error && (
            <div className="flex items-center gap-3 rounded-xl bg-accent-error/10 p-4 text-sm text-accent-error">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          {/* Basic Info */}
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">Basic Information</h2>
            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium">Habit Name *</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Morning Meditation" maxLength={100}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground transition placeholder:text-foreground-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" autoFocus />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium">Description</label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Why is this habit important to you?" maxLength={500} rows={2}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground transition placeholder:text-foreground-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none" />
              </div>
            </div>
          </div>

          {/* Category */}
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">Category</h2>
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
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">Tracking Type</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {habitTypes.map((t) => (
                <label key={t.value} className={`flex cursor-pointer items-center gap-4 rounded-xl border-2 p-4 transition-all ${type === t.value ? 'border-primary bg-primary/10' : 'border-border bg-background hover:border-primary/50'}`}>
                  <input type="radio" checked={type === t.value} onChange={() => setType(t.value)} className="h-4 w-4 accent-primary" />
                  <div className="flex-1"><div className="font-medium">{t.label}</div><div className="text-sm text-foreground-muted">{t.desc}</div></div>
                </label>
              ))}
            </div>

            {type === 'numeric' && (
              <div className="mt-6 rounded-xl border border-border bg-surface p-5">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium">{isFocusHabit ? 'Target Time (minutes) *' : 'Target Value *'}</label>
                    <input type="number" value={targetValue} onChange={(e) => setTargetValue(Math.max(isFocusHabit ? 30 : 1, parseInt(e.target.value) || 1))} min={isFocusHabit ? 30 : 1} max={10000}
                      className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
                    {isFocusHabit && <p className="mt-1 text-xs text-foreground-muted">Minimum 30 minutes for focus habits</p>}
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

            {type === 'numeric' && isFocusHabit && (
              <div className="mt-4 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-blue-500/20 p-2"><Zap size={18} className="text-blue-400" /></div>
                  <div><h3 className="font-medium">Focus Integration Enabled</h3><p className="text-sm text-foreground-muted">Earn 20 XP + 3 coins per completion. End time auto-calculated.</p></div>
                </div>
              </div>
            )}
          </div>

          {/* Time Window */}
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><Clock size={20} />Time Window</h2>
            
            {/* Anytime Toggle - Only show for numeric type */}
            {type === 'numeric' && (
              <div className="mb-4">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStartTime('')
                      setEndTime('')
                      setReminderTime('')
                    }}
                    className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-all ${
                      !startTime && !endTime
                        ? 'border-primary bg-primary text-white'
                        : 'border-border bg-background text-foreground-muted hover:border-primary/50'
                    }`}
                  >
                    <Star size={16} /> Anytime (Flexible)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!startTime) setStartTime('09:00')
                    }}
                    className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-all ${
                      startTime
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-background text-foreground-muted hover:border-primary/50'
                    }`}
                  >
                    <Clock size={16} /> Scheduled Time
                  </button>
                </div>
                <p className="mt-2 text-xs text-foreground-muted">
                  {!startTime && !endTime 
                    ? 'Perfect for habits like "Drink water", "Take vitamins" that can be done anytime during the day.'
                    : 'Set a specific time window for habits like "Morning meditation", "Evening workout".'
                  }
                </p>
              </div>
            )}

            {/* For boolean type, always show scheduled time inputs */}
            {type === 'boolean' && !startTime && (
              <div className="mb-4">
                <p className="text-sm text-foreground-muted mb-3">Set when you want to do this habit:</p>
              </div>
            )}

            {/* Time inputs - show for boolean always, for numeric only when scheduled */}
            {(type === 'boolean' || startTime || endTime) && (
              <>
                <div className="mb-4">
                  <p className="mb-2 text-sm text-foreground-muted">Quick select:</p>
                  <div className="flex flex-wrap gap-2">
                    {timePresets.map((preset) => (
                      <button key={preset.time} type="button" onClick={() => applyTimePreset(preset.time)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${startTime === preset.time ? 'border-primary bg-primary/10 text-primary' : isTimeUsed(preset.time) ? 'border-border bg-surface text-foreground-muted opacity-50 cursor-not-allowed line-through' : 'border-border bg-background text-foreground-muted hover:border-primary/50'}`}
                        disabled={isTimeUsed(preset.time)}>
                        {preset.label} {isTimeUsed(preset.time) && '(used)'}
                      </button>
                    ))}
                  </div>
                  {usedTimes.length > 0 && (
                    <div className="mt-3 p-3 bg-surface/50 rounded-lg">
                      <p className="text-[10px] font-medium text-foreground-muted mb-2">Already scheduled times:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {usedTimes.slice(0, 8).map((item, i) => (
                          <span key={i} className="inline-flex items-center gap-1 px-2 py-1 bg-accent-warning/10 text-accent-warning text-[10px] rounded-md">
                            <Clock size={10} />
                            {item.time} - {item.habitName.length > 15 ? item.habitName.slice(0, 15) + '...' : item.habitName}
                          </span>
                        ))}
                        {usedTimes.length > 8 && (
                          <span className="px-2 py-1 text-[10px] text-foreground-muted">+{usedTimes.length - 8} more</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                <div className="grid gap-4 md:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium">Start Time</label>
                    <div className="relative">
                      <input type="time" value={startTime} onChange={(e) => {
                        const newTime = e.target.value
                        setStartTime(newTime)
                        const conflict = getConflictingHabit(newTime)
                        if (conflict) {
                          setError(`Time ${newTime} is used by "${conflict.habitName}". Choose a different time.`)
                        } else {
                          setError(null)
                        }
                      }}
                        className={`w-full rounded-xl border bg-background px-4 py-2.5 text-foreground transition focus:outline-none ${
                          startTime && isTimeUsed(startTime) 
                            ? 'border-accent-error focus:border-accent-error' 
                            : 'border-border focus:border-primary'
                        }`} />
                      {startTime && isTimeUsed(startTime) && (
                        <div className="absolute right-3 top-1/2 -translate-y-1/2">
                          <AlertCircle size={16} className="text-accent-error" />
                        </div>
                      )}
                    </div>
                    {startTime && getConflictingHabit(startTime) && (
                      <p className="mt-1 text-xs text-accent-error">
                        Used by "{getConflictingHabit(startTime)?.habitName}"
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium">End Time {isFocusHabit && <span className="text-xs text-foreground-muted">(auto)</span>}</label>
                    <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} disabled={isFocusHabit}
                      className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-foreground transition focus:border-primary focus:outline-none disabled:opacity-60" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium">Reminder Time</label>
                    <input type="time" value={reminderTime} onChange={(e) => setReminderTime(e.target.value)}
                      className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-foreground transition focus:border-primary focus:outline-none" />
                  </div>
                </div>
              </>
            )}

            {/* Reminder only for anytime numeric habits */}
            {type === 'numeric' && !startTime && !endTime && (
              <div className="mt-4 p-4 bg-surface/50 rounded-xl">
                <label className="mb-1.5 block text-sm font-medium">Daily Reminder (Optional)</label>
                <p className="mb-2 text-xs text-foreground-muted">Get a reminder to complete this habit</p>
                <input type="time" value={reminderTime} onChange={(e) => setReminderTime(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-foreground transition focus:border-primary focus:outline-none" />
              </div>
            )}
          </div>

          {/* Habit Duration */}
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold"><Calendar size={20} />Habit Duration</h2>
            <p className="mb-4 text-sm text-foreground-muted">Optional. Set for time-limited challenges like "30-day challenge"</p>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Start Date</label>
                <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-foreground transition focus:border-primary focus:outline-none" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">End Date</label>
                <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-foreground transition focus:border-primary focus:outline-none" />
              </div>
            </div>
          </div>

          {/* Frequency */}
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">Frequency</h2>
            <div className="flex flex-wrap gap-2">
              {frequencies.map((freq) => (
                <button key={freq.value} type="button" onClick={() => setFrequency(freq.value)}
                  className={`rounded-xl border px-4 py-2 text-sm font-medium transition-all ${frequency === freq.value ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background text-foreground-muted hover:border-primary/50'}`}>
                  {freq.label}
                </button>
              ))}
            </div>
            {frequency === 'custom' && (
              <div className="mt-4">
                <label className="mb-2 block text-sm font-medium">Select Days</label>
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
          </div>

          {/* Appearance */}
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">Appearance</h2>
            
            {/* Color */}
            <div className="mb-6">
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
              <label className="mb-3 block text-sm font-medium">Icon {icons.unlocked.length > 0 && <span className="ml-2 text-xs text-primary">+{icons.unlocked.length} unlocked</span>}</label>
              {iconsLoading ? <div className="text-sm text-foreground-muted">Loading icons...</div> : (
                <div className="space-y-4">
                  <div>
                    <p className="mb-2 text-xs text-foreground-muted">Default Icons</p>
                    <div className="flex flex-wrap gap-2">
                      {icons.default.map((iconData) => {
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
                  {icons.unlocked.length > 0 && (
                    <div>
                      <p className="mb-2 flex items-center gap-1 text-xs text-primary"><Star size={12} />Unlocked Icons</p>
                      <div className="flex flex-wrap gap-2">
                        {icons.unlocked.map((iconData) => {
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
                  <Link href="/shop" className="inline-flex items-center gap-2 text-xs text-foreground-muted hover:text-primary transition"><ShoppingCart size={12} />Get more icons from the Shop</Link>
                </div>
              )}
            </div>
          </div>

          {/* Tags */}
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">Tags <span className="text-sm font-normal text-foreground-muted">({tags.length}/10)</span></h2>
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
          <div className="flex gap-4">
            <Link href="/habits" className="flex-1 rounded-xl border-2 border-border bg-background py-3.5 text-center font-medium text-foreground transition hover:border-foreground-muted hover:bg-surface">
              Cancel
            </Link>
            <button type="submit" disabled={submitting || !name.trim()} className="flex-1 rounded-xl bg-primary py-3.5 font-semibold text-white shadow-lg shadow-primary/20 transition hover:opacity-90 disabled:opacity-50">
              {submitting ? 'Creating...' : 'Create Habit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
