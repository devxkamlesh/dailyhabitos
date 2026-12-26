/** What the page and the PDF both need to know about a printed tracker. */

export interface Habit {
  id: string
  name: string
  icon: string
}

export interface TrackerConfig {
  template: 'monthly' | 'yearly'
  month: number
  year: number
  habits: Habit[]
  theme: 'minimal' | 'pastel' | 'nature' | 'ocean' | 'warm' | 'dark'
  gridStyle: 'box' | 'circle' | 'dot'
  showWeekends: boolean
  showGraph: boolean
  showNotes: boolean
  customTitle: string
  showQuote: boolean
  showGoal: boolean
  showReflection: boolean
  showMiniCalendar: boolean
  selectedHabitIndex: number
  instagramId: string
}

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 
                'July', 'August', 'September', 'October', 'November', 'December']
export const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

export const THEMES = {
  minimal: { bg: '#ffffff', text: '#111111', accent: '#000000', border: '#dddddd', light: '#f5f5f5' },
  pastel: { bg: '#fefefe', text: '#333333', accent: '#8b5cf6', border: '#e9d5ff', light: '#faf5ff' },
  nature: { bg: '#fefefe', text: '#166534', accent: '#22c55e', border: '#bbf7d0', light: '#f0fdf4' },
  ocean: { bg: '#fefefe', text: '#1e40af', accent: '#3b82f6', border: '#bfdbfe', light: '#eff6ff' },
  warm: { bg: '#fffbeb', text: '#92400e', accent: '#f59e0b', border: '#fde68a', light: '#fef3c7' },
  dark: { bg: '#1a1a1a', text: '#f5f5f5', accent: '#a855f7', border: '#404040', light: '#262626' },
}

export const MOTIVATIONAL_QUOTES = [
  "Small daily improvements lead to stunning results.",
  "Consistency is the key to success.",
  "Your habits shape your future.",
  "Progress, not perfection.",
  "One day at a time.",
  "Build habits, build life.",
  "Every day is a fresh start.",
  "Discipline equals freedom.",
]

export const getQuoteForMonth = (month: number) => MOTIVATIONAL_QUOTES[month % MOTIVATIONAL_QUOTES.length]

export const getDaysInMonth = (month: number, year: number) => new Date(year, month + 1, 0).getDate()
