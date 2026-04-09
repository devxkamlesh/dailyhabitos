'use client'

import { useState, useEffect } from 'react'
import { ArrowLeft, ArrowRight, Check, Zap, Info, Sparkles } from 'lucide-react'
import * as LucideIcons from 'lucide-react'
import type { HabitCategory, HabitType, HabitFrequency } from '@/types/database'
import type { CreateHabitRequest } from '@/types/api'
import { useInventory } from '@/lib/hooks/use-inventory'
import { categories, frequencies, habitTypes, predefinedUnits, dayNames, habitColors } from './habitFormConfig'

interface HabitWizardV2Props {
  onSubmit: (data: CreateHabitRequest) => Promise<boolean>
  onCancel: () => void
}

function getIconComponent(iconName: string | any) {
  if (typeof iconName !== 'string') return null
  if (!iconName) return null
  const pascalCase = iconName.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join('')
  return (LucideIcons as any)[pascalCase] || null
}

export function HabitWizardV2({ onSubmit, onCancel }: HabitWizardV2Props) {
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

  const totalSteps = 3 // Reduced from 4 to 3

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Simplified Progress */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground transition-all">
            {step === 1 && 'Name & Category'}
            {step === 2 && 'Tracking Type'}
            {step === 3 && 'Schedule & Style'}
          </h2>
          <p className="text-sm text-foreground-muted mt-0.5">Step {step} of {totalSteps}</p>
        </div>
        <div className="flex gap-1.5">
          {[1, 2, 3].map((s) => (
            <div 
              key={s} 
              className={`h-1.5 w-8 rounded-full transition-all duration-300 ${s <= step ? 'bg-primary' : 'bg-surface'}`} 
            />
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-accent-error/20 bg-accent-error/10 p-3 text-sm text-accent-error animate-in fade-in slide-in-from-top-2 duration-300">
          {error}
        </div>
      )}

      {/* Step Content */}
      <div className="min-h-[420px]">
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">
                What habit do you want to build? <span className="text-accent-error">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Morning Exercise, Read 30 minutes, Drink Water"
                maxLength={100}
                autoFocus
                className="w-full rounded-xl border border-border bg-input px-4 py-3 text-foreground transition placeholder:text-foreground-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <p className="mt-1.5 text-xs text-foreground-muted">Keep it simple and specific</p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">
                Description <span className="text-foreground-muted text-xs">(optional)</span>
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Why is this habit important to you?"
                rows={2}
                maxLength={500}
                className="w-full rounded-xl border border-border bg-input px-4 py-2.5 text-foreground transition placeholder:text-foreground-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">
                Category <span className="text-accent-error">*</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {categories.map((cat) => {
                  const Icon = cat.icon
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => setCategory(cat.value)}
                      className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-sm transition-all ${
                        category === cat.value
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border bg-card text-foreground-muted hover:border-primary/50 hover:text-foreground'
                      }`}
                    >
                      <Icon size={18} />
                      <span className="text-xs font-medium">{cat.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-3 flex items-start gap-2">
              <Info size={16} className="text-blue-400 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-foreground-muted">
                You can change this later without losing your progress history.
              </p>
            </div>
            
            <div>
              <label className="mb-3 block text-sm font-medium text-foreground">
                How do you want to track this? <span className="text-accent-error">*</span>
              </label>
              <div className="space-y-2">
                {habitTypes.map((ht) => (
                  <button
                    key={ht.value}
                    type="button"
                    onClick={() => setType(ht.value)}
                    className={`w-full flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${
                      type === ht.value
                        ? 'border-primary bg-primary/5'
                        : 'border-border bg-card hover:border-primary/30'
                    }`}
                  >
                    <div className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                      type === ht.value ? 'border-primary bg-primary' : 'border-border'
                    }`}>
                      {type === ht.value && <Check size={12} className="text-white" />}
                    </div>
                    <div className="flex-1">
                      <div className={`font-medium text-sm ${type === ht.value ? 'text-primary' : 'text-foreground'}`}>
                        {ht.label}
                      </div>
                      <div className="text-xs text-foreground-muted mt-0.5">{ht.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {type === 'numeric' && (
              <div className="space-y-4 pt-2">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-foreground">
                      Target <span className="text-accent-error">*</span>
                    </label>
                    <input
                      type="number"
                      value={targetValue}
                      onChange={(e) => setTargetValue(parseInt(e.target.value) || 0)}
                      min="1"
                      className="w-full rounded-xl border border-border bg-input px-4 py-2.5 text-foreground transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-foreground">
                      Unit <span className="text-accent-error">*</span>
                    </label>
                    <select
                      value={targetUnit}
                      onChange={(e) => setTargetUnit(e.target.value)}
                      className="w-full rounded-xl border border-border bg-input px-4 py-2.5 text-foreground transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      <option value="">Select...</option>
                      {predefinedUnits.map((unit) => (
                        <option key={unit.value} value={unit.value}>{unit.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {targetUnit === 'other' && (
                  <input
                    type="text"
                    value={customUnit}
                    onChange={(e) => setCustomUnit(e.target.value)}
                    placeholder="Enter your custom unit"
                    maxLength={50}
                    className="w-full rounded-xl border border-border bg-input px-4 py-2.5 text-foreground transition placeholder:text-foreground-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                )}

                {isFocusHabit && (
                  <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-3 flex items-center gap-3">
                    <div className="rounded-lg bg-blue-500/20 p-2">
                      <Zap size={16} className="text-blue-400" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">Focus Mode Enabled</p>
                      <p className="text-xs text-foreground-muted">Earn 20 XP per completion</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">
                When do you want to do this?
              </label>
              <div className="flex flex-wrap gap-2">
                {frequencies.map((freq) => (
                  <button
                    key={freq.value}
                    type="button"
                    onClick={() => setFrequency(freq.value)}
                    className={`rounded-lg border px-3 py-2 text-sm font-medium transition-all ${
                      frequency === freq.value
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-card text-foreground-muted hover:border-primary/30'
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
                      className={`flex h-10 w-10 items-center justify-center rounded-lg border text-sm font-medium transition-all ${
                        daysOfWeek.includes(index + 1)
                          ? 'border-primary bg-primary text-white'
                          : 'border-border bg-card text-foreground-muted hover:border-primary/30'
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">
                Reminder Time <span className="text-foreground-muted text-xs">(optional)</span>
              </label>
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="w-full rounded-xl border border-border bg-input px-4 py-2.5 text-foreground transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <div className="border-t border-border pt-4">
              <label className="mb-3 block text-sm font-medium text-foreground">
                Customize Appearance <span className="text-foreground-muted text-xs">(optional)</span>
              </label>
              
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-foreground-muted mb-2">Color</p>
                  <div className="flex flex-wrap gap-2">
                    {habitColors.slice(0, 8).map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setColor(c.value)}
                        style={{ backgroundColor: c.value }}
                        title={c.label}
                        className={`relative h-8 w-8 rounded-lg transition-all ${
                          color === c.value ? 'ring-2 ring-primary ring-offset-2 ring-offset-background scale-110' : 'hover:scale-105'
                        }`}
                      >
                        {color === c.value && <Check size={12} className="absolute inset-0 m-auto text-white drop-shadow-md" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs text-foreground-muted mb-2">Icon</p>
                  {iconsLoading ? (
                    <div className="text-xs text-foreground-muted">Loading...</div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {icons.default.slice(0, 12).map((iconData) => {
                        const IconComponent = getIconComponent(iconData.icon)
                        if (!IconComponent) return null
                        return (
                          <button
                            key={iconData.icon}
                            type="button"
                            onClick={() => setIcon(iconData.icon)}
                            title={iconData.name}
                            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-all ${
                              icon === iconData.icon
                                ? 'border-primary bg-primary/10 text-primary scale-110'
                                : 'border-border bg-card text-foreground-muted hover:border-primary/30'
                            }`}
                          >
                            <IconComponent size={14} />
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between pt-4 border-t border-border">
        <button
          type="button"
          onClick={step === 1 ? onCancel : () => setStep(step - 1)}
          className="flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-foreground-muted hover:text-foreground transition"
        >
          <ArrowLeft size={16} />
          {step === 1 ? 'Cancel' : 'Back'}
        </button>

        {step < totalSteps ? (
          <button
            type="button"
            onClick={() => setStep(step + 1)}
            disabled={!canProceed()}
            className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
            <ArrowRight size={16} />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || !canProceed()}
            className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <>Creating...</>
            ) : (
              <>
                <Sparkles size={16} />
                Create Habit
              </>
            )}
          </button>
        )}
      </div>
    </div>
  )
}
