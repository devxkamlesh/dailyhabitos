'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Calendar as CalendarIcon, RefreshCw, LogOut, Plus, AlertCircle, X, Loader2, CheckCircle2, Zap, Target, Star, Flame, ChevronDown } from 'lucide-react'
import { CalendarData, GoogleCalendarEvent, EventFormData, GOOGLE_CLIENT_ID, GOOGLE_SCOPES, initialFormData } from './types'
import { CalendarGrid, StatBox } from './CalendarGrid'
import { EventFormModal } from './EventFormModal'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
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

const SYNC_PRESETS = [
  { label: '1 Day', value: 1 },
  { label: '3 Days', value: 3 },
  { label: '7 Days', value: 7 },
  { label: '15 Days', value: 15 },
  { label: '30 Days', value: 30 },
  { label: 'Custom', value: -1 },
]

export function CalendarPageClient({ initialData }: { initialData: CalendarData }) {
  const [habits] = useState(initialData.habits)
  const [stats] = useState(initialData.stats)
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [events, setEvents] = useState<GoogleCalendarEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [showEventForm, setShowEventForm] = useState(false)
  const [editingEvent, setEditingEvent] = useState<GoogleCalendarEvent | null>(null)
  const [formData, setFormData] = useState<EventFormData>(initialFormData)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [syncingHabits, setSyncingHabits] = useState(false)
  const [syncSuccess, setSyncSuccess] = useState<string | null>(null)
  const [clearingEvents, setClearingEvents] = useState(false)
  
  // Sync options
  const [showSyncOptions, setShowSyncOptions] = useState(false)
  const [syncDays, setSyncDays] = useState(7)
  const [customDays, setCustomDays] = useState(7)

  useEffect(() => {
    const savedToken = localStorage.getItem('google_calendar_token')
    const savedEmail = localStorage.getItem('google_calendar_email')
    const tokenExpiry = localStorage.getItem('google_calendar_expiry')
    if (savedToken && tokenExpiry && Date.now() < parseInt(tokenExpiry)) {
      setAccessToken(savedToken)
      setUserEmail(savedEmail)
    } else {
      localStorage.removeItem('google_calendar_token')
      localStorage.removeItem('google_calendar_email')
      localStorage.removeItem('google_calendar_expiry')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    if (accessToken) fetchEvents()
  }, [accessToken, currentDate])

  // Close sync options dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (showSyncOptions && !target.closest('.sync-dropdown')) {
        setShowSyncOptions(false)
      }
    }
    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [showSyncOptions])

  const handleGoogleLogin = () => {
    if (!GOOGLE_CLIENT_ID) { setError('Google Client ID not configured'); return }
    const redirectUri = `${window.location.origin}/auth/calendar-callback`
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${GOOGLE_CLIENT_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&scope=${encodeURIComponent(GOOGLE_SCOPES)}&prompt=consent`
    window.location.href = authUrl
  }

  const handleLogout = () => {
    localStorage.removeItem('google_calendar_token')
    localStorage.removeItem('google_calendar_email')
    localStorage.removeItem('google_calendar_expiry')
    setAccessToken(null)
    setUserEmail(null)
    setEvents([])
  }

  const fetchEvents = async () => {
    if (!accessToken) return
    setSyncing(true)
    setError(null)
    try {
      const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1)
      const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0, 23, 59, 59)
      const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${startOfMonth.toISOString()}&timeMax=${endOfMonth.toISOString()}&singleEvents=true&orderBy=startTime&maxResults=250`
      const response = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } })
      if (!response.ok) {
        if (response.status === 401) { handleLogout(); setError('Session expired'); return }
        throw new Error('Failed to fetch events')
      }
      const data = await response.json()
      setEvents(data.items || [])
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSyncing(false)
    }
  }

  const syncHabitsToCalendar = async (daysToSync?: number) => {
    if (!accessToken || habits.length === 0) return
    const days = daysToSync || syncDays
    setSyncingHabits(true)
    setError(null)
    setSyncSuccess(null)
    setShowSyncOptions(false)
    try {
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
      let created = 0, skipped = 0
      const startDate = new Date()
      const endDate = new Date()
      endDate.setDate(endDate.getDate() + days)
      const existingUrl = `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${startDate.toISOString()}&timeMax=${endDate.toISOString()}&singleEvents=true&maxResults=500`
      const existingRes = await fetch(existingUrl, { headers: { Authorization: `Bearer ${accessToken}` } })
      const existingData = await existingRes.json()
      const existingEvents = existingData.items || []
      
      for (let dayOffset = 0; dayOffset < days; dayOffset++) {
        const date = new Date()
        date.setDate(date.getDate() + dayOffset)
        const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
        const usedTimes: Set<string> = new Set()
        existingEvents.forEach((evt: GoogleCalendarEvent) => {
          if (evt.start.dateTime) {
            const evtDate = new Date(evt.start.dateTime)
            const evtDateStr = `${evtDate.getFullYear()}-${String(evtDate.getMonth() + 1).padStart(2, '0')}-${String(evtDate.getDate()).padStart(2, '0')}`
            if (evtDateStr === dateStr) usedTimes.add(evt.start.dateTime.slice(11, 16))
          }
        })
        for (const habit of habits) {
          const habitExists = existingEvents.some((evt: GoogleCalendarEvent) => {
            if (!evt.start.dateTime) return false
            const evtDate = new Date(evt.start.dateTime)
            const evtDateStr = `${evtDate.getFullYear()}-${String(evtDate.getMonth() + 1).padStart(2, '0')}-${String(evtDate.getDate()).padStart(2, '0')}`
            return evtDateStr === dateStr && evt.summary === habit.name
          })
          if (habitExists) { skipped++; continue }
          let baseTime = habit.start_time || habit.reminder_time || '09:00'
          let [hours, mins] = baseTime.split(':').map(Number)
          let habitTime = baseTime
          while (usedTimes.has(habitTime) && hours < 23) { hours++; habitTime = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}` }
          usedTimes.add(habitTime)
          const endHours = hours + (mins + 30 >= 60 ? 1 : 0)
          const endMins = (mins + 30) % 60
          const endTime = `${String(endHours).padStart(2, '0')}:${String(endMins).padStart(2, '0')}`
          const eventBody = {
            summary: habit.name,
            description: habit.description || `Daily habit: ${habit.name}\n\nTracked with Daily Habit OS`,
            start: { dateTime: `${dateStr}T${habitTime}:00`, timeZone },
            end: { dateTime: `${dateStr}T${endTime}:00`, timeZone },
            colorId: '2',
            reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 0 }, { method: 'popup', minutes: 5 }] }
          }
          const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
            method: 'POST', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }, body: JSON.stringify(eventBody)
          })
          if (response.ok) created++
        }
      }
      setSyncSuccess(`Synced ${days} days: Created ${created} events${skipped > 0 ? `, skipped ${skipped} (already exist)` : ''}`)
      fetchEvents()
    } catch (err: any) {
      setError(err.message || 'Failed to sync habits')
    } finally {
      setSyncingHabits(false)
    }
  }

  const openCreateForm = (date?: Date) => {
    const d = date || selectedDate
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    setFormData({ ...initialFormData, startDate: dateStr, endDate: dateStr })
    setEditingEvent(null)
    setShowEventForm(true)
  }

  const openEditForm = (event: GoogleCalendarEvent) => {
    const startDateTime = event.start.dateTime ? new Date(event.start.dateTime) : null
    const endDateTime = event.end.dateTime ? new Date(event.end.dateTime) : null
    const isAllDay = !event.start.dateTime
    setFormData({
      summary: event.summary || '',
      description: event.description || '',
      location: event.location || '',
      startDate: event.start.date || (startDateTime ? startDateTime.toISOString().split('T')[0] : ''),
      startTime: startDateTime ? startDateTime.toTimeString().slice(0, 5) : '09:00',
      endDate: event.end.date || (endDateTime ? endDateTime.toISOString().split('T')[0] : ''),
      endTime: endDateTime ? endDateTime.toTimeString().slice(0, 5) : '10:00',
      allDay: isAllDay,
      colorId: event.colorId || 'default',
      reminders: ['0', '5'],
      visibility: 'default'
    })
    setEditingEvent(event)
    setShowEventForm(true)
  }

  const handleSaveEvent = async () => {
    if (!accessToken || !formData.summary.trim()) return
    setSaving(true)
    setError(null)
    try {
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
      const eventBody: any = { summary: formData.summary, description: formData.description, location: formData.location }
      if (formData.colorId !== 'default') eventBody.colorId = formData.colorId
      const validReminders = formData.reminders.filter(r => r !== '')
      if (validReminders.length > 0) {
        eventBody.reminders = { useDefault: false, overrides: validReminders.map(r => ({ method: 'popup', minutes: parseInt(r) })) }
      }
      if (formData.allDay) {
        eventBody.start = { date: formData.startDate }
        eventBody.end = { date: formData.endDate || formData.startDate }
      } else {
        eventBody.start = { dateTime: `${formData.startDate}T${formData.startTime}:00`, timeZone }
        eventBody.end = { dateTime: `${formData.endDate || formData.startDate}T${formData.endTime}:00`, timeZone }
      }
      let url = 'https://www.googleapis.com/calendar/v3/calendars/primary/events'
      let method = 'POST'
      if (editingEvent) { url += `/${editingEvent.id}`; method = 'PUT' }
      const response = await fetch(url, { method, headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' }, body: JSON.stringify(eventBody) })
      if (!response.ok) { const err = await response.json(); throw new Error(err.error?.message || 'Failed to save event') }
      setShowEventForm(false)
      setEditingEvent(null)
      setFormData(initialFormData)
      fetchEvents()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteEvent = async () => {
    if (!accessToken || !editingEvent) return
    if (!confirm('Delete this event from Google Calendar?')) return
    setDeleting(true)
    try {
      const response = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${editingEvent.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${accessToken}` } })
      if (!response.ok && response.status !== 204) throw new Error('Failed to delete event')
      setShowEventForm(false)
      setEditingEvent(null)
      fetchEvents()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setDeleting(false)
    }
  }

  const clearAllEventsForDate = async () => {
    if (!accessToken) return
    const dateStr = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`
    const selectedDateEvents = events.filter(event => {
      if (event.start.dateTime) {
        const eventDate = new Date(event.start.dateTime)
        return `${eventDate.getFullYear()}-${String(eventDate.getMonth() + 1).padStart(2, '0')}-${String(eventDate.getDate()).padStart(2, '0')}` === dateStr
      }
      return event.start.date === dateStr
    })
    if (selectedDateEvents.length === 0) return
    if (!confirm(`Delete all ${selectedDateEvents.length} events for this date?`)) return
    setClearingEvents(true)
    setError(null)
    try {
      let deleted = 0
      for (const event of selectedDateEvents) {
        const response = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${event.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${accessToken}` } })
        if (response.ok || response.status === 204) deleted++
      }
      setSyncSuccess(`Deleted ${deleted} events`)
      fetchEvents()
    } catch (err: any) {
      setError(err.message || 'Failed to clear events')
    } finally {
      setClearingEvents(false)
    }
  }

  const navigateMonth = (dir: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const d = new Date(prev)
      d.setMonth(prev.getMonth() + (dir === 'prev' ? -1 : 1))
      return d
    })
  }

  if (loading) {
    return (
      <div className="animate-fade-in space-y-6">
        <div className="flex items-center justify-between">
          <div><div className="h-7 w-40 bg-surface rounded animate-pulse mb-2" /><div className="h-5 w-28 bg-surface rounded animate-pulse" /></div>
        </div>
        <div className="rounded-2xl border border-border bg-card p-12 text-center">
          <div className="mx-auto h-12 w-12 bg-surface rounded-xl animate-pulse mb-4" />
          <div className="h-6 w-64 bg-surface rounded animate-pulse mx-auto mb-2" />
          <div className="h-4 w-80 bg-surface rounded animate-pulse mx-auto" />
        </div>
      </div>
    )
  }

  return (
    <motion.div 
      className="space-y-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Calendar</h1>
          <p className="text-foreground-muted">{accessToken ? (syncing ? 'Syncing...' : `Connected as ${userEmail || 'Google Account'}`) : 'Connect Google Calendar to sync'}</p>
        </div>
        <div className="flex items-center gap-2">
          {accessToken ? (
            <>
              <div className="relative sync-dropdown">
                <button 
                  onClick={() => setShowSyncOptions(!showSyncOptions)} 
                  disabled={syncingHabits || habits.length === 0}
                  className="flex items-center gap-2 px-4 py-2 bg-accent-success/10 text-accent-success border border-accent-success/30 rounded-xl hover:bg-accent-success/20 transition text-sm font-medium disabled:opacity-50"
                >
                  {syncingHabits ? <Loader2 size={16} className="animate-spin" /> : <Zap size={16} />} 
                  Sync {habits.length} Habits
                  <ChevronDown size={14} className={`transition-transform ${showSyncOptions ? 'rotate-180' : ''}`} />
                </button>
                
                {/* Sync Options Dropdown */}
                {showSyncOptions && (
                  <div className="absolute right-0 top-full mt-2 w-64 bg-card border border-border rounded-xl shadow-xl z-50 overflow-hidden">
                    <div className="p-3 border-b border-border">
                      <p className="text-xs font-medium text-foreground-muted mb-2">Sync Duration</p>
                      <div className="grid grid-cols-3 gap-1.5">
                        {SYNC_PRESETS.filter(p => p.value !== -1).map((preset) => (
                          <button
                            key={preset.value}
                            onClick={() => {
                              setSyncDays(preset.value)
                              syncHabitsToCalendar(preset.value)
                            }}
                            className={`px-2 py-1.5 text-xs font-medium rounded-lg transition-all ${
                              syncDays === preset.value 
                                ? 'bg-accent-success/20 text-accent-success border border-accent-success/30' 
                                : 'bg-surface text-foreground-muted hover:bg-surface-secondary'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    
                    {/* Custom Days */}
                    <div className="p-3">
                      <p className="text-xs font-medium text-foreground-muted mb-2">Custom Range</p>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          min={1}
                          max={90}
                          value={customDays}
                          onChange={(e) => setCustomDays(Math.min(90, Math.max(1, parseInt(e.target.value) || 1)))}
                          className="flex-1 px-3 py-1.5 text-sm bg-background border border-border rounded-lg focus:border-primary focus:outline-none"
                          placeholder="Days"
                        />
                        <button
                          onClick={() => {
                            setSyncDays(customDays)
                            syncHabitsToCalendar(customDays)
                          }}
                          className="px-3 py-1.5 bg-accent-success text-white text-xs font-medium rounded-lg hover:bg-accent-success/90 transition"
                        >
                          Sync
                        </button>
                      </div>
                      <p className="text-[10px] text-foreground-muted mt-1.5">Max 90 days from today</p>
                    </div>
                  </div>
                )}
              </div>
              <button onClick={() => openCreateForm()} className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl hover:opacity-90 transition text-sm font-medium">
                <Plus size={16} /> New Event
              </button>
              <button onClick={fetchEvents} disabled={syncing} className="p-2 border border-border bg-card rounded-xl hover:bg-surface transition disabled:opacity-50">
                <RefreshCw size={16} className={syncing ? 'animate-spin' : ''} />
              </button>
              <button onClick={handleLogout} className="p-2 border border-accent-error/30 bg-accent-error/10 text-accent-error rounded-xl hover:bg-accent-error/20 transition">
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <button onClick={handleGoogleLogin} className="flex items-center gap-2 px-5 py-2.5 bg-card border border-border rounded-xl hover:bg-surface transition font-medium text-sm">
              <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
              Connect Google
            </button>
          )}
        </div>
      </motion.div>

      {/* Messages */}
      {syncSuccess && (
        <motion.div 
          variants={itemVariants}
          className="flex items-center gap-3 rounded-xl border border-accent-success/30 bg-accent-success/10 p-4"
        >
          <CheckCircle2 className="text-accent-success flex-shrink-0" size={20} />
          <p className="text-sm font-medium text-accent-success">{syncSuccess}</p>
          <button onClick={() => setSyncSuccess(null)} className="ml-auto text-accent-success hover:opacity-70"><X size={16} /></button>
        </motion.div>
      )}
      {error && (
        <motion.div 
          variants={itemVariants}
          className="flex items-start gap-3 rounded-xl border border-accent-error/30 bg-accent-error/10 p-4"
        >
          <AlertCircle className="text-accent-error flex-shrink-0" size={20} />
          <div><p className="font-medium text-accent-error">Error</p><p className="text-sm text-foreground-muted">{error}</p></div>
          <button onClick={() => setError(null)} className="ml-auto text-accent-error hover:opacity-70"><X size={16} /></button>
        </motion.div>
      )}

      {/* Not Connected */}
      {!accessToken && !error && (
        <motion.div 
          variants={itemVariants}
          className="rounded-2xl border border-border bg-card p-12 text-center"
        >
          <motion.div 
            className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface"
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.2, type: 'spring' }}
          >
            <CalendarIcon size={32} className="text-foreground-muted" />
          </motion.div>
          <h2 className="text-xl font-semibold text-foreground mb-2">Connect Your Google Calendar</h2>
          <p className="text-foreground-muted mb-6 max-w-md mx-auto">Sign in with Google to sync your habits, create events, and get reminders.</p>
          <motion.button 
            onClick={handleGoogleLogin} 
            className="inline-flex items-center gap-2 px-6 py-3 bg-card border border-border rounded-xl hover:bg-surface transition font-medium"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
            Connect with Google
          </motion.button>
          <div className="mt-8 pt-8 border-t border-border">
            <h3 className="text-sm font-medium text-foreground-muted mb-4">Your Habits Ready to Sync</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-2xl mx-auto">
              <StatBox icon={Target} iconColor="text-primary" iconBg="bg-primary/10" value={habits.length || stats.totalHabits || 0} label="Active Habits" />
              <StatBox icon={CheckCircle2} iconColor="text-accent-success" iconBg="bg-accent-success/10" value={stats.completedDays} label="Active Days" />
              <StatBox icon={Star} iconColor="text-accent-warning" iconBg="bg-accent-warning/10" value={stats.perfectDays} label="Perfect Days" />
              <StatBox icon={Flame} iconColor="text-accent-warning" iconBg="bg-accent-warning/10" value={`${stats.averageCompletion}%`} label="Avg Completion" />
            </div>
          </div>
        </motion.div>
      )}

      {/* Connected - Calendar */}
      {accessToken && (
        <motion.div variants={itemVariants}>
          <CalendarGrid
            currentDate={currentDate}
            selectedDate={selectedDate}
            events={events}
            onNavigateMonth={navigateMonth}
            onSelectDate={setSelectedDate}
            onCreateEvent={openCreateForm}
            onEditEvent={openEditForm}
            onClearEvents={clearAllEventsForDate}
            clearingEvents={clearingEvents}
          />
        </motion.div>
      )}

      {/* Event Form Modal */}
      {showEventForm && (
        <EventFormModal
          formData={formData}
          setFormData={setFormData}
          editingEvent={editingEvent}
          saving={saving}
          deleting={deleting}
          onSave={handleSaveEvent}
          onDelete={handleDeleteEvent}
          onClose={() => { setShowEventForm(false); setEditingEvent(null); setFormData(initialFormData) }}
        />
      )}
    </motion.div>
  )
}
