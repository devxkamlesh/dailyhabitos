'use client'

import { useState, useEffect } from 'react'
import { X, Sparkles, Target, Trophy, Zap, ArrowRight } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api/client'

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
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
        <div className="relative w-full max-w-2xl bg-card rounded-2xl border border-border shadow-2xl max-h-[90vh] overflow-y-auto">
          <button
            onClick={onClose}
            className="absolute right-4 top-4 rounded-lg p-2 text-foreground-muted hover:bg-surface hover:text-foreground transition"
          >
            <X size={20} />
          </button>

          <div className="p-6">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-foreground mb-2">Quick Start Templates</h2>
              <p className="text-foreground-muted">Select habits to add to your routine</p>
            </div>

            {loading ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                <p className="text-foreground-muted mt-4">Loading templates...</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
                  {templates.map((habit) => (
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
                        <div className={`rounded-lg p-2 text-2xl ${selectedHabits.has(habit.id) ? 'bg-primary/20' : 'bg-surface'}`}>
                          {habit.icon}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-foreground mb-1">{habit.name}</h3>
                          <p className="text-xs text-foreground-muted mb-2">{habit.description}</p>
                          {habit.type === 'numeric' && habit.targetValue && (
                            <span className="text-xs text-primary font-medium">
                              {habit.targetValue} {habit.targetUnit}
                            </span>
                          )}
                        </div>
                        {selectedHabits.has(habit.id) && (
                          <div className="rounded-full bg-primary p-1">
                            <ArrowRight size={14} className="text-white" />
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setStep('welcome')}
                    className="flex-1 rounded-xl border-2 border-border bg-background py-3 font-medium text-foreground transition hover:border-foreground-muted hover:bg-surface"
                  >
                    Back
                  </button>
                  <button
                    onClick={handleImport}
                    disabled={selectedHabits.size === 0}
                    className="flex-1 rounded-xl bg-primary py-3 font-semibold text-white shadow-lg shadow-primary/20 transition hover:opacity-90 disabled:opacity-50"
                  >
                    Import {selectedHabits.size > 0 ? `(${selectedHabits.size})` : ''}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-2xl bg-card rounded-2xl border border-border shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-2 text-foreground-muted hover:bg-surface hover:text-foreground transition"
        >
          <X size={20} />
        </button>

        <div className="p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-accent-purple mb-4">
              <Sparkles size={32} className="text-white" />
            </div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Welcome to DailyHabitos! 🎉</h1>
            <p className="text-foreground-muted text-lg">Let's build better habits together</p>
          </div>

          {/* Features */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="text-center p-4 rounded-xl bg-surface border border-border">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-accent-success/10 mb-3">
                <Target size={24} className="text-accent-success" />
              </div>
              <h3 className="font-semibold text-foreground mb-1">Track Habits</h3>
              <p className="text-sm text-foreground-muted">Build routines that stick</p>
            </div>

            <div className="text-center p-4 rounded-xl bg-surface border border-border">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-accent-warning/10 mb-3">
                <Zap size={24} className="text-accent-warning" />
              </div>
              <h3 className="font-semibold text-foreground mb-1">Earn Rewards</h3>
              <p className="text-sm text-foreground-muted">XP, coins, and badges</p>
            </div>

            <div className="text-center p-4 rounded-xl bg-surface border border-border">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-accent-purple/10 mb-3">
                <Trophy size={24} className="text-accent-purple" />
              </div>
              <h3 className="font-semibold text-foreground mb-1">Level Up</h3>
              <p className="text-sm text-foreground-muted">Unlock achievements</p>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-3">
            <button
              onClick={onStartTutorial}
              className="w-full rounded-xl bg-primary py-4 font-semibold text-white shadow-lg shadow-primary/20 transition hover:opacity-90 flex items-center justify-center gap-2"
            >
              <Sparkles size={18} />
              Start Interactive Tutorial
            </button>

            <button
              onClick={() => setStep('templates')}
              className="w-full rounded-xl border-2 border-primary bg-primary/5 py-4 font-semibold text-primary transition hover:bg-primary/10 flex items-center justify-center gap-2"
            >
              <Target size={18} />
              Import Popular Habits
            </button>

            <button
              onClick={() => router.push('/habits/new')}
              className="w-full rounded-xl border-2 border-border bg-background py-4 font-medium text-foreground transition hover:border-foreground-muted hover:bg-surface"
            >
              Create My First Habit
            </button>

            <button
              onClick={onClose}
              className="w-full text-sm text-foreground-muted hover:text-foreground transition py-2"
            >
              Skip for now
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
