/** Journal types of the old tables. They go when the journal moves to the new ones (phase 6). */

export type JournalMood = 'great' | 'good' | 'okay' | 'bad' | 'terrible'

export interface JournalEntry {
  id: string
  user_id: string
  date: string
  
  // Mood tracking
  mood?: JournalMood
  energy_level?: number // 1-5
  
  // Journal content
  reflection?: string
  gratitude?: string
  wins?: string
  challenges?: string
  tomorrow_goals?: string
  
  // Metadata
  word_count: number
  is_private: boolean
  
  // Timestamps
  created_at: string
  updated_at: string
}

export interface JournalStats {
  total_entries: number
  current_streak: number
  longest_streak: number
  total_words: number
  mood_distribution: Record<JournalMood, number>
  entries_this_month: number
}
