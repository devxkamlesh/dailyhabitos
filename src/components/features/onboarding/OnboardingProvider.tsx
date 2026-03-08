'use client'

import { useOnboarding } from '@/lib/hooks/use-onboarding'
import { WelcomeModal } from './WelcomeModal'
import { OnboardingTutorial } from './OnboardingTutorial'
import { api } from '@/lib/api/client'
import { useRouter } from 'next/navigation'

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

export function OnboardingProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const {
    showWelcome,
    showTutorial,
    loading,
    completeOnboarding,
    completeTutorial,
    skipOnboarding,
    startTutorial,
  } = useOnboarding()

  const handleImportHabits = async (habits: PopularHabit[]) => {
    // Import selected habits using template API
    for (const habit of habits) {
      try {
        await api.templates.use(habit.id)
      } catch (error) {
        console.error(`Failed to import habit ${habit.name}:`, error)
      }
    }

    // Refresh the page to show new habits
    router.refresh()
    completeOnboarding()
  }

  // Don't show modals while loading
  if (loading) {
    return <>{children}</>
  }

  return (
    <>
      {children}
      
      {showWelcome && (
        <WelcomeModal
          onClose={skipOnboarding}
          onStartTutorial={startTutorial}
          onImportHabits={handleImportHabits}
        />
      )}

      {showTutorial && (
        <OnboardingTutorial
          onComplete={completeTutorial}
          onSkip={skipOnboarding}
        />
      )}
    </>
  )
}
