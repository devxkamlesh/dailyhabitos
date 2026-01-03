// Calendar Types and Constants

export interface GoogleCalendarEvent {
  id: string
  summary: string
  description?: string
  start: { dateTime?: string; date?: string; timeZone?: string }
  end: { dateTime?: string; date?: string; timeZone?: string }
  location?: string
  hangoutLink?: string
  attendees?: { email: string; responseStatus: string }[]
  htmlLink: string
  colorId?: string
}

export interface EventFormData {
  summary: string
  description: string
  location: string
  startDate: string
  startTime: string
  endDate: string
  endTime: string
  allDay: boolean
  colorId: string
  reminders: string[]
  visibility: string
}

export interface CalendarData {
  year: number
  month: number
  calendarData: Record<string, { completed: number; total: number; completionRate: number; isPerfectDay: boolean }>
  habits: { id: string; name: string; icon: string; start_time?: string; reminder_time?: string; description?: string }[]
  stats: { totalHabits?: number; totalDays: number; completedDays: number; perfectDays: number; averageCompletion: number }
}

export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ''
export const GOOGLE_SCOPES = 'https://www.googleapis.com/auth/calendar'

export const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export const reminderOptions = [
  { value: '', label: 'No reminder' },
  { value: '0', label: 'At time of event' },
  { value: '5', label: '5 minutes before' },
  { value: '10', label: '10 minutes before' },
  { value: '15', label: '15 minutes before' },
  { value: '30', label: '30 minutes before' },
  { value: '60', label: '1 hour before' },
]

export const eventColors: Record<string, { bg: string; border: string; text: string; name: string }> = {
  '1': { bg: 'bg-primary/10', border: 'border-primary/30', text: 'text-primary', name: 'Blue' },
  '2': { bg: 'bg-accent-success/10', border: 'border-accent-success/30', text: 'text-accent-success', name: 'Green' },
  '3': { bg: 'bg-accent-purple/10', border: 'border-accent-purple/30', text: 'text-accent-purple', name: 'Purple' },
  '4': { bg: 'bg-accent-error/10', border: 'border-accent-error/30', text: 'text-accent-error', name: 'Red' },
  '5': { bg: 'bg-accent-warning/10', border: 'border-accent-warning/30', text: 'text-accent-warning', name: 'Yellow' },
  '6': { bg: 'bg-accent-warning/10', border: 'border-accent-warning/30', text: 'text-accent-warning', name: 'Orange' },
  '7': { bg: 'bg-primary/10', border: 'border-primary/30', text: 'text-primary', name: 'Cyan' },
  '9': { bg: 'bg-accent-purple/10', border: 'border-accent-purple/30', text: 'text-accent-purple', name: 'Indigo' },
  'default': { bg: 'bg-primary/10', border: 'border-primary/30', text: 'text-primary', name: 'Default' }
}

export const initialFormData: EventFormData = {
  summary: '',
  description: '',
  location: '',
  startDate: '',
  startTime: '09:00',
  endDate: '',
  endTime: '10:00',
  allDay: false,
  colorId: 'default',
  reminders: ['0', '5'],
  visibility: 'default'
}

export const timeDefaults: Record<string, string> = {
  morning: '07:00',
  late_morning: '10:00',
  afternoon: '14:00',
  evening: '19:00',
  night: '21:00',
  anytime: '09:00'
}

// Helper functions
export const formatTime = (dt: string) => new Date(dt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })

export const getColorClass = (colorId?: string) => {
  const c = eventColors[colorId || 'default']
  return `${c.bg} ${c.border} ${c.text}`
}

export const getDaysInMonth = (date: Date) => {
  const year = date.getFullYear()
  const month = date.getMonth()
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const days: (Date | null)[] = []
  for (let i = 0; i < firstDay.getDay(); i++) days.push(null)
  for (let day = 1; day <= lastDay.getDate(); day++) days.push(new Date(year, month, day))
  return days
}

export const isToday = (date: Date | null) => date?.toDateString() === new Date().toDateString()
