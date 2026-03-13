'use client'

import { useState, useEffect } from 'react'
import { X, Sparkles, Target, Trophy, Zap } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api/client'
import * as LucideIcons from 'lucide-react'

interface PopularHabit {
  id: string
  name: string
  category: string
  icon: string
  type: 'boolean' | 'numeric'
  targetValue?: number | null
  targetUnit?: string | null
  description: string
}

interface WelcomeModalProps {
  onClose: () => void
  onStartTutorial: () => void
  onImportHabits: (habits: PopularHabit[]) => void
}

// Helper function to get Lucide icon component from string name
const getIconComponent = (iconName: string) => {
  // Convert kebab-case to PascalCase (e.g., 'pen-tool' -> 'PenTool')
  const pascalCase = iconName
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join('')
  
  const IconComponent = (LucideIcons as any)[pascalCase]
  return IconComponent || LucideIcons.Circle
}

export function WelcomeModal({ onClose, onStartTutorial, onImportHabits }: WelcomeModalProps) {
  const [step, setStep] = useState<'welcome' | 'templates'>('welcome')
  const [selectedHabits, setSelectedHabits] = useState<Set<string>>(new Set())
  const [templates, setTemplates] = useState<PopularHabit[]>([])
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  useEffect(() => {
    if (step === 'templates' && templates.length === 0) {
      fetchTemplates()
    }
  }, [step])

  const fetchTemplates = async () => {
    setLoading(true)
    try {
      const response = await api.templates.getAll({ popular: true })
      if (response.success && response.data) {
        const mappedTemplates = response.data.map(t => ({
          id: t.id,
          name: t.name,
          category: t.category,
          icon: t.icon,
          type: t.type,
          targetValue: t.target_value,
          targetUnit: t.target_unit,
          description: t.description,
        }))
        setTemplates(mappedTemplates)
      }
    } catch (error) {
      console.error('Failed to fetch templates:', error)
    } finally {
      setLoading(false)
    }
  }

  const toggleHabit = (id: string) => {
    const newSelected = new Set(selectedHabits)
    if (newSelected.has(id)) {
      newSelected.delete(id)
    } else {
      newSelected.add(id)
    }
    setSelectedHabits(newSelected)
  }

  const handleImport = () => {
    const habitsToImport = templates.filter(t => selectedHabits.has(t.id))
    onImportHabits(habitsToImport)
    onClose()
  }

  if (step === 'templates') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
        <div className="relative w-full max-w-3xl bg-card rounded-2xl border border-border shadow-2xl max-h-[85vh] overflow-hidden flex flex-col">
          <button
            onClick={onClose}
            className="absolute right-4 top-4 z-10 rounded-lg p-1.5 text-foreground-muted hover:bg-surface hover:text-foreground transition"
          >
            <X size={18} />
          </button>

          <div className="p-5 border-b border-border">
            <h2 className="text-xl font-bold text-foreground">Quick Start Templates</h2>
            <p className="text-sm text-foreground-muted mt-1">Select habits to add to your routine</p>
          </div>

          {loading ? (
            <div className="flex-1 flex items-center justify-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto p-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {templates.map((habit) => {
                  const IconComponent = getIconComponent(habit.icon)
                  return (
                    <button
                      key={habit.id}
                      onClick={() => toggleHabit(habit.id)}
                      className={`text-left p-4 rounded-xl border-2 transition-all ${
                        selectedHabits.has(habit.id)
                          ? 'border-primary bg-primary/10'
                          : 'border-border bg-background hover:border-primary/50'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`flex-shrink-0 ${selectedHabits.has(habit.id) ? 'scale-110' : ''} transition-transform`}>
                          <IconComponent size={32} className="text-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-foreground mb-1 truncate">{habit.name}</h3>
                          <p className="text-xs text-foreground-muted line-clamp-2 mb-2">{habit.description}</p>
                          {habit.type === 'numeric' && habit.targetValue && (
                            <span className="text-xs text-primary font-medium">
                              {habit.targetValue} {habit.targetUnit}
                            </span>
                          )}
                        </div>
                        {selectedHabits.has(habit.id) && (
                          <div className="flex-shrink-0 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                            <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                          </div>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="p-5 border-t border-border flex gap-3">
            <button
              onClick={() => setStep('welcome')}
              className="flex-1 rounded-xl border-2 border-border bg-background py-2.5 font-medium text-foreground transition hover:bg-surface"
            >
              Back
            </button>
            <button
              onClick={handleImport}
              disabled={selectedHabits.size === 0}
              className="flex-1 rounded-xl bg-primary py-2.5 font-semibold text-white shadow-lg transition hover:opacity-90 disabled:opacity-50"
            >
              Import {selectedHabits.size > 0 ? `(${selectedHabits.size})` : ''}
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-md bg-card rounded-2xl border border-border shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-3 top-3 rounded-lg p-1.5 text-foreground-muted hover:bg-surface hover:text-foreground transition"
        >
          <X size={18} />
        </button>

        <div className="p-6">
          {/* Compact Header */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-accent-purple mb-3 shadow-lg">
              <Sparkles size={32} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-1">Welcome to DailyHabitos! 🎉</h1>
            <p className="text-sm text-foreground-muted">Let's build better habits together</p>
          </div>

          {/* Compact Features */}
          <div className="grid grid-cols-3 gap-3 mb-6">
            <div className="text-center p-3 rounded-xl bg-surface/50 border border-border">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-accent-success/10 mb-2">
                <Target size={20} className="text-accent-success" />
              </div>
              <h3 className="font-semibold text-foreground text-xs mb-1">Track Habits</h3>
              <p className="text-[10px] text-foreground-muted leading-tight">Build routines</p>
            </div>

            <div className="text-center p-3 rounded-xl bg-surface/50 border border-border">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-accent-warning/10 mb-2">
                <Zap size={20} className="text-accent-warning" />
              </div>
              <h3 className="font-semibold text-foreground text-xs mb-1">Earn Rewards</h3>
              <p className="text-[10px] text-foreground-muted leading-tight">XP & coins</p>
            </div>

            <div className="text-center p-3 rounded-xl bg-surface/50 border border-border">
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-accent-purple/10 mb-2">
                <Trophy size={20} className="text-accent-purple" />
              </div>
              <h3 className="font-semibold text-foreground text-xs mb-1">Level Up</h3>
              <p className="text-[10px] text-foreground-muted leading-tight">Achievements</p>
            </div>
          </div>

          {/* Compact Actions */}
          <div className="space-y-2.5">
            <button
              onClick={onStartTutorial}
              className="w-full rounded-xl bg-primary py-3 font-semibold text-white shadow-lg shadow-primary/20 transition hover:opacity-90 flex items-center justify-center gap-2 text-sm"
            >
              <Sparkles size={16} />
              Start Interactive Tutorial
            </button>

            <button
              onClick={() => setStep('templates')}
              className="w-full rounded-xl border-2 border-primary bg-primary/5 py-3 font-semibold text-primary transition hover:bg-primary/10 flex items-center justify-center gap-2 text-sm"
            >
              <Target size={16} />
              Import Popular Habits
            </button>

            <button
              onClick={() => router.push('/habits/new')}
              className="w-full rounded-xl border-2 border-border bg-background py-3 font-medium text-foreground transition hover:border-foreground-muted hover:bg-surface text-sm"
            >
              Create My First Habit
            </button>

            <button
              onClick={onClose}
              className="w-full text-xs text-foreground-muted hover:text-foreground transition py-2"
            >
              Skip for now
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
