'use client'

import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Clock, MapPin, Video, ExternalLink, Edit2, Plus, Trash2, Loader2 } from 'lucide-react'
import { GoogleCalendarEvent, monthNames, dayNames, eventColors, getDaysInMonth, isToday, formatTime, getColorClass } from './types'

interface CalendarGridProps {
  currentDate: Date
  selectedDate: Date
  events: GoogleCalendarEvent[]
  onNavigateMonth: (dir: 'prev' | 'next') => void
  onSelectDate: (date: Date) => void
  onCreateEvent: (date?: Date) => void
  onEditEvent: (event: GoogleCalendarEvent) => void
  onClearEvents: () => void
  clearingEvents: boolean
}

export function CalendarGrid({
  currentDate, selectedDate, events, onNavigateMonth, onSelectDate, onCreateEvent, onEditEvent, onClearEvents, clearingEvents
}: CalendarGridProps) {
  const days = getDaysInMonth(currentDate)
  
  const getEventsForDate = (date: Date) => {
    const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    return events.filter(event => {
      if (event.start.dateTime) {
        const eventDate = new Date(event.start.dateTime)
        return `${eventDate.getFullYear()}-${String(eventDate.getMonth() + 1).padStart(2, '0')}-${String(eventDate.getDate()).padStart(2, '0')}` === dateStr
      }
      return event.start.date === dateStr
    })
  }

  const isSelected = (date: Date | null) => date?.toDateString() === selectedDate?.toDateString()
  const selectedDateEvents = getEventsForDate(selectedDate)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Calendar Grid */}
      <div className="lg:col-span-2 rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => onNavigateMonth('prev')} className="p-2 hover:bg-surface rounded-lg transition"><ChevronLeft size={20} /></button>
          <h2 className="text-lg font-semibold text-foreground">{monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}</h2>
          <button onClick={() => onNavigateMonth('next')} className="p-2 hover:bg-surface rounded-lg transition"><ChevronRight size={20} /></button>
        </div>
        
        <div className="grid grid-cols-7 gap-1 mb-2">
          {dayNames.map(day => <div key={day} className="text-center text-xs font-medium text-foreground-muted py-2">{day}</div>)}
        </div>
        
        <div className="grid grid-cols-7 gap-1">
          {days.map((day, i) => {
            const dayEvents = day ? getEventsForDate(day) : []
            const hasEvents = dayEvents.length > 0
            const firstEventColor = hasEvents ? eventColors[dayEvents[0].colorId || 'default'] : null
            return (
              <div key={i} onClick={() => day && onSelectDate(day)} onDoubleClick={() => day && onCreateEvent(day)}
                className={`h-[90px] text-sm rounded-xl transition cursor-pointer border relative
                  ${day ? 'hover:bg-surface hover:border-border' : 'cursor-default'}
                  ${isToday(day) ? 'bg-primary/5 border-primary/30' : 'border-transparent'}
                  ${isSelected(day) ? 'ring-2 ring-primary ring-offset-1 ring-offset-card' : ''}`}>
                {day && (
                  <>
                    <div className={`absolute flex items-center justify-center ${hasEvents ? 'top-1 left-0 right-0' : 'inset-0'}`}>
                      <span className={`font-medium ${isToday(day) ? 'text-primary text-lg' : hasEvents && firstEventColor ? `${firstEventColor.text} text-sm` : 'text-foreground-muted text-lg'}`}>
                        {day.getDate()}
                      </span>
                    </div>
                    {hasEvents && (
                      <div className="absolute inset-x-0 bottom-0 p-1.5">
                        <div className="space-y-0.5">
                          {dayEvents.slice(0, 2).map((e, j) => (
                            <div key={j} className={`text-[10px] px-1.5 py-0.5 rounded-md truncate border font-medium ${getColorClass(e.colorId)}`}>
                              {e.summary}
                            </div>
                          ))}
                          {dayEvents.length > 2 && (
                            <div className="text-[10px] text-center font-medium text-foreground-muted">+{dayEvents.length - 2} more</div>
                          )}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Selected Date Events */}
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-foreground">{selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</h3>
          <div className="flex items-center gap-1">
            {selectedDateEvents.length > 0 && (
              <button onClick={onClearEvents} disabled={clearingEvents}
                className="p-2 hover:bg-accent-error/10 rounded-lg transition text-accent-error" title="Clear all events">
                {clearingEvents ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
              </button>
            )}
            <button onClick={() => onCreateEvent()} className="p-2 hover:bg-surface rounded-lg transition text-primary"><Plus size={18} /></button>
          </div>
        </div>
        <div className="space-y-3 max-h-[500px] overflow-y-auto">
          {selectedDateEvents.length === 0 ? (
            <div className="text-center py-8">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-surface">
                <CalendarIcon size={24} className="text-foreground-muted" />
              </div>
              <p className="text-sm text-foreground-muted">No events</p>
              <button onClick={() => onCreateEvent()} className="text-primary text-sm mt-2 hover:underline">Create event</button>
            </div>
          ) : (
            selectedDateEvents.map(event => (
              <div key={event.id} onClick={() => onEditEvent(event)} className={`p-3 rounded-xl border cursor-pointer hover:opacity-80 transition ${getColorClass(event.colorId)}`}>
                <div className="flex items-start justify-between">
                  <h4 className="font-medium text-sm">{event.summary}</h4>
                  <Edit2 size={14} className="opacity-50" />
                </div>
                {event.start.dateTime && <div className="flex items-center gap-1 text-xs mt-2 opacity-80"><Clock size={12} />{formatTime(event.start.dateTime)} - {formatTime(event.end.dateTime!)}</div>}
                {event.location && <div className="flex items-center gap-1 text-xs mt-1 opacity-80"><MapPin size={12} /><span className="truncate">{event.location}</span></div>}
                {event.hangoutLink && <a href={event.hangoutLink} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="flex items-center gap-1 text-xs mt-1 hover:underline"><Video size={12} />Join Meet</a>}
                <a href={event.htmlLink} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()} className="flex items-center gap-1 text-xs mt-2 hover:underline opacity-60"><ExternalLink size={12} />Open in Google</a>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

// Stat Box Component
export function StatBox({ icon: Icon, iconColor, iconBg, value, label }: { icon: React.ElementType; iconColor: string; iconBg: string; value: string | number; label: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center gap-3">
        <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${iconBg}`}><Icon size={18} className={iconColor} /></div>
        <div><p className="text-lg font-semibold text-foreground">{value}</p><p className="text-xs text-foreground-muted">{label}</p></div>
      </div>
    </div>
  )
}
