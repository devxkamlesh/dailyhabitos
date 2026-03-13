'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { api } from '@/lib/api/client'
import {
  BookOpen,
  Heart,
  Trophy,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Save,
  Target,
  Smile,
  Frown,
  Meh,
  Sun,
  Cloud,
  Calendar as CalendarIcon,
  TrendingUp,
  FileText,
  CheckCircle2,
  Sparkles,
  X,
} from 'lucide-react'
import type { JournalMood } from '@/types/database'

const moods: { value: JournalMood; label: string; icon: typeof Smile; color: string }[] = [
  { value: 'great', label: 'Great', icon: Sun, color: 'text-accent-success' },
  { value: 'good', label: 'Good', icon: Smile, color: 'text-primary' },
  { value: 'okay', label: 'Okay', icon: Meh, color: 'text-accent-warning' },
  { value: 'bad', label: 'Bad', icon: Cloud, color: 'text-orange-500' },
  { value: 'terrible', label: 'Terrible', icon: Frown, color: 'text-accent-error' },
]

const dailyPrompts = [
  { icon: Sparkles, text: "What went well today?", field: 'wins' as const },
  { icon: Heart, text: "What are you grateful for?", field: 'gratitude' as const },
  { icon: BookOpen, text: "What did you learn today?", field: 'reflection' as const },
  { icon: AlertTriangle, text: "What challenges did you face?", field: 'challenges' as const },
]

interface JournalPageClientProps {
  initialEntry: any
  initialStats: any
  initialDate: string
}

export function JournalPageClient({ initialEntry, initialStats, initialDate }: JournalPageClientProps) {
  const [entry, setEntry] = useState(initialEntry)
  const [stats] = useState(initialStats)
  const [selectedDate, setSelectedDate] = useState(initialDate)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [showCalendar, setShowCalendar] = useState(false)
  const [calendarEntries, setCalendarEntries] = useState<any[]>([])

  const [mood, setMood] = useState<JournalMood | ''>(initialEntry?.mood || '')
  const [reflection, setReflection] = useState(initialEntry?.reflection || '')
  const [gratitude, setGratitude] = useState(initialEntry?.gratitude || '')
  const [wins, setWins] = useState(initialEntry?.wins || '')
  const [challenges, setChallenges] = useState(initialEntry?.challenges || '')

  const today = new Date().toISOString().split('T')[0]
  const isToday = selectedDate === today

  useEffect(() => {
    const fetchEntry = async () => {
      if (selectedDate === initialDate && initialEntry) {
        setEntry(initialEntry)
        setMood(initialEntry.mood || '')
        setReflection(initialEntry.reflection || '')
        setGratitude(initialEntry.gratitude || '')
        setWins(initialEntry.wins || '')
        setChallenges(initialEntry.challenges || '')
        return
      }

      const response = await api.journal.getByDate(selectedDate)
      if (response.success && response.data) {
        setEntry(response.data)
        setMood(response.data.mood || '')
        setReflection(response.data.reflection || '')
        setGratitude(response.data.gratitude || '')
        setWins(response.data.wins || '')
        setChallenges(response.data.challenges || '')
      } else {
        setEntry(null)
        setMood('')
        setReflection('')
        setGratitude('')
        setWins('')
        setChallenges('')
      }
    }
    fetchEntry()
  }, [selectedDate, initialDate, initialEntry])

  const changeDate = (days: number) => {
    const date = new Date(selectedDate)
    date.setDate(date.getDate() + days)
    const newDate = date.toISOString().split('T')[0]
    if (newDate <= today) setSelectedDate(newDate)
  }

  const handleSave = async () => {
    setSaving(true)
    const response = await api.journal.save({
      date: selectedDate,
      mood: mood || undefined,
      reflection: reflection || undefined,
      gratitude: gratitude || undefined,
      wins: wins || undefined,
      challenges: challenges || undefined,
    })
    setSaving(false)
    if (response.success) {
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    }
  }

  const formattedDate = new Date(selectedDate).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })

  const hasContent = mood || reflection || gratitude || wins || challenges

  // Load calendar entries when calendar is opened
  useEffect(() => {
    if (showCalendar && calendarEntries.length === 0) {
      loadCalendarEntries()
    }
  }, [showCalendar])

  const loadCalendarEntries = async () => {
    const response = await api.journal.getRecent(100) // Get last 100 entries for calendar
    if (response.success && response.data) {
      setCalendarEntries(response.data)
    }
  }

  const getCalendarDays = () => {
    const date = new Date(selectedDate)
    const year = date.getFullYear()
    const month = date.getMonth()
    
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const daysInMonth = lastDay.getDate()
    const startingDayOfWeek = firstDay.getDay()
    
    const days = []
    
    // Add empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null)
    }
    
    // Add days of month
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      const entryForDay = calendarEntries.find(e => e.entry_date === dateStr)
      const isFuture = dateStr > today
      days.push({ day, dateStr, entry: entryForDay, isFuture })
    }
    
    return days
  }

  const changeMonth = (delta: number) => {
    const date = new Date(selectedDate)
    date.setMonth(date.getMonth() + delta)
    setSelectedDate(date.toISOString().split('T')[0])
  }

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.08 },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20, filter: 'blur(8px)' },
    visible: {
      opacity: 1,
      y: 0,
      filter: 'blur(0px)',
      transition: {
        type: 'spring' as const,
        stiffness: 100,
        damping: 15,
      },
    },
  }

  return (
    <motion.div 
      className="mx-auto max-w-5xl space-y-6 pb-8"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Journal</h1>
          <p className="text-foreground-muted">Reflect on your day and track your growth</p>
        </div>
        {isToday && (
          <motion.button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            {saved ? <CheckCircle2 size={18} /> : <Save size={18} />}
            {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Entry'}
          </motion.button>
        )}
      </motion.div>

      {/* Stats Cards */}
      <motion.div variants={itemVariants} className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
            <BookOpen size={20} className="text-primary" />
          </div>
          <p className="text-2xl font-semibold text-foreground">{stats?.total_entries || 0}</p>
          <p className="text-sm text-foreground-muted">Total Entries</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-accent-warning/10">
            <TrendingUp size={20} className="text-accent-warning" />
          </div>
          <p className="text-2xl font-semibold text-foreground">{stats?.current_streak || 0}</p>
          <p className="text-sm text-foreground-muted">Day Streak</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-accent-success/10">
            <Target size={20} className="text-accent-success" />
          </div>
          <p className="text-2xl font-semibold text-foreground">
            {stats?.habits_completed_today || 0}/{stats?.habits_total_today || 0}
          </p>
          <p className="text-sm text-foreground-muted">Habits Today</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-accent-purple/10">
            <FileText size={20} className="text-accent-purple" />
          </div>
          <p className="text-2xl font-semibold text-foreground">{stats?.total_words || 0}</p>
          <p className="text-sm text-foreground-muted">Words Written</p>
        </div>
      </motion.div>

      {/* Date Navigation */}
      <motion.div variants={itemVariants} className="flex items-center justify-center gap-3">
        <button 
          onClick={() => changeDate(-1)} 
          className="rounded-xl border border-border bg-card p-2.5 transition-colors hover:bg-surface"
        >
          <ChevronLeft size={20} />
        </button>
        <button
          onClick={() => setShowCalendar(true)}
          className="flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-2.5 transition-colors hover:bg-surface"
        >
          <CalendarIcon size={16} className="text-foreground-muted" />
          <span className="font-medium">{formattedDate}</span>
          {isToday && (
            <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Today</span>
          )}
        </button>
        <button 
          onClick={() => changeDate(1)} 
          disabled={isToday} 
          className="rounded-xl border border-border bg-card p-2.5 transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronRight size={20} />
        </button>
      </motion.div>

      {/* Mood Selection */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <h2 className="mb-4 font-semibold text-foreground">How are you feeling today?</h2>
        <div className="flex flex-wrap gap-2">
          {moods.map((m) => {
            const Icon = m.icon
            const isSelected = mood === m.value
            return (
              <button
                key={m.value}
                onClick={() => isToday && setMood(m.value)}
                disabled={!isToday}
                className={`flex items-center gap-2 rounded-xl border px-5 py-3 text-sm font-medium transition-all hover:scale-105 ${
                  isSelected 
                    ? 'border-primary bg-primary/10 text-primary shadow-sm' 
                    : 'border-border bg-surface text-foreground-muted hover:border-primary/30 hover:text-foreground'
                } ${!isToday ? 'cursor-default hover:scale-100' : ''}`}
              >
                <Icon size={20} className={isSelected ? 'text-primary' : m.color} />
                {m.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Daily Prompts */}
      {isToday && (
        <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/5 to-transparent p-6">
          <h2 className="mb-4 flex items-center gap-2 font-semibold text-foreground">
            <Sparkles size={20} className="text-primary" />
            Daily Prompts
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {dailyPrompts.map((prompt) => {
              const Icon = prompt.icon
              const hasAnswer = (() => {
                switch (prompt.field) {
                  case 'wins': return !!wins
                  case 'gratitude': return !!gratitude
                  case 'reflection': return !!reflection
                  case 'challenges': return !!challenges
                  default: return false
                }
              })()
              
              return (
                <div
                  key={prompt.field}
                  className={`flex items-center gap-3 rounded-xl border p-4 transition-all ${
                    hasAnswer 
                      ? 'border-accent-success/30 bg-accent-success/5' 
                      : 'border-border bg-card'
                  }`}
                >
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                    hasAnswer ? 'bg-accent-success/10' : 'bg-primary/10'
                  }`}>
                    {hasAnswer ? (
                      <CheckCircle2 size={20} className="text-accent-success" />
                    ) : (
                      <Icon size={20} className="text-primary" />
                    )}
                  </div>
                  <p className="text-sm font-medium text-foreground">{prompt.text}</p>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Journal Sections */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Daily Reflection */}
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
            <BookOpen size={16} className="text-primary" />
            Daily Reflection
          </h2>
          <textarea
            value={reflection}
            onChange={(e) => isToday && setReflection(e.target.value)}
            placeholder="How was your day? What did you learn?"
            readOnly={!isToday}
            className="h-28 w-full resize-none rounded-xl border border-border bg-surface p-3 text-sm placeholder:text-foreground-muted focus:border-primary focus:outline-none"
          />
        </div>

        {/* Gratitude */}
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
            <Heart size={16} className="text-accent-pink" />
            Gratitude
          </h2>
          <textarea
            value={gratitude}
            onChange={(e) => isToday && setGratitude(e.target.value)}
            placeholder="What are you grateful for today?"
            readOnly={!isToday}
            className="h-28 w-full resize-none rounded-xl border border-border bg-surface p-3 text-sm placeholder:text-foreground-muted focus:border-primary focus:outline-none"
          />
        </div>

        {/* Today's Wins */}
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
            <Trophy size={16} className="text-accent-warning" />
            Today's Wins
          </h2>
          <textarea
            value={wins}
            onChange={(e) => isToday && setWins(e.target.value)}
            placeholder="What did you accomplish today?"
            readOnly={!isToday}
            className="h-28 w-full resize-none rounded-xl border border-border bg-surface p-3 text-sm placeholder:text-foreground-muted focus:border-primary focus:outline-none"
          />
        </div>

        {/* Challenges */}
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
            <AlertTriangle size={16} className="text-orange-500" />
            Challenges
          </h2>
          <textarea
            value={challenges}
            onChange={(e) => isToday && setChallenges(e.target.value)}
            placeholder="What challenges did you face?"
            readOnly={!isToday}
            className="h-28 w-full resize-none rounded-xl border border-border bg-surface p-3 text-sm placeholder:text-foreground-muted focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Empty State */}
      {!hasContent && !entry && (
        <div className="rounded-2xl border border-border bg-card py-12 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-surface">
            <FileText size={28} className="text-foreground-muted" />
          </div>
          <h3 className="mb-2 font-semibold text-foreground">
            {isToday ? 'Start Your Journal' : 'No Entry'}
          </h3>
          <p className="mx-auto max-w-sm text-sm text-foreground-muted">
            {isToday
              ? 'Take a moment to reflect on your day. How are you feeling?'
              : 'No journal entry was recorded for this day.'}
          </p>
        </div>
      )}

      {/* Calendar Modal */}
      <AnimatePresence>
        {showCalendar && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setShowCalendar(false)}>
            <motion.div
              className="w-full max-w-2xl rounded-2xl border border-border bg-card p-6"
              onClick={e => e.stopPropagation()}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-xl font-bold">Browse Entries</h2>
                <button onClick={() => setShowCalendar(false)} className="rounded-lg p-2 hover:bg-surface">
                  <X size={20} />
                </button>
              </div>

              {/* Month Navigation */}
              <div className="mb-4 flex items-center justify-between">
                <button onClick={() => changeMonth(-1)} className="rounded-lg p-2 hover:bg-surface">
                  <ChevronLeft size={20} />
                </button>
                <h3 className="font-semibold">
                  {new Date(selectedDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </h3>
                <button 
                  onClick={() => changeMonth(1)} 
                  disabled={new Date(selectedDate).getMonth() >= new Date().getMonth() && new Date(selectedDate).getFullYear() >= new Date().getFullYear()}
                  className="rounded-lg p-2 hover:bg-surface disabled:opacity-30"
                >
                  <ChevronRight size={20} />
                </button>
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                  <div key={day} className="py-2 text-center text-xs font-medium text-foreground-muted">
                    {day}
                  </div>
                ))}
                {getCalendarDays().map((dayData, index) => {
                  if (!dayData) {
                    return <div key={`empty-${index}`} />
                  }

                  const { day, dateStr, entry, isFuture } = dayData
                  const isSelected = dateStr === selectedDate
                  const isCurrentDay = dateStr === today
                  const hasMood = entry?.mood

                  return (
                    <button
                      key={dateStr}
                      onClick={() => {
                        if (!isFuture) {
                          setSelectedDate(dateStr)
                          setShowCalendar(false)
                        }
                      }}
                      disabled={isFuture}
                      className={`relative aspect-square rounded-lg p-2 text-sm font-medium transition-all ${
                        isFuture
                          ? 'cursor-not-allowed text-foreground-muted/30'
                          : isSelected
                          ? 'bg-primary text-white shadow-lg'
                          : isCurrentDay
                          ? 'border-2 border-primary text-primary'
                          : entry
                          ? 'bg-accent-success/10 text-foreground hover:bg-accent-success/20'
                          : 'text-foreground-muted hover:bg-surface'
                      }`}
                    >
                      {day}
                      {hasMood && !isSelected && (
                        <div className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-primary" />
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Legend */}
              <div className="mt-4 flex flex-wrap gap-4 text-xs text-foreground-muted">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded bg-accent-success/10" />
                  <span>Has entry</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded border-2 border-primary" />
                  <span>Today</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-1 w-1 rounded-full bg-primary" />
                  <span>Has mood</span>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
