'use client'

import { useState } from 'react'
import { api } from '@/lib/api/client'
import { Sparkles, Lightbulb, BookOpen } from 'lucide-react'

export function QuickAddSection() {
  const [habitIdea, setHabitIdea] = useState('')
  const [journalNote, setJournalNote] = useState('')
  const [loadingHabit, setLoadingHabit] = useState(false)
  const [loadingJournal, setLoadingJournal] = useState(false)

  const addHabitIdea = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!habitIdea.trim()) return
    setLoadingHabit(true)
    try {
      await api.habits.create({
        name: habitIdea.trim(),
        category: 'health',
        type: 'boolean',
        frequency: 'daily',
      })
      setHabitIdea('')
      window.dispatchEvent(new CustomEvent('habitUpdated'))
    } catch (error) {
      console.error('Error adding habit:', error)
    } finally {
      setLoadingHabit(false)
    }
  }

  const addJournalNote = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!journalNote.trim()) return
    setLoadingJournal(true)
    try {
      const today = new Date().toISOString().split('T')[0]
      await api.journal.save({ date: today, reflection: journalNote.trim(), mood: 'okay' })
      setJournalNote('')
    } catch (error) {
      console.error('Error adding journal:', error)
    } finally {
      setLoadingJournal(false)
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-xl bg-yellow-500/10">
          <Sparkles size={20} className="text-yellow-500" />
        </div>
        <h2 className="text-lg font-semibold">Quick Capture</h2>
      </div>
      <div className="space-y-3">
        <form onSubmit={addHabitIdea}>
          <div className="relative">
            <Lightbulb size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-yellow-500" />
            <input
              type="text"
              value={habitIdea}
              onChange={(e) => setHabitIdea(e.target.value)}
              placeholder="Quick habit idea..."
              disabled={loadingHabit}
              className="w-full pl-10 pr-4 py-2.5 bg-surface border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary text-sm disabled:opacity-50"
            />
          </div>
        </form>
        <form onSubmit={addJournalNote}>
          <div className="relative">
            <BookOpen size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-purple-500" />
            <input
              type="text"
              value={journalNote}
              onChange={(e) => setJournalNote(e.target.value)}
              placeholder="Quick journal note..."
              disabled={loadingJournal}
              className="w-full pl-10 pr-4 py-2.5 bg-surface border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary text-sm disabled:opacity-50"
            />
          </div>
        </form>
        <p className="text-xs text-foreground-muted text-center">Press Enter to save</p>
      </div>
    </div>
  )
}
