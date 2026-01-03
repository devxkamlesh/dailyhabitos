export interface Habit {
  id: string
  name: string
  type: string
  target_value?: number
  target_unit?: string
  category: string
  icon?: string
  color?: string
  requires_focus?: boolean
}

export interface HabitLog {
  id: string
  habit_id: string
  date: string
  completed: boolean
  value?: number
  notes?: string
  completed_at?: string
}

export interface FocusSession {
  id: string
  habit_id: string
  duration: number
  started_at: string
  completed_at?: string
  status: string
}

export interface DayInfo {
  date: string
  dayName: string
  dayNum: number
  isToday: boolean
}

export interface HistoryPageClientProps {
  habits: Habit[]
  habitLogs: HabitLog[]
  focusSessions: FocusSession[]
  dateRange: { start: string; end: string }
}
