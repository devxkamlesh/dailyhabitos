/**
 * Journal Service
 * Following SADHANA_MASTER_ARCHITECTURE.md - Backend-only business logic
 * Updated for Database v2 Schema
 * 
 * V2 Table Mapping:
 * - daily_journal → journal_entry
 * - habits → habit
 * - habit_logs → habit_completion
 */

import { createClient } from '@supabase/supabase-js'
import { validate, createJournalSchema, updateJournalSchema } from '@/lib/validation'
import type { JournalEntry, JournalStats } from '@/types/database'

// Helper: Local date formatting (not UTC)
function getLocalDateString(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

// Service client with service role key for backend operations
function getServiceClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
  return createClient(supabaseUrl, supabaseServiceKey)
}

interface ServiceResult<T> {
  success: boolean
  data?: T
  error?: string
}

export const journalService = {
  /**
   * Get journal entry for a specific date
   * V2: Uses journal_entry table with entry_date column
   */
  async getByDate(userId: string, date: string): Promise<ServiceResult<JournalEntry | null>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('journal_entry')
        .select('*')
        .eq('user_id', userId)
        .eq('entry_date', date)
        .single()

      if (error && error.code !== 'PGRST116') {
        throw error
      }

      // V2: Map entry_date to date for backward compatibility
      return { success: true, data: data ? { ...data, date: data.entry_date } : null }
    } catch (error) {
      console.error('Error fetching journal entry:', error)
      return { success: false, error: 'Failed to fetch journal entry' }
    }
  },

  /**
   * Get journal entries for a date range
   * V2: Uses journal_entry table with entry_date column
   */
  async getRange(
    userId: string,
    startDate: string,
    endDate: string
  ): Promise<ServiceResult<JournalEntry[]>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('journal_entry')
        .select('*')
        .eq('user_id', userId)
        .gte('entry_date', startDate)
        .lte('entry_date', endDate)
        .order('entry_date', { ascending: false })

      if (error) throw error

      // V2: Map entry_date to date for backward compatibility
      const entries = (data || []).map(entry => ({ ...entry, date: entry.entry_date }))
      return { success: true, data: entries }
    } catch (error) {
      console.error('Error fetching journal entries:', error)
      return { success: false, error: 'Failed to fetch journal entries' }
    }
  },

  /**
   * Get recent journal entries
   * V2: Uses journal_entry table
   */
  async getRecent(userId: string, limit: number = 10): Promise<ServiceResult<JournalEntry[]>> {
    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('journal_entry')
        .select('*')
        .eq('user_id', userId)
        .order('entry_date', { ascending: false })
        .limit(limit)

      if (error) throw error

      // V2: Map entry_date to date for backward compatibility
      const entries = (data || []).map(entry => ({ ...entry, date: entry.entry_date }))
      return { success: true, data: entries }
    } catch (error) {
      console.error('Error fetching recent entries:', error)
      return { success: false, error: 'Failed to fetch recent entries' }
    }
  },

  /**
   * Create or update journal entry (upsert)
   * V2: Uses journal_entry table with entry_date column
   */
  async upsert(userId: string, input: unknown): Promise<ServiceResult<JournalEntry>> {
    const validation = validate(createJournalSchema, input)
    if (!validation.success) {
      return { success: false, error: validation.errors.join(', ') }
    }

    const journalData = validation.data

    // Only allow editing today's entry
    const today = getLocalDateString()
    if (journalData.date !== today) {
      return { success: false, error: 'Can only edit today\'s journal entry' }
    }

    try {
      const supabase = getServiceClient()
      const { data, error } = await supabase
        .from('journal_entry')
        .upsert(
          {
            user_id: userId,
            entry_date: journalData.date,
            mood: journalData.mood || null,
            energy_level: journalData.energy_level || null,
            content: journalData.reflection || null, // V2: reflection → content
            gratitude: journalData.gratitude || null,
            wins: journalData.wins || null,
            challenges: journalData.challenges || null,
            tomorrow_goals: journalData.tomorrow_goals || null,
          },
          { onConflict: 'user_id,entry_date' }
        )
        .select()
        .single()

      if (error) throw error

      // V2: Map entry_date to date for backward compatibility
      return { success: true, data: { ...data, date: data.entry_date } }
    } catch (error) {
      console.error('Error saving journal entry:', error)
      return { success: false, error: 'Failed to save journal entry' }
    }
  },

  /**
   * Update existing journal entry
   * V2: Uses journal_entry table
   */
  async update(
    entryId: string,
    userId: string,
    input: unknown
  ): Promise<ServiceResult<JournalEntry>> {
    const validation = validate(updateJournalSchema, input)
    if (!validation.success) {
      return { success: false, error: validation.errors.join(', ') }
    }

    try {
      const supabase = getServiceClient()

      // Verify ownership and check if it's today's entry
      const { data: existing, error: fetchError } = await supabase
        .from('journal_entry')
        .select('entry_date')
        .eq('id', entryId)
        .eq('user_id', userId)
        .single()

      if (fetchError || !existing) {
        return { success: false, error: 'Journal entry not found' }
      }

      const today = getLocalDateString()
      if (existing.entry_date !== today) {
        return { success: false, error: 'Can only edit today\'s journal entry' }
      }

      const { data, error } = await supabase
        .from('journal_entry')
        .update(validation.data)
        .eq('id', entryId)
        .eq('user_id', userId)
        .select()
        .single()

      if (error) throw error

      // V2: Map entry_date to date for backward compatibility
      return { success: true, data: { ...data, date: data.entry_date } }
    } catch (error) {
      console.error('Error updating journal entry:', error)
      return { success: false, error: 'Failed to update journal entry' }
    }
  },

  /**
   * Delete journal entry
   * V2: Uses journal_entry table
   */
  async delete(entryId: string, userId: string): Promise<ServiceResult<void>> {
    try {
      const supabase = getServiceClient()

      // Verify ownership
      const { error } = await supabase
        .from('journal_entry')
        .delete()
        .eq('id', entryId)
        .eq('user_id', userId)

      if (error) throw error

      return { success: true }
    } catch (error) {
      console.error('Error deleting journal entry:', error)
      return { success: false, error: 'Failed to delete journal entry' }
    }
  },

  /**
   * Get journal statistics
   */
  async getStats(userId: string): Promise<ServiceResult<JournalStats>> {
    try {
      const supabase = getServiceClient()

      // Get stats using the database function
      const { data, error } = await supabase.rpc('get_journal_stats', {
        p_user_id: userId,
      })

      if (error) throw error

      return {
        success: true,
        data: data || {
          total_entries: 0,
          current_streak: 0,
          longest_streak: 0,
          total_words: 0,
          mood_distribution: {},
          entries_this_month: 0,
        },
      }
    } catch (error) {
      console.error('Error fetching journal stats:', error)
      return { success: false, error: 'Failed to fetch journal stats' }
    }
  },

  /**
   * Get habit stats for a specific date (for journal context)
   * V2: Uses habit and habit_completion tables
   */
  async getHabitStatsForDate(
    userId: string,
    date: string
  ): Promise<ServiceResult<{ completed: number; total: number }>> {
    try {
      const supabase = getServiceClient()

      const [habitsRes, completionsRes] = await Promise.all([
        supabase
          .from('habit')
          .select('id', { count: 'exact' })
          .eq('user_id', userId)
          .eq('is_active', true)
          .eq('is_deleted', false),
        supabase
          .from('habit_completion')
          .select('id', { count: 'exact' })
          .eq('user_id', userId)
          .eq('completion_date', date),
      ])

      return {
        success: true,
        data: {
          completed: completionsRes.count || 0,
          total: habitsRes.count || 0,
        },
      }
    } catch (error) {
      console.error('Error fetching habit stats:', error)
      return { success: false, error: 'Failed to fetch habit stats' }
    }
  },
}
