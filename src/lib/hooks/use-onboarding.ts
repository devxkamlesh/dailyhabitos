'use client'

import { useState, useEffect } from 'react'
import { api } from '@/lib/api/client'

export function useOnboarding() {
  const [showWelcome, setShowWelcome] = useState(false)
  const [showTutorial, setShowTutorial] = useState(false)
  const [isNewUser, setIsNewUser] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Fetch onboarding status from database
    const fetchStatus = async () => {
      try {
        const response = await api.onboarding.getStatus()
        
        if (response.success && response.data) {
          const { onboarding_completed } = response.data
          
          if (!onboarding_completed) {
            setIsNewUser(true)
            setShowWelcome(true)
          }
        }
      } catch (error) {
        console.error('Failed to fetch onboarding status:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchStatus()
  }, [])

  const completeOnboarding = async () => {
    try {
      await api.onboarding.complete('onboarding')
      setShowWelcome(false)
      setIsNewUser(false)
    } catch (error) {
      console.error('Failed to complete onboarding:', error)
    }
  }

  const completeTutorial = async () => {
    try {
      await api.onboarding.complete('tutorial')
      setShowTutorial(false)
      setShowWelcome(false)
      setIsNewUser(false)
    } catch (error) {
      console.error('Failed to complete tutorial:', error)
    }
  }

  const skipOnboarding = async () => {
    await completeOnboarding()
  }

  const startTutorial = () => {
    setShowWelcome(false)
    setShowTutorial(true)
  }

  const resetOnboarding = () => {
    // For debugging only - resets local state
    setShowWelcome(true)
    setIsNewUser(true)
  }

  return {
    showWelcome,
    showTutorial,
    isNewUser,
    loading,
    completeOnboarding,
    completeTutorial,
    skipOnboarding,
    startTutorial,
    resetOnboarding,
  }
}
