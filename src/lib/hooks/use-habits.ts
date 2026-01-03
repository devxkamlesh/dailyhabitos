/**
 * useHabits Hook
 * Following HABITOS_MASTER_ARCHITECTURE.md - Section 5.1 API/Data Fetching Layer
 *
 * This hook provides habit data and actions for UI components.
 * All data comes from the backend API, never directly from Supabase.
 */

'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api/client'
import type { HabitWithStatus } from '@/types/database'
import type { CreateHabitRequest, UpdateHabitRequest } from '@/types/api'

interface UseHabitsReturn {
  habits: HabitWithStatus[]
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
  createHabit: (data: CreateHabitRequest) => Promise<boolean>
  updateHabit: (id: string, data: UpdateHabitRequest) => Promise<boolean>
  deleteHabit: (id: string) => Promise<boolean>
  completeHabit: (id: string, value?: number) => Promise<boolean>
  archiveHabit: (id: string) => Promise<boolean>
  restoreHabit: (id: string) => Promise<boolean>
}

export function useHabits(): UseHabitsReturn {
  const [habits, setHabits] = useState<HabitWithStatus[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch all habits
  const fetchHabits = useCallback(async () => {
    setLoading(true)
    setError(null)

    const response = await api.habits.getAll()

    if (response.success && response.data) {
      setHabits(response.data as HabitWithStatus[])
    } else {
      setError(response.error || 'Failed to fetch habits')
    }

    setLoading(false)
  }, [])

  // Initial fetch
  useEffect(() => {
    fetchHabits()
  }, [fetchHabits])

  // Create a new habit
  const createHabit = useCallback(async (data: CreateHabitRequest): Promise<boolean> => {
    const response = await api.habits.create(data)

    if (response.success && response.data) {
      // Refetch to get updated list with today's status
      await fetchHabits()
      return true
    }

    setError(response.error || 'Failed to create habit')
    return false
  }, [fetchHabits])

  // Update a habit
  const updateHabit = useCallback(async (id: string, data: UpdateHabitRequest): Promise<boolean> => {
    const response = await api.habits.update(id, data)

    if (response.success && response.data) {
      setHabits((prev) =>
        prev.map((h) => (h.id === id ? { ...h, ...response.data } as HabitWithStatus : h))
      )
      return true
    }

    setError(response.error || 'Failed to update habit')
    return false
  }, [])

  // Delete a habit
  const deleteHabit = useCallback(async (id: string): Promise<boolean> => {
    const response = await api.habits.delete(id)

    if (response.success) {
      setHabits((prev) => prev.filter((h) => h.id !== id))
      return true
    }

    setError(response.error || 'Failed to delete habit')
    return false
  }, [])

  // Complete a habit
  const completeHabit = useCallback(async (id: string, value?: number): Promise<boolean> => {
    const response = await api.habits.complete(id, { value })

    if (response.success) {
      // Refetch to get updated data including XP, streak, etc.
      await fetchHabits()
      return true
    }

    // Check if it's a focus habit error
    if (response.error?.includes('focus timer')) {
      setError('This habit requires the focus timer to complete')
    } else {
      setError(response.error || 'Failed to complete habit')
    }
    return false
  }, [fetchHabits])

  // Archive a habit
  const archiveHabit = useCallback(async (id: string): Promise<boolean> => {
    const response = await api.habits.archive(id)

    if (response.success) {
      setHabits((prev) => prev.filter((h) => h.id !== id))
      return true
    }

    setError(response.error || 'Failed to archive habit')
    return false
  }, [])

  // Restore a habit
  const restoreHabit = useCallback(async (id: string): Promise<boolean> => {
    const response = await api.habits.restore(id)

    if (response.success) {
      await fetchHabits()
      return true
    }

    setError(response.error || 'Failed to restore habit')
    return false
  }, [fetchHabits])

  return {
    habits,
    loading,
    error,
    refetch: fetchHabits,
    createHabit,
    updateHabit,
    deleteHabit,
    completeHabit,
    archiveHabit,
    restoreHabit,
  }
}
