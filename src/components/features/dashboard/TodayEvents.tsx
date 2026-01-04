'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Calendar, Clock, MapPin, Video, ExternalLink, Link2, AlertCircle, RefreshCw } from 'lucide-react'

interface GoogleCalendarEvent {
  id: string
  summary?: string
  description?: string
  location?: string
  start: { dateTime?: string; date?: string }
  end: { dateTime?: string; date?: string }
  hangoutLink?: string
  colorId?: string
}

interface CalendarEvent {
  id: string
  title: string
  start: string
  end: string
  location?: string
  description?: string
  meetLink?: string
  isAllDay?: boolean
  color?: string
}

export function TodayEvents() {
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [isLinked, setIsLinked] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)

  useEffect(() => {
    checkConnectionAndFetch()
  }, [])

  const checkConnectionAndFetch = () => {
    const savedToken = localStorage.getItem('google_calendar_token')
    const tokenExpiry = localStorage.getItem('google_calendar_expiry')
    
    if (savedToken && tokenExpiry && Date.now() < parseInt(tokenExpiry)) {
      setIsLinked(true)
      fetchTodayEvents(savedToken)
    } else {
      // Clear expired tokens
      localStorage.removeItem('google_calendar_token')
      localStorage.removeItem('google_calendar_email')
      localStorage.removeItem('google_calendar_expiry')
      setIsLinked(false)
      setLoading(false)
    }
  }

  const fetchTodayEvents = async (token: string) => {
    setLoading(true)
    setSyncing(true)
    setError(null)
    
    try {
      // Get today's date range
      const today = new Date()
      const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0)
      const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59)
      
      const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${startOfDay.toISOString()}&timeMax=${endOfDay.toISOString()}&singleEvents=true&orderBy=startTime&maxResults=50`
      
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      })
      
      if (!response.ok) {
        if (response.status === 401) {
          // Token expired
          localStorage.removeItem('google_calendar_token')
          localStorage.removeItem('google_calendar_email')
          localStorage.removeItem('google_calendar_expiry')
          setIsLinked(false)
          return
        }
        throw new Error('Failed to fetch events')
      }
      
      const data = await response.json()
      const googleEvents: GoogleCalendarEvent[] = data.items || []
      
      // Transform Google Calendar events to our format
      const transformedEvents: CalendarEvent[] = googleEvents.map(event => ({
        id: event.id,
        title: event.summary || 'Untitled Event',
        start: event.start.dateTime || event.start.date || '',
        end: event.end.dateTime || event.end.date || '',
        location: event.location,
        description: event.description,
        meetLink: event.hangoutLink,
        isAllDay: !event.start.dateTime,
        color: event.colorId
      }))
      
      setEvents(transformedEvents)
    } catch (err: any) {
      setError(err.message || 'Failed to load events')
    } finally {
      setLoading(false)
      setSyncing(false)
    }
  }

  const handleRefresh = () => {
    const savedToken = localStorage.getItem('google_calendar_token')
    if (savedToken) {
      fetchTodayEvents(savedToken)
    }
  }

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
  }

  const getEventStatus = (start: string, end: string) => {
    const now = new Date()
    const startDate = new Date(start)
    const endDate = new Date(end)
    
    if (now >= startDate && now <= endDate) return 'ongoing'
    if (now < startDate) return 'upcoming'
    return 'past'
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-5 h-[500px]">
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2 rounded-xl bg-accent-purple/10">
            <Calendar size={18} className="text-accent-purple" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">Today's Events</h2>
            <p className="text-xs text-foreground-muted">Loading...</p>
          </div>
        </div>
        <div className="flex items-center justify-center py-12">
          <div className="w-6 h-6 border-2 border-accent-purple/20 border-t-accent-purple rounded-full animate-spin" />
        </div>
      </div>
    )
  }

  if (!isLinked) {
    return (
      <div className="rounded-2xl border border-border bg-card p-5 h-[500px]">
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2 rounded-xl bg-accent-purple/10">
            <Calendar size={18} className="text-accent-purple" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">Today's Events</h2>
            <p className="text-xs text-foreground-muted">From your calendar</p>
          </div>
        </div>
        
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <div className="w-14 h-14 rounded-2xl bg-surface flex items-center justify-center mb-4">
            <Link2 size={28} className="text-foreground-muted" />
          </div>
          <p className="text-sm font-medium text-foreground mb-1">Connect Google Calendar</p>
          <p className="text-xs text-foreground-muted mb-4 max-w-[200px]">
            Link your calendar to see today's events here
          </p>
          <Link 
            href="/calendar" 
            className="inline-flex items-center gap-2 px-4 py-2 bg-accent-purple/10 text-accent-purple text-sm font-medium rounded-xl hover:bg-accent-purple/20 transition-colors"
          >
            <Calendar size={14} />
            Connect Calendar
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 h-[500px] flex flex-col">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-accent-purple/10">
            <Calendar size={18} className="text-accent-purple" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">Today's Events</h2>
            <p className="text-xs text-foreground-muted">{events.length} event{events.length !== 1 ? 's' : ''}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={handleRefresh}
            disabled={syncing}
            className="p-1.5 rounded-lg hover:bg-surface transition-colors disabled:opacity-50"
            title="Refresh events"
          >
            <RefreshCw size={14} className={`text-foreground-muted ${syncing ? 'animate-spin' : ''}`} />
          </button>
          <Link href="/calendar" className="text-xs text-primary font-medium hover:underline">
            View all
          </Link>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 pr-1 scrollbar-slim">
        {events.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="w-12 h-12 rounded-xl bg-surface flex items-center justify-center mb-3">
              <Calendar size={24} className="text-foreground-muted" />
            </div>
            <p className="text-sm font-medium text-foreground">No events today</p>
            <p className="text-xs text-foreground-muted">Enjoy your free day!</p>
          </div>
        ) : (
          events.map((event) => {
            const status = event.isAllDay ? 'allday' : getEventStatus(event.start, event.end)
            
            return (
              <div 
                key={event.id}
                className={`p-3 rounded-xl transition-colors ${
                  status === 'ongoing' 
                    ? 'bg-accent-purple/10 border border-accent-purple/20' 
                    : status === 'past'
                      ? 'bg-surface/50 opacity-60'
                      : 'bg-surface hover:bg-surface-secondary'
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Time indicator */}
                  <div className={`w-1 self-stretch rounded-full ${
                    status === 'ongoing' ? 'bg-accent-purple' :
                    status === 'past' ? 'bg-foreground-muted/30' :
                    'bg-primary'
                  }`} />
                  
                  <div className="flex-1 min-w-0">
                    {/* Time */}
                    <div className="flex items-center gap-2 mb-1">
                      <Clock size={10} className="text-foreground-muted" />
                      <span className="text-[10px] font-medium text-foreground-muted">
                        {event.isAllDay ? 'All day' : `${formatTime(event.start)} - ${formatTime(event.end)}`}
                      </span>
                      {status === 'ongoing' && (
                        <span className="px-1.5 py-0.5 bg-accent-purple/20 text-accent-purple text-[8px] font-bold rounded uppercase">
                          Now
                        </span>
                      )}
                    </div>
                    
                    {/* Title */}
                    <h3 className={`text-sm font-medium truncate ${
                      status === 'past' ? 'text-foreground-muted line-through' : 'text-foreground'
                    }`}>
                      {event.title}
                    </h3>
                    
                    {/* Location or Meet link */}
                    {(event.location || event.meetLink) && (
                      <div className="flex items-center gap-1 mt-1">
                        {event.meetLink ? (
                          <a 
                            href={event.meetLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-[10px] text-primary hover:underline"
                          >
                            <Video size={10} />
                            Join meeting
                            <ExternalLink size={8} />
                          </a>
                        ) : event.location && (
                          <span className="flex items-center gap-1 text-[10px] text-foreground-muted truncate">
                            <MapPin size={10} />
                            {event.location}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      {error && (
        <div className="mt-3 p-2 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-2">
          <AlertCircle size={12} className="text-red-400" />
          <span className="text-[10px] text-red-400">{error}</span>
        </div>
      )}
    </div>
  )
}
