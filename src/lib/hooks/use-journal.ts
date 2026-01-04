/**
 * useJournal Hook
 * Following SADHANA_MASTER_ARCHITECTURE.md - API/Data Fetching Layer
 */

'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api/client'
import type { JournalResponse, JournalStatsResponse, CreateJournalRequest } from '@/types/api'

interface UseJournalReturn {
  entry: JournalResponse | null
  stats: JournalStatsResponse | null
  loading: boolean
  saving: boolean
  error: string | null
  selectedDate: string
  setSelectedDate: (date: string) => void
  saveEntry: (data: Partial<CreateJournalRequest>) => Promise<boolean>
  refetch: () => Promise<void>
}

export function useJournal(initialDate?: string): UseJournalReturn {
  const today = new Date().toISOString().split('T')[0]
  const [selectedDate, setSelectedDate] = useState(initialDate || today)
  const [entry, setEntry] = useState<JournalResponse | null>(null)
  const [stats, setStats] = useState<JournalStatsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch entry for selected date
  const fetchEntry = useCallback(async () => {
    setLoading(true)
    setError(null)

    const [entryResponse, statsResponse] = await Promise.all([
      api.journal.getByDate(selectedDate),
      api.journal.getStats(selectedDate),
    ])

    if (entryResponse.success) {
      setEntry(entryResponse.data || null)
    } else {
      setError(entryResponse.error || 'Failed to fetch journal entry')
    }

    if (statsResponse.success && statsResponse.data) {
      setStats(statsResponse.data)
    }

    setLoading(false)
  }, [selectedDate])

  // Initial fetch and refetch on date change
  useEffect(() => {
    fetchEntry()
  }, [fetchEntry])

  // Save entry
  const saveEntry = useCallback(
    async (data: Partial<CreateJournalRequest>): Promise<boolean> => {
      // Only allow saving today's entry
      if (selectedDate !== today) {
        setError("Can only edit today's journal entry")
        return false
      }

      setSaving(true)
      setError(null)

      const response = await api.journal.save({
        date: selectedDate,
        ...data,
      })

      if (response.success && response.data) {
        setEntry(response.data)
        setSaving(false)
        return true
      }

      setError(response.error || 'Failed to save journal entry')
      setSaving(false)
      return false
    },
    [selectedDate, today]
  )

  return {
    entry,
    stats,
    loading,
    saving,
    error,
    selectedDate,
    setSelectedDate,
    saveEntry,
    refetch: fetchEntry,
  }
}
