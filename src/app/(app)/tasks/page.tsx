'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, CheckCircle2, Trash2, Calendar, X, Zap, ChevronLeft, ChevronRight, Clock, Repeat, Tag, AlertCircle, Copy, Sparkles, TrendingUp, MoreHorizontal, LayoutGrid, List, CalendarClock, Target, Inbox, ArrowUp, ArrowDown, Minus, type LucideIcon } from 'lucide-react'
import { useAuth } from '@/lib/hooks/use-auth'
import { motion, AnimatePresence } from 'framer-motion'
import NumberFlow from '@number-flow/react'
import { trackTaskCompleted, trackTaskCreated } from '@/lib/analytics'

interface Task {
  id: string
  title: string
  description?: string
  priority: 'low' | 'medium' | 'high'
  due_date?: string
  due_time?: string
  tags: string[]
  is_completed: boolean
  completed_at?: string
  xp_reward: number
  xp_earned: number
  is_recurring: boolean
  recurrence_rule?: string
  recurrence_end_date?: string
}

interface Stats { total: number; completed: number; today_xp: number }

const priorityConfig: Record<'low' | 'medium' | 'high', { color: string; bg: string; border: string; gradient: string; label: string; Icon: LucideIcon }> = {
  high: { color: 'text-rose-500', bg: 'bg-rose-500/10', border: 'border-rose-500/30', gradient: 'from-rose-500/10 to-transparent', label: 'High', Icon: ArrowUp },
  medium: { color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/30', gradient: 'from-amber-500/10 to-transparent', label: 'Medium', Icon: Minus },
  low: { color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', gradient: 'from-emerald-500/10 to-transparent', label: 'Low', Icon: ArrowDown },
}

const tagColors = [
  { bg: 'bg-blue-500/15', text: 'text-blue-400', border: 'border-blue-500/20' },
  { bg: 'bg-violet-500/15', text: 'text-violet-400', border: 'border-violet-500/20' },
  { bg: 'bg-pink-500/15', text: 'text-pink-400', border: 'border-pink-500/20' },
  { bg: 'bg-cyan-500/15', text: 'text-cyan-400', border: 'border-cyan-500/20' },
  { bg: 'bg-orange-500/15', text: 'text-orange-400', border: 'border-orange-500/20' },
]

const timeSlots = [
  { value: '', label: 'No time' },
  { value: '06:00', label: '6 AM' }, { value: '07:00', label: '7 AM' }, { value: '08:00', label: '8 AM' },
  { value: '09:00', label: '9 AM' }, { value: '10:00', label: '10 AM' }, { value: '11:00', label: '11 AM' },
  { value: '12:00', label: '12 PM' }, { value: '13:00', label: '1 PM' }, { value: '14:00', label: '2 PM' },
  { value: '15:00', label: '3 PM' }, { value: '16:00', label: '4 PM' }, { value: '17:00', label: '5 PM' },
  { value: '18:00', label: '6 PM' }, { value: '19:00', label: '7 PM' }, { value: '20:00', label: '8 PM' },
  { value: '21:00', label: '9 PM' }, { value: '22:00', label: '10 PM' },
]

interface FormState {
  title: string; description: string; priority: 'low' | 'medium' | 'high'
  dueDate: string; dueTime: string; tags: string[]; tagInput: string
  recurring: boolean; recurrenceRule: string; recurrenceEnd: string
}

const emptyForm: FormState = { title: '', description: '', priority: 'medium', dueDate: '', dueTime: '', tags: [], tagInput: '', recurring: false, recurrenceRule: 'daily', recurrenceEnd: '' }

export default function TasksPage() {
  const { session } = useAuth()
  const [tasks, setTasks] = useState<Task[]>([])
  const [stats, setStats] = useState<Stats>({ total: 0, completed: 0, today_xp: 0 })
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState<Set<string>>(new Set())
  const [quickAddTitle, setQuickAddTitle] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState<FormState>(emptyForm)
  const [showCalendar, setShowCalendar] = useState(false)
  const [calendarMonth, setCalendarMonth] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [pastTasks, setPastTasks] = useState<Task[]>([])
  const [toast, setToast] = useState<{ message: string; type: 'error' | 'success' } | null>(null)
  const [activeView, setActiveView] = useState<'board' | 'list'>('board')

  const today = new Date().toISOString().split('T')[0]
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0]
  const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0]

  const showToast = (message: string, type: 'error' | 'success' = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const canCompleteTask = (task: Task): { allowed: boolean; reason?: string } => {
    if (task.is_completed) return { allowed: true }
    if (!task.due_date) return { allowed: true }
    if (task.due_date > today) return { allowed: false, reason: 'Move to Today first' }
    if (task.due_date < sevenDaysAgo) return { allowed: false, reason: 'Too old - duplicate instead' }
    return { allowed: true }
  }

  const fetchTasks = useCallback(async () => {
    if (!session?.access_token) return
    try {
      const res = await fetch('/api/tasks?filter=all', { headers: { Authorization: `Bearer ${session.access_token}` } })
      const data = await res.json()
      if (data.success) { setTasks(data.data || []); setStats(data.stats || { total: 0, completed: 0, today_xp: 0 }) }
    } catch (e) { console.error('Failed to fetch tasks:', e) }
    finally { setLoading(false) }
  }, [session?.access_token])

  useEffect(() => { fetchTasks() }, [fetchTasks])

  const fetchPastTasks = async (date: string) => {
    if (!session?.access_token) return
    try {
      const res = await fetch(`/api/tasks?filter=date&date=${date}`, { headers: { Authorization: `Bearer ${session.access_token}` } })
      const data = await res.json()
      if (data.success) setPastTasks(data.data || [])
    } catch (e) { console.error(e) }
  }

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!quickAddTitle.trim() || !session?.access_token) return
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ title: quickAddTitle.trim(), priority: 'medium', due_date: today })
      })
      const data = await res.json()
      if (data.success) {
        setTasks(prev => [data.data, ...prev]); setQuickAddTitle('')
        setStats(prev => ({ ...prev, total: prev.total + 1 }))
        showToast('Task added!', 'success')
      }
    } catch (e) { console.error(e) }
  }

  const handleFormAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim() || !session?.access_token) return
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({
          title: formData.title.trim(), description: formData.description.trim() || undefined,
          priority: formData.priority, due_date: formData.dueDate || today, due_time: formData.dueTime || undefined,
          tags: formData.tags, is_recurring: formData.recurring,
          recurrence_rule: formData.recurring ? formData.recurrenceRule : undefined,
          recurrence_end_date: formData.recurring && formData.recurrenceEnd ? formData.recurrenceEnd : undefined,
        })
      })
      const data = await res.json()
      if (data.success) {
        setTasks(prev => [data.data, ...prev]); setShowModal(false)
        setFormData(emptyForm)
        setStats(prev => ({ ...prev, total: prev.total + 1 }))
        showToast('Task created!', 'success')
        trackTaskCreated({
          priority: formData.priority,
          has_due_date: !!formData.dueDate,
          has_time_slot: !!formData.dueTime,
          is_recurring: formData.recurring
        })
      }
    } catch (e) { console.error(e) }
  }

  const handleToggleComplete = async (task: Task) => {
    if (processing.has(task.id)) return
    const check = canCompleteTask(task)
    if (!check.allowed && !task.is_completed) { showToast(check.reason || 'Cannot complete', 'error'); return }

    setProcessing(prev => new Set(prev).add(task.id))
    try {
      if (task.is_completed) {
        const res = await fetch(`/api/tasks/complete?task_id=${task.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${session?.access_token}` } })
        const data = await res.json()
        if (res.ok && data.success !== false) {
          setTasks(prev => prev.map(t => t.id === task.id ? { ...t, is_completed: false, xp_earned: 0 } : t))
          setStats(prev => ({ ...prev, completed: prev.completed - 1, today_xp: Math.max(0, prev.today_xp - task.xp_earned) }))
        } else if (data.error) showToast(data.error, 'error')
      } else {
        const res = await fetch('/api/tasks/complete', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token}` },
          body: JSON.stringify({ task_id: task.id })
        })
        const data = await res.json()
        if (data.success) {
          setTasks(prev => prev.map(t => t.id === task.id ? { ...t, is_completed: true, xp_earned: data.data.total_xp, completed_at: new Date().toISOString() } : t))
          setStats(prev => ({ ...prev, completed: prev.completed + 1, today_xp: prev.today_xp + data.data.total_xp }))
          showToast(`+${data.data.total_xp} XP earned!`, 'success')
          trackTaskCompleted({
            task_id: task.id,
            priority: task.priority,
            xp_earned: data.data.total_xp,
            was_overdue: task.due_date ? new Date(task.due_date) < new Date(new Date().toDateString()) : false
          })
        } else if (data.error) showToast(data.error, 'error')
      }
    } catch (e) { console.error(e) }
    finally { setProcessing(prev => { const next = new Set(prev); next.delete(task.id); return next }) }
  }

  const handleDeleteTask = async (taskId: string) => {
    try {
      const res = await fetch(`/api/tasks?id=${taskId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${session?.access_token}` } })
      if (res.ok) {
        const deletedTask = tasks.find(t => t.id === taskId)
        setTasks(prev => prev.filter(t => t.id !== taskId))
        setStats(prev => ({ ...prev, total: prev.total - 1, completed: deletedTask?.is_completed ? prev.completed - 1 : prev.completed }))
        showToast('Task deleted', 'success')
      }
    } catch (e) { console.error(e) }
  }

  const handleDuplicateTask = async (task: Task) => {
    if (!session?.access_token) return
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ title: task.title, description: task.description, priority: task.priority, due_date: today, due_time: task.due_time, tags: task.tags })
      })
      const data = await res.json()
      if (data.success) { setTasks(prev => [data.data, ...prev]); setStats(prev => ({ ...prev, total: prev.total + 1 })); showToast('Task duplicated for today!', 'success') }
    } catch (e) { console.error(e) }
  }

  const handleMoveTask = async (taskId: string, newDueDate: string) => {
    if (!session?.access_token) return
    try {
      const res = await fetch('/api/tasks', { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ id: taskId, due_date: newDueDate }) })
      if (res.ok) { setTasks(prev => prev.map(t => t.id === taskId ? { ...t, due_date: newDueDate } : t)); showToast('Task moved!', 'success') }
    } catch (e) { console.error(e) }
  }

  // Categorize tasks
  const overdueTasks = tasks.filter(t => !t.is_completed && t.due_date && t.due_date < today)
  const todayTasks = tasks.filter(t => !t.is_completed && (!t.due_date || t.due_date === today))
  const tomorrowTasks = tasks.filter(t => !t.is_completed && t.due_date === tomorrow)
  const upcomingTasks = tasks.filter(t => !t.is_completed && t.due_date && t.due_date > tomorrow)
  const completedTasks = tasks.filter(t => t.is_completed).slice(0, 8)
  const completionRate = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0

  // Calendar helpers
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear(); const month = date.getMonth()
    const firstDay = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const days: (number | null)[] = []
    for (let i = 0; i < firstDay; i++) days.push(null)
    for (let i = 1; i <= daysInMonth; i++) days.push(i)
    return days
  }

  const formatDateStr = (day: number) => {
    const year = calendarMonth.getFullYear()
    const month = String(calendarMonth.getMonth() + 1).padStart(2, '0')
    return `${year}-${month}-${String(day).padStart(2, '0')}`
  }

  const getTaskCountForDay = (day: number) => tasks.filter(t => t.due_date === formatDateStr(day)).length

  const handleAddTag = () => {
    const tag = formData.tagInput.trim().toLowerCase().replace(/[^a-z0-9]/g, '')
    if (tag && !formData.tags.includes(tag) && formData.tags.length < 5) {
      setFormData(prev => ({ ...prev, tags: [...prev.tags, tag], tagInput: '' }))
    }
  }

  const columns: { title: string; Icon: LucideIcon; color: string; tasks: Task[]; target: string; isToday?: boolean; isCompleted?: boolean }[] = [
    { title: 'Overdue', Icon: AlertCircle, color: 'rose', tasks: overdueTasks, target: '' },
    { title: 'Today', Icon: Target, color: 'primary', tasks: todayTasks, target: today, isToday: true },
    { title: 'Tomorrow', Icon: CalendarClock, color: 'amber', tasks: tomorrowTasks, target: tomorrow },
    { title: 'Done', Icon: CheckCircle2, color: 'emerald', tasks: completedTasks, target: '', isCompleted: true },
  ]

  const listGroups: { key: string; title: string; Icon: LucideIcon; tone: string; tasks: Task[] }[] = [
    { key: 'overdue', title: 'Overdue', Icon: AlertCircle, tone: 'text-rose-500', tasks: overdueTasks },
    { key: 'today', title: 'Today', Icon: Target, tone: 'text-primary', tasks: todayTasks },
    { key: 'tomorrow', title: 'Tomorrow', Icon: CalendarClock, tone: 'text-amber-500', tasks: tomorrowTasks },
    { key: 'upcoming', title: 'Upcoming', Icon: TrendingUp, tone: 'text-violet-500', tasks: upcomingTasks },
    { key: 'done', title: 'Completed', Icon: CheckCircle2, tone: 'text-emerald-500', tasks: completedTasks },
  ]

  return (
    <div className="space-y-6 pb-8">
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: -20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-4 right-4 z-50 flex items-center gap-3 rounded-2xl px-4 py-3 shadow-2xl backdrop-blur-xl ${toast.type === 'error' ? 'bg-rose-500/90 text-white' : 'bg-emerald-500/90 text-white'}`}>
            {toast.type === 'success' ? <Sparkles size={18} /> : <AlertCircle size={18} />}
            <span className="text-sm font-medium">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Tasks</h1>
          <p className="text-sm text-foreground-muted">Stay focused, get things done</p>
        </div>

        {/* Compact stat strip */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-card px-4 py-2.5">
            <CheckCircle2 size={16} className="text-emerald-500" />
            <div>
              <p className="text-sm font-bold leading-none text-foreground"><NumberFlow value={stats.completed} /></p>
              <p className="mt-0.5 text-[10px] text-foreground-muted">Completed</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-2xl border border-border bg-card px-4 py-2.5">
            <Zap size={16} className="text-primary" />
            <div>
              <p className="text-sm font-bold leading-none text-primary">+<NumberFlow value={stats.today_xp} /></p>
              <p className="mt-0.5 text-[10px] text-foreground-muted">XP Today</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-2">
            <div className="relative h-10 w-10">
              <svg className="h-10 w-10 -rotate-90">
                <circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="3.5" className="text-surface" />
                <circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="3.5" strokeDasharray={100.5} strokeDashoffset={100.5 - (100.5 * completionRate / 100)} strokeLinecap="round" className="text-primary transition-all duration-500" />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-foreground">{completionRate}%</span>
            </div>
            <div className="hidden sm:block">
              <p className="text-sm font-bold leading-none text-foreground">Done</p>
              <p className="mt-0.5 text-[10px] text-foreground-muted">Overall</p>
            </div>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <form onSubmit={handleQuickAdd} className="flex-1">
          <div className="relative">
            <input type="text" value={quickAddTitle} onChange={(e) => setQuickAddTitle(e.target.value)} placeholder="Add a quick task for today..."
              className="w-full rounded-2xl border border-border bg-card py-3 pl-4 pr-12 text-foreground transition-all focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
            <button type="submit" disabled={!quickAddTitle.trim()} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-xl bg-primary p-2 text-white transition-all hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50">
              <Plus size={18} />
            </button>
          </div>
        </form>

        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex rounded-2xl border border-border bg-card p-1">
            {([['board', LayoutGrid], ['list', List]] as const).map(([view, Icon]) => (
              <button key={view} onClick={() => setActiveView(view)} title={view === 'board' ? 'Board view' : 'List view'}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium capitalize transition-all ${activeView === view ? 'bg-primary text-white shadow-sm' : 'text-foreground-muted hover:text-foreground'}`}>
                <Icon size={16} />
                <span className="hidden sm:inline">{view}</span>
              </button>
            ))}
          </div>

          <button onClick={() => setShowCalendar(!showCalendar)} className={`flex items-center gap-2 rounded-2xl border px-4 py-3 transition-all ${showCalendar ? 'border-primary bg-primary text-white' : 'border-border bg-card text-foreground hover:border-primary/50'}`}>
            <Calendar size={18} />
            <span className="hidden sm:inline">Calendar</span>
          </button>
          <button onClick={() => setShowModal(true)} className="flex items-center gap-2 rounded-2xl bg-primary px-4 py-3 text-white shadow-lg shadow-primary/25 transition-all hover:bg-primary/90">
            <Plus size={18} />
            <span>New Task</span>
          </button>
        </div>
      </div>

      {/* Calendar Panel */}
      <AnimatePresence>
        {showCalendar && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="rounded-3xl border border-border bg-card p-5">
              <div className="mb-4 flex items-center justify-between">
                <button onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1))} className="rounded-xl p-2 transition-colors hover:bg-surface"><ChevronLeft size={20} /></button>
                <h3 className="text-lg font-semibold text-foreground">{calendarMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h3>
                <button onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1))} className="rounded-xl p-2 transition-colors hover:bg-surface"><ChevronRight size={20} /></button>
              </div>
              <div className="mb-2 grid grid-cols-7 gap-1 text-center text-xs font-medium text-foreground-muted">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={i} className="py-2">{d}</div>)}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {getDaysInMonth(calendarMonth).map((day, i) => {
                  if (!day) return <div key={i} />
                  const dateStr = formatDateStr(day)
                  const isSelected = selectedDate === dateStr
                  const taskCount = getTaskCountForDay(day)
                  const isToday = dateStr === today
                  return (
                    <button key={i} onClick={() => { setSelectedDate(dateStr); fetchPastTasks(dateStr) }}
                      className={`relative rounded-xl p-3 text-sm transition-all ${isSelected ? 'bg-primary text-white shadow-lg shadow-primary/30' : isToday ? 'bg-primary/10 font-semibold text-primary' : 'text-foreground hover:bg-surface'}`}>
                      {day}
                      {taskCount > 0 && <span className={`absolute bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full ${isSelected ? 'bg-white' : 'bg-primary'}`} />}
                    </button>
                  )
                })}
              </div>
              {selectedDate && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 border-t border-border pt-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="font-medium text-foreground">{new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</h4>
                    <button onClick={() => { setSelectedDate(null); setPastTasks([]) }} className="rounded-lg px-2 py-1 text-xs text-foreground-muted transition-colors hover:bg-surface hover:text-foreground">Clear</button>
                  </div>
                  {pastTasks.length === 0 ? <p className="py-4 text-center text-sm text-foreground-muted">No tasks for this date</p> : (
                    <div className="max-h-48 space-y-2 overflow-y-auto pr-2">{pastTasks.map(task => <TaskCard key={task.id} task={task} onToggle={() => handleToggleComplete(task)} onDelete={() => handleDeleteTask(task.id)} onDuplicate={() => handleDuplicateTask(task)} processing={processing.has(task.id)} canComplete={canCompleteTask(task)} compact />)}</div>
                  )}
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map(i => <div key={i} className="h-64 animate-pulse rounded-3xl border border-border bg-card" />)}
        </div>
      ) : tasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card py-16 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Target size={28} /></div>
          <h3 className="mb-1 text-lg font-semibold text-foreground">No tasks yet</h3>
          <p className="mb-6 max-w-xs text-sm text-foreground-muted">Add your first task above, or create one with a due date and priority.</p>
          <button onClick={() => setShowModal(true)} className="flex items-center gap-2 rounded-2xl bg-primary px-5 py-2.5 font-medium text-white transition-all hover:bg-primary/90">
            <Plus size={18} /> New Task
          </button>
        </div>
      ) : activeView === 'board' ? (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {columns.map(col => (
              <KanbanColumn key={col.title} title={col.title} Icon={col.Icon} count={col.tasks.length} color={col.color} tasks={col.tasks} processing={processing}
                onToggle={handleToggleComplete} onDelete={handleDeleteTask} onDuplicate={handleDuplicateTask} onMove={handleMoveTask}
                targetDate={col.target} canComplete={canCompleteTask} isToday={col.isToday} isCompleted={col.isCompleted} />
            ))}
          </div>

          {/* Upcoming Section */}
          {upcomingTasks.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-6 overflow-hidden rounded-3xl border border-border bg-card">
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-violet-500/10 p-2"><TrendingUp size={18} className="text-violet-500" /></div>
                  <div>
                    <h2 className="font-semibold text-foreground">Upcoming</h2>
                    <p className="text-xs text-foreground-muted">{upcomingTasks.length} tasks scheduled</p>
                  </div>
                </div>
              </div>
              <div className="grid max-h-72 grid-cols-1 gap-3 overflow-y-auto p-4 md:grid-cols-2 lg:grid-cols-3">
                {upcomingTasks.slice(0, 9).map(task => <TaskCard key={task.id} task={task} processing={processing.has(task.id)} onToggle={() => handleToggleComplete(task)} onDelete={() => handleDeleteTask(task.id)} onDuplicate={() => handleDuplicateTask(task)} showDate canComplete={canCompleteTask(task)} />)}
              </div>
            </motion.div>
          )}
        </>
      ) : (
        /* List view */
        <div className="space-y-4">
          {listGroups.filter(g => g.tasks.length > 0).map(group => (
            <motion.div key={group.key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="overflow-hidden rounded-3xl border border-border bg-card">
              <div className="flex items-center gap-2.5 border-b border-border px-5 py-3.5">
                <group.Icon size={18} className={group.tone} />
                <h2 className="font-semibold text-foreground">{group.title}</h2>
                <span className="ml-auto rounded-full bg-surface px-2.5 py-0.5 text-xs font-bold text-foreground-muted">{group.tasks.length}</span>
              </div>
              <div className="divide-y divide-border">
                {group.tasks.map(task => (
                  <div key={task.id} className="p-3">
                    <TaskCard task={task} processing={processing.has(task.id)} onToggle={() => handleToggleComplete(task)} onDelete={() => handleDeleteTask(task.id)} onDuplicate={() => handleDuplicateTask(task)} showDate={group.key === 'upcoming' || group.key === 'done'} canComplete={canCompleteTask(task)} />
                  </div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Add Task Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={() => setShowModal(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-lg overflow-hidden rounded-3xl border border-border bg-card shadow-2xl" onClick={e => e.stopPropagation()}>
              <div className="border-b border-border bg-gradient-to-r from-primary/10 to-transparent px-6 py-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-foreground">Create Task</h2>
                  <button onClick={() => setShowModal(false)} className="rounded-xl p-2 text-foreground-muted transition-colors hover:bg-surface hover:text-foreground"><X size={20} /></button>
                </div>
              </div>
              <form onSubmit={handleFormAdd} className="max-h-[70vh] space-y-5 overflow-y-auto p-6">
                <input type="text" value={formData.title} onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))} placeholder="What needs to be done?"
                  className="w-full rounded-2xl border border-border bg-surface px-4 py-3 text-lg font-medium text-foreground transition-all placeholder:text-foreground-muted/50 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" autoFocus />
                <textarea value={formData.description} onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))} placeholder="Add description..." rows={2}
                  className="w-full resize-none rounded-2xl border border-border bg-surface px-4 py-3 text-foreground transition-all focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />

                {/* Priority */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-foreground">Priority</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['low', 'medium', 'high'] as const).map(p => {
                      const P = priorityConfig[p]
                      return (
                        <button key={p} type="button" onClick={() => setFormData(prev => ({ ...prev, priority: p }))}
                          className={`flex items-center justify-center gap-2 rounded-2xl border-2 p-3 transition-all ${formData.priority === p ? `${P.bg} ${P.border} ${P.color}` : 'border-border text-foreground-muted hover:border-border-hover'}`}>
                          <P.Icon size={16} />
                          <span className="font-medium">{P.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Date & Time */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-foreground">Due Date</label>
                    <input type="date" value={formData.dueDate} onChange={(e) => setFormData(prev => ({ ...prev, dueDate: e.target.value }))}
                      className="w-full rounded-2xl border border-border bg-surface px-4 py-3 text-foreground transition-all focus:border-primary focus:outline-none" />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-foreground">Time</label>
                    <select value={formData.dueTime} onChange={(e) => setFormData(prev => ({ ...prev, dueTime: e.target.value }))}
                      className="w-full rounded-2xl border border-border bg-surface px-4 py-3 text-foreground transition-all focus:border-primary focus:outline-none">
                      {timeSlots.map(slot => <option key={slot.value} value={slot.value}>{slot.label}</option>)}
                    </select>
                  </div>
                </div>

                {/* Tags */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-foreground">Tags</label>
                  <div className="flex gap-2">
                    <input type="text" value={formData.tagInput} onChange={(e) => setFormData(prev => ({ ...prev, tagInput: e.target.value }))} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())} placeholder="Add tag..."
                      className="flex-1 rounded-xl border border-border bg-surface px-4 py-2.5 text-foreground transition-all focus:border-primary focus:outline-none" />
                    <button type="button" onClick={handleAddTag} disabled={!formData.tagInput.trim() || formData.tags.length >= 5} className="rounded-xl border border-border bg-surface px-4 py-2.5 transition-all hover:bg-surface-secondary disabled:opacity-50"><Tag size={18} /></button>
                  </div>
                  {formData.tags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {formData.tags.map((tag, i) => (
                        <span key={i} className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-sm font-medium text-primary">
                          #{tag}
                          <button type="button" onClick={() => setFormData(prev => ({ ...prev, tags: prev.tags.filter(t => t !== tag) }))} className="transition-colors hover:text-rose-500"><X size={14} /></button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Recurring */}
                <div className="rounded-2xl bg-surface p-4">
                  <div className="flex items-center gap-4">
                    <label className="flex flex-1 cursor-pointer items-center gap-3">
                      <input type="checkbox" checked={formData.recurring} onChange={(e) => setFormData(prev => ({ ...prev, recurring: e.target.checked }))} className="h-5 w-5 rounded-lg border-border text-primary focus:ring-primary" />
                      <Repeat size={18} className="text-foreground-muted" />
                      <span className="font-medium text-foreground">Repeat</span>
                    </label>
                    {formData.recurring && (
                      <select value={formData.recurrenceRule} onChange={(e) => setFormData(prev => ({ ...prev, recurrenceRule: e.target.value }))} className="rounded-xl border border-border bg-card px-4 py-2 text-foreground">
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                      </select>
                    )}
                  </div>
                  {formData.recurring && (
                    <div className="mt-3 border-t border-border pt-3">
                      <label className="mb-1.5 block text-sm font-medium text-foreground">Repeat until <span className="font-normal text-foreground-muted">(optional)</span></label>
                      <input type="date" value={formData.recurrenceEnd} min={formData.dueDate || today} onChange={(e) => setFormData(prev => ({ ...prev, recurrenceEnd: e.target.value }))}
                        className="w-full rounded-xl border border-border bg-card px-4 py-2.5 text-foreground transition-all focus:border-primary focus:outline-none" />
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-foreground-muted">
                        <CalendarClock size={12} />
                        {formData.recurrenceEnd ? `Stops repeating after ${new Date(formData.recurrenceEnd + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}` : 'Leave empty to repeat forever'}
                      </p>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowModal(false)} className="flex-1 rounded-2xl bg-surface px-6 py-3 font-medium text-foreground transition-all hover:bg-surface-secondary">Cancel</button>
                  <button type="submit" disabled={!formData.title.trim()} className="flex-1 rounded-2xl bg-primary px-6 py-3 font-medium text-white shadow-lg shadow-primary/25 transition-all hover:bg-primary/90 disabled:opacity-50">Create Task</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function KanbanColumn({ title, Icon, count, color, tasks, processing, onToggle, onDelete, onDuplicate, onMove, targetDate, canComplete, isToday = false, isCompleted = false }: {
  title: string; Icon: LucideIcon; count: number; color: string; tasks: Task[]; processing: Set<string>
  onToggle: (task: Task) => void; onDelete: (taskId: string) => void; onDuplicate: (task: Task) => void; onMove: (taskId: string, date: string) => void
  targetDate: string; canComplete: (task: Task) => { allowed: boolean; reason?: string }; isToday?: boolean; isCompleted?: boolean
}) {
  const [isDragOver, setIsDragOver] = useState(false)
  const colorClasses: Record<string, { bg: string; border: string; text: string; glow: string }> = {
    rose: { bg: 'bg-rose-500/10', border: 'border-rose-500/30', text: 'text-rose-500', glow: 'shadow-rose-500/20' },
    primary: { bg: 'bg-primary/10', border: 'border-primary/30', text: 'text-primary', glow: 'shadow-primary/20' },
    amber: { bg: 'bg-amber-500/10', border: 'border-amber-500/30', text: 'text-amber-500', glow: 'shadow-amber-500/20' },
    emerald: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-500', glow: 'shadow-emerald-500/20' },
  }
  const c = colorClasses[color] || colorClasses.primary

  return (
    <div className="flex flex-col">
      <div className={`flex items-center gap-2 rounded-t-2xl border border-b-0 px-4 py-3 ${c.bg} ${c.border}`}>
        <Icon size={16} className={c.text} />
        <span className={`font-semibold ${c.text}`}>{title}</span>
        <span className={`ml-auto rounded-full px-2 py-0.5 text-xs font-bold ${c.bg} ${c.text}`}>{count}</span>
      </div>
      <div onDragOver={(e) => { e.preventDefault(); if (targetDate) setIsDragOver(true) }} onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setIsDragOver(false); const taskId = e.dataTransfer.getData('taskId'); if (taskId && targetDate) onMove(taskId, targetDate) }}
        className={`min-h-[240px] flex-1 space-y-2 rounded-b-2xl border border-t-0 bg-card p-3 transition-all ${c.border} ${isDragOver ? `${c.bg} shadow-lg ${c.glow}` : ''} ${isToday ? 'ring-2 ring-primary/20' : ''}`}>
        {tasks.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-8 text-foreground-muted">
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-surface">
              {isDragOver ? <Inbox size={22} className="text-primary" /> : <Icon size={22} className="opacity-60" />}
            </div>
            <p className="text-sm">{isDragOver ? 'Drop here' : 'No tasks'}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {tasks.map((task, i) => (
              <motion.div key={task.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <TaskCard task={task} processing={processing.has(task.id)} onToggle={() => onToggle(task)} onDelete={() => onDelete(task.id)} onDuplicate={() => onDuplicate(task)} draggable={!isCompleted} canComplete={canComplete(task)} />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function TaskCard({ task, processing, onToggle, onDelete, onDuplicate, showDate = false, draggable = false, canComplete, compact = false }: {
  task: Task; processing: boolean; onToggle: () => void; onDelete: () => void; onDuplicate?: () => void; showDate?: boolean; draggable?: boolean; canComplete: { allowed: boolean; reason?: string }; compact?: boolean
}) {
  const priority = priorityConfig[task.priority]
  const PriorityIcon = priority.Icon
  const getTagColor = (tag: string) => tagColors[tag.length % tagColors.length]
  const [showMenu, setShowMenu] = useState(false)

  const formatTime = (time?: string) => {
    if (!time) return null
    const [h] = time.split(':')
    const hour = parseInt(h)
    return `${hour > 12 ? hour - 12 : hour || 12}${hour >= 12 ? 'pm' : 'am'}`
  }
  const formatShortDate = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

  return (
    <motion.div layout draggable={draggable && !task.is_completed} onDragStart={(e: any) => { e.dataTransfer?.setData('taskId', task.id) }}
      whileHover={{ scale: draggable ? 1.02 : 1 }} whileTap={{ scale: draggable ? 0.98 : 1 }}
      className={`group relative rounded-2xl border p-3 transition-all ${draggable && !task.is_completed ? 'cursor-grab active:cursor-grabbing' : ''} ${task.is_completed ? 'border-emerald-500/20 bg-emerald-500/5' : `border-border bg-gradient-to-br ${priority.gradient} hover:border-primary/30 hover:shadow-lg`} ${!canComplete.allowed && !task.is_completed ? 'opacity-70' : ''}`}>

      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <button onClick={onToggle} disabled={processing || (!canComplete.allowed && !task.is_completed)}
          className={`mt-0.5 flex-shrink-0 transition-all ${processing ? 'animate-pulse' : ''}`}>
          {task.is_completed ? (
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500">
              <CheckCircle2 size={16} className="text-white" />
            </div>
          ) : (
            <div className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${priority.border} ${canComplete.allowed ? 'group-hover:border-primary hover:scale-110' : ''} transition-all`}>
              {canComplete.allowed && <div className={`h-2.5 w-2.5 rounded-full ${priority.bg} opacity-0 transition-opacity group-hover:opacity-100`} />}
            </div>
          )}
        </button>

        {/* Content */}
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-1.5">
            <span className={`flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold ${priority.bg} ${priority.color}`}><PriorityIcon size={10} /> {priority.label}</span>
            {task.is_recurring && (
              <span className="flex items-center gap-1 rounded-lg bg-violet-500/10 px-2 py-0.5 text-[10px] text-violet-500">
                <Repeat size={10} />{task.recurrence_rule}{task.recurrence_end_date ? ` · til ${formatShortDate(task.recurrence_end_date)}` : ''}
              </span>
            )}
            {task.due_time && <span className="flex items-center gap-1 rounded-lg bg-surface px-2 py-0.5 text-[10px] text-foreground-muted"><Clock size={10} />{formatTime(task.due_time)}</span>}
            {showDate && task.due_date && <span className="flex items-center gap-1 rounded-lg bg-surface px-2 py-0.5 text-[10px] text-foreground-muted"><Calendar size={10} />{formatShortDate(task.due_date)}</span>}
          </div>
          <h3 className={`text-sm font-medium leading-snug ${task.is_completed ? 'text-foreground-muted line-through' : 'text-foreground'}`}>{task.title}</h3>

          {/* Tags */}
          {!compact && task.tags && task.tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {task.tags.map((tag, i) => {
                const color = getTagColor(tag)
                return <span key={i} className={`rounded-lg px-2 py-0.5 text-[10px] font-medium ${color.bg} ${color.text} border ${color.border}`}>#{tag}</span>
              })}
            </div>
          )}

          {/* Cannot complete message */}
          {!canComplete.allowed && !task.is_completed && (
            <p className="mt-1.5 flex items-center gap-1 text-[10px] text-rose-500"><AlertCircle size={10} /> {canComplete.reason}</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-shrink-0 items-center gap-1">
          <span className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold ${task.is_completed ? 'bg-emerald-500/15 text-emerald-500' : 'bg-primary/10 text-primary'}`}>
            <Zap size={12} />+{task.is_completed ? task.xp_earned : task.xp_reward}
          </span>

          <div className="relative">
            <button onClick={() => setShowMenu(!showMenu)} className="rounded-lg p-1.5 text-foreground-muted opacity-0 transition-all hover:bg-surface hover:text-foreground group-hover:opacity-100">
              <MoreHorizontal size={14} />
            </button>
            {showMenu && (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="absolute right-0 top-full z-10 mt-1 min-w-[120px] rounded-xl border border-border bg-card py-1 shadow-xl">
                {onDuplicate && <button onClick={() => { onDuplicate(); setShowMenu(false) }} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-surface"><Copy size={14} /> Duplicate</button>}
                <button onClick={() => { onDelete(); setShowMenu(false) }} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-rose-500 hover:bg-surface"><Trash2 size={14} /> Delete</button>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
