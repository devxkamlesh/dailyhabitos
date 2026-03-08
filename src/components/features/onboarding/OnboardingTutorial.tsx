'use client'

import { useState } from 'react'
import { X, ArrowRight, Check, Target, Zap, Trophy } from 'lucide-react'

interface OnboardingTutorialProps {
  onComplete: () => void
  onSkip: () => void
}

const TUTORIAL_STEPS = [
  {
    title: 'Create Your First Habit',
    description: 'Start by creating a habit you want to track. It can be anything - exercise, reading, meditation, or drinking water.',
    icon: Target,
    color: 'text-primary',
    bgColor: 'bg-primary/10',
    action: 'Create Habit',
    actionLink: '/habits/new',
  },
  {
    title: 'Complete It Daily',
    description: 'Mark your habit as complete each day. Build consistency and watch your streak grow!',
    icon: Check,
    color: 'text-accent-success',
    bgColor: 'bg-accent-success/10',
    action: 'View Habits',
    actionLink: '/habits',
  },
  {
    title: 'Earn Rewards',
    description: 'Every completion earns you XP and coins. Level up, unlock achievements, and compete on leaderboards!',
    icon: Trophy,
    color: 'text-accent-warning',
    bgColor: 'bg-accent-warning/10',
    action: 'See Rewards',
    actionLink: '/profile',
  },
]

export function OnboardingTutorial({ onComplete, onSkip }: OnboardingTutorialProps) {
  const [currentStep, setCurrentStep] = useState(0)
  const step = TUTORIAL_STEPS[currentStep]
  const Icon = step.icon

  const handleNext = () => {
    if (currentStep < TUTORIAL_STEPS.length - 1) {
      setCurrentStep(currentStep + 1)
    } else {
      onComplete()
    }
  }

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="relative w-full max-w-lg bg-card rounded-2xl border border-border shadow-2xl">
        <button
          onClick={onSkip}
          className="absolute right-4 top-4 rounded-lg p-2 text-foreground-muted hover:bg-surface hover:text-foreground transition"
        >
          <X size={20} />
        </button>

        <div className="p-8">
          {/* Progress */}
          <div className="mb-6">
            <div className="flex gap-2 mb-2">
              {TUTORIAL_STEPS.map((_, index) => (
                <div
                  key={index}
                  className={`h-1.5 flex-1 rounded-full transition-all ${
                    index <= currentStep ? 'bg-primary' : 'bg-surface'
                  }`}
                />
              ))}
            </div>
            <p className="text-xs text-foreground-muted text-center">
              Step {currentStep + 1} of {TUTORIAL_STEPS.length}
            </p>
          </div>

          {/* Content */}
          <div className="text-center mb-8">
            <div className={`inline-flex items-center justify-center w-20 h-20 rounded-2xl ${step.bgColor} mb-4`}>
              <Icon size={40} className={step.color} />
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-3">{step.title}</h2>
            <p className="text-foreground-muted text-lg leading-relaxed">{step.description}</p>
          </div>

          {/* Actions */}
          <div className="space-y-3">
            <button
              onClick={handleNext}
              className="w-full rounded-xl bg-primary py-4 font-semibold text-white shadow-lg shadow-primary/20 transition hover:opacity-90 flex items-center justify-center gap-2"
            >
              {currentStep < TUTORIAL_STEPS.length - 1 ? (
                <>
                  Next
                  <ArrowRight size={18} />
                </>
              ) : (
                <>
                  <Check size={18} />
                  Get Started
                </>
              )}
            </button>

            <div className="flex gap-3">
              {currentStep > 0 && (
                <button
                  onClick={handleBack}
                  className="flex-1 rounded-xl border-2 border-border bg-background py-3 font-medium text-foreground transition hover:border-foreground-muted hover:bg-surface"
                >
                  Back
                </button>
              )}
              <button
                onClick={onSkip}
                className="flex-1 rounded-xl border-2 border-border bg-background py-3 font-medium text-foreground-muted transition hover:border-foreground-muted hover:text-foreground"
              >
                Skip Tutorial
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
