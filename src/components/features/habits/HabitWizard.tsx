'use client'

import { useState, useEffect } from 'react'
import { ArrowLeft, ArrowRight, Check, Zap, AlertTriangle } from 'lucide-react'
import * as LucideIcons from 'lucide-react'
import type { HabitCategory, HabitType, HabitFrequency } from '@/types/database'
import type { CreateHabitRequest } from '@/types/api'
import { useInventory } from '@/lib/hooks/use-inventory'
import { categories, frequencies, habitTypes, predefinedUnits, dayNames, habitColors } from './habitFormConfig'

interface HabitWizardProps {
  onSubmit: (data: CreateHabitRequest) => Promise<boolean>
  onCancel: () => void
}

function getIconComponent(iconName: string | any) {
  if (typeof iconName !== 'string') return null
  if (!iconName) return null
  const pascalCase = iconName.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('')
  return (LucideIcons as any)[pascalCase] || null
}

export function HabitWizard({ onSubmit, onCancel }: HabitWizardProps) {
  const [step, setStep] = useState(1)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Form state
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<HabitCategory>('general')
  const [type, setType] = useState<HabitType>('boolean')
  const [targetValue, setTargetValue] = useState<number>(1)
  const [targetUnit, setTargetUnit] = useState('')
  const [customUnit, setCustomUnit] = useState('')
  const [frequency, setFrequency] = useState<HabitFrequency>('daily')
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([1, 2, 3, 4, 5, 6, 7])
  const [reminderTime, setReminderTime] = useState<string>('')
  const [color, setColor] = useState<string>('#6366f1')
  const [icon, setIcon] = useState<string>('check')

  const { icons, loading: iconsLoading } = useInventory()
  const actualUnit = targetUnit === 'other' ? customUnit : targetUnit
  const isFocusHabit = actualUnit === 'minutes'

  useEffect(() => {
    if (frequency === 'daily') setDaysOfWeek([1, 2, 3, 4, 5, 6, 7])
    else if (frequency === 'weekdays') setDaysOfWeek([1, 2, 3, 4, 5])
    else if (frequency === 'weekends') setDaysOfWeek([6, 7])
  }, [frequency])

  const toggleDay = (day: number) => {
    setDaysOfWeek(prev => prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day].sort())
  }

  const handleSubmit = async () => {
    setError(null)
    if (!name.trim()) {
      setError('Habit name is required')
      return
    }

    if (type === 'numeric' && (!targetValue || targetValue <= 0)) {
      setError('Target value must be greater than 0')
      return
    }

    if (type === 'numeric' && !actualUnit) {
      setError('Please select a unit')
      return
    }

    setSubmitting(true)

    const habitData: CreateHabitRequest = {
      name: name.trim(),
      description: description.trim() || undefined,
      category,
      type,
      target_value: type === 'numeric' ? targetValue : undefined,
      target_unit: type === 'numeric' ? actualUnit : undefined,
      frequency,
      days_of_week: frequency === 'custom' ? daysOfWeek : undefined,
      reminder_time: reminderTime || undefined,
      color,
      icon,
      xp_reward: 10,
    }

    const success = await onSubmit(habitData)
    setSubmitting(false)

    if (!success) {
      setError('Failed to create habit. Please try again.')
    }
  }

  const canProceed = () => {
    if (step === 1) return name.trim().length > 0
    if (step === 2 && type === 'numeric') return targetValue > 0 && actualUnit.length > 0
    return true
  }

  const totalSteps = 4

  return (
    <div className="space-y-6">
      {/* Progress Indicator */}
      <div>
        <h2 className="text-xl font-semibold text-foreground mb-2">Create New Habit</h2>
        <div className="flex items-center gap-2">
          {[1, 2, 3, 4].map((s) => (
            <div key={s} className="flex-1">
              <div className={`h-2 rounded-full transition-all ${s <= step ? 'bg-primary' : 'bg-surface'}`} />
            </div>
          ))}
        </div>
        <div className="mt-2 text-sm text-foreground-muted">
          Step {step} of {totalSteps}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-accent-error/20 bg-accent-error/10 p-4 text-sm text-accent-error">
          {error}
        </div>
      )}

      {/* Step Content */}
      <div className="min-h-[400px]">
        {step === 1 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-foreground">Basic Information</h3>
            
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">Habit Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Morning Exercise"
                maxLength={100}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground transition placeholder:text-foreground-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">Description (Optional)</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What is this habit about?"
                rows={3}
                maxLength={500}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground transition placeholder:text-foreground-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">Category *</label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {categories.map((cat) => {
                  const Icon = cat.icon
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => setCategory(cat.value)}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm transition-all ${
                        category === cat.value
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border bg-background text-foreground-muted hover:border-primary/50'
                      }`}
                    >
                      <Icon size={16} />
                      {cat.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-foreground">Tracking Settings</h3>
            
            <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-3 text-xs text-foreground-muted">
              <p className="flex items-center gap-2">
                <AlertTriangle size={14} className="text-blue-400" />
                <span>You can change the tracking type later if needed, but your progress history will be preserved.</span>
              </p>
            </div>
            
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">How do you want to track this habit? *</label>
              <div className="grid grid-cols-1 gap-3">
                {habitTypes.map((ht) => (
                  <button
                    key={ht.value}
                    type="button"
                    onClick={() => setType(ht.value)}
                    className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${
                      type === ht.value
                        ? 'border-primary bg-primary/10'
                        : 'border-border bg-background hover:border-primary/50'
                    }`}
                  >
                    <div className="flex-1">
                      <div className={`font-medium ${type === ht.value ? 'text-primary' : 'text-foreground'}`}>
                        {ht.label}
                      </div>
                      <div className="text-sm text-foreground-muted">{ht.desc}</div>
                    </div>
                    {type === ht.value && <Check size={20} className="text-primary" />}
                  </button>
                ))}
              </div>
            </div>

            {type === 'numeric' && (
              <>
                <div>
                  <label className="mb-2 block text-sm font-medium text-foreground">Target Value *</label>
                  <input
                    type="number"
                    value={targetValue}
                    onChange={(e) => setTargetValue(parseInt(e.target.value) || 0)}
                    min="1"
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-foreground">Unit *</label>
                  <div className="flex flex-wrap gap-2">
                    {predefinedUnits.map((unit) => {
                      const Icon = unit.icon
                      return (
                        <button
                          key={unit.value}
                          type="button"
                          onClick={() => setTargetUnit(unit.value)}
                          className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm transition-all ${
                            targetUnit === unit.value
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-border bg-background text-foreground-muted hover:border-primary/50'
                          }`}
                        >
                          <Icon size={14} />
                          {unit.label}
                        </button>
                      )
                    })}
                  </div>
                  {targetUnit === 'other' && (
                    <input
                      type="text"
                      value={customUnit}
                      onChange={(e) => setCustomUnit(e.target.value)}
                      placeholder="Enter your unit"
                      maxLength={50}
                      className="mt-3 w-full rounded-xl border border-border bg-background px-4 py-3 text-foreground transition placeholder:text-foreground-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  )}
                </div>

                {isFocusHabit && (
                  <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-blue-500/20 p-2">
                        <Zap size={18} className="text-blue-400" />
                      </div>
                      <div>
                        <h4 className="font-medium text-foreground">Focus Integration</h4>
                        <p className="text-sm text-foreground-muted">Auto-enabled. Earn 20 XP + 3 coins per completion.</p>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-foreground">Schedule (Optional)</h3>
            <p className="text-sm text-foreground-muted">When do you want to do this habit?</p>

            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">Frequency</label>
              <div className="flex flex-wrap gap-2">
                {frequencies.map((freq) => (
                  <button
                    key={freq.value}
                    type="button"
                    onClick={() => setFrequency(freq.value)}
                    className={`rounded-xl border px-4 py-2 text-sm font-medium transition-all ${
                      frequency === freq.value
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-background text-foreground-muted hover:border-primary/50'
                    }`}
                  >
                    {freq.label}
                  </button>
                ))}
              </div>
            </div>

            {frequency === 'custom' && (
              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">Select Days</label>
                <div className="flex gap-2">
                  {dayNames.map((day, index) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(index + 1)}
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border text-sm font-medium transition-all ${
                        daysOfWeek.includes(index + 1)
                          ? 'border-primary bg-primary text-white'
                          : 'border-border bg-background text-foreground-muted hover:border-primary/50'
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">Reminder Time (Optional)</label>
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-foreground transition focus:border-primary focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setStep(4)}
              className="text-sm text-foreground-muted hover:text-foreground"
            >
              Skip this step →
            </button>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-foreground">Customize (Optional)</h3>
            <p className="text-sm text-foreground-muted">Make your habit unique!</p>

            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">Color</label>
              <div className="flex flex-wrap gap-3">
                {habitColors.slice(0, 8).map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setColor(c.value)}
                    style={{ backgroundColor: c.value }}
                    title={c.label}
                    className={`relative h-9 w-9 rounded-xl transition-all ${
                      color === c.value ? 'ring-2 ring-white ring-offset-2 ring-offset-background scale-110' : 'hover:scale-105'
                    }`}
                  >
                    {color === c.value && <Check size={14} className="absolute inset-0 m-auto text-white drop-shadow-md" />}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">Icon</label>
              {iconsLoading ? (
                <div className="text-sm text-foreground-muted">Loading icons...</div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {icons.default.slice(0, 10).map((iconData) => {
                    const IconComponent = getIconComponent(iconData.icon)
                    if (!IconComponent) return null
                    return (
                      <button
                        key={iconData.icon}
                        type="button"
                        onClick={() => setIcon(iconData.icon)}
                        title={iconData.name}
                        className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all ${
                          icon === iconData.icon
                            ? 'border-primary bg-primary/10 text-primary scale-110'
                            : 'border-border bg-background text-foreground-muted hover:border-primary/50'
                        }`}
                      >
                        <IconComponent size={16} />
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex gap-3">
        {step > 1 && (
          <button
            onClick={() => setStep(step - 1)}
            className="flex items-center gap-2 rounded-xl border-2 border-border bg-background px-6 py-3 font-medium text-foreground transition hover:border-foreground-muted hover:bg-surface"
          >
            <ArrowLeft size={16} />
            Back
          </button>
        )}
        
        {step === 1 && (
          <button
            onClick={onCancel}
            className="flex-1 rounded-xl border-2 border-border bg-background py-3 font-medium text-foreground transition hover:border-foreground-muted hover:bg-surface"
          >
            Cancel
          </button>
        )}

        {step < totalSteps ? (
          <button
            onClick={() => setStep(step + 1)}
            disabled={!canProceed()}
            className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-primary py-3 font-semibold text-white shadow-lg shadow-primary/20 transition hover:opacity-90 disabled:opacity-50"
          >
            Next
            <ArrowRight size={16} />
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={submitting || !canProceed()}
            className="flex-1 rounded-xl bg-primary py-3 font-semibold text-white shadow-lg shadow-primary/20 transition hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? 'Creating...' : 'Create Habit'}
          </button>
        )}
      </div>
    </div>
  )
}
