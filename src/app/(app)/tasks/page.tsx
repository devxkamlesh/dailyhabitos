'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, CheckCircle2, Circle, Trash2, Calendar, X, Zap, ChevronLeft, ChevronRight, Clock, Repeat, Tag, AlertCircle, Copy, Sparkles, Target, TrendingUp, MoreHorizontal, GripVertical } from 'lucide-react'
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
}

interface Stats { total: number; completed: number; today_xp: number }

const priorityConfig = {
  high: { color: 'text-rose-500', bg: 'bg-rose-500/10', border: 'border-rose-500/30', gradient: 'from-rose-500/20 to-rose-500/5', label: 'High', icon: '🔥' },
  medium: { color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/30', gradient: 'from-amber-500/20 to-amber-500/5', label: 'Medium', icon: '⚡' },
  low: { color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', gradient: 'from-emerald-500/20 to-emerald-500/5', label: 'Low', icon: '🌱' },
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

export default function TasksPage() {
  const { session } = useAuth()
  const [tasks, setTasks] = useState<Task[]>([])
  const [stats, setStats] = useState<Stats>({ total: 0, completed: 0, today_xp: 0 })
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState<Set<string>>(new Set())
  const [quickAddTitle, setQuickAddTitle] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState<{ title: string; description: string; priority: 'low' | 'medium' | 'high'; dueDate: string; dueTime: string; tags: string[]; tagInput: string; recurring: boolean; recurrenceRule: string }>({ title: '', description: '', priority: 'medium', dueDate: '', dueTime: '', tags: [], tagInput: '', recurring: false, recurrenceRule: '' })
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
          tags: formData.tags, is_recurring: formData.recurring, recurrence_rule: formData.recurring ? formData.recurrenceRule : undefined
        })
      })
      const data = await res.json()
      if (data.success) {
        setTasks(prev => [data.data, ...prev]); setShowModal(false)
        setFormData({ title: '', description: '', priority: 'medium', dueDate: '', dueTime: '', tags: [], tagInput: '', recurring: false, recurrenceRule: '' })
        setStats(prev => ({ ...prev, total: prev.total + 1 }))
        showToast('Task created!', 'success')
        // Track task creation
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
          // Track task completion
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

  return (
    <div className="space-y-6 pb-8">
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: -20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl backdrop-blur-xl ${toast.type === 'error' ? 'bg-rose-500/90 text-white' : 'bg-emerald-500/90 text-white'}`}>
            {toast.type === 'success' ? <Sparkles size={18} /> : <AlertCircle size={18} />}
            <span className="text-sm font-medium">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Stats Section */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/20 via-primary/10 to-transparent border border-primary/20 p-6">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-1">Tasks</h1>
            <p className="text-foreground-muted">Stay focused, get things done</p>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-foreground"><NumberFlow value={stats.completed} /></div>
              <div className="text-xs text-foreground-muted">Completed</div>
            </div>
            <div className="w-px h-10 bg-border" />
            <div className="text-center">
              <div className="text-3xl font-bold text-primary">+<NumberFlow value={stats.today_xp} /></div>
              <div className="text-xs text-foreground-muted">XP Today</div>
            </div>
            <div className="w-px h-10 bg-border" />
            <div className="text-center">
              <div className="relative w-14 h-14">
                <svg className="w-14 h-14 -rotate-90">
                  <circle cx="28" cy="28" r="24" fill="none" stroke="currentColor" strokeWidth="4" className="text-surface" />
                  <circle cx="28" cy="28" r="24" fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray={150.8} strokeDashoffset={150.8 - (150.8 * completionRate / 100)} strokeLinecap="round" className="text-primary transition-all duration-500" />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-foreground">{completionRate}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <form onSubmit={handleQuickAdd} className="flex-1 flex gap-2">
          <div className="flex-1 relative">
            <input type="text" value={quickAddTitle} onChange={(e) => setQuickAddTitle(e.target.value)} placeholder="Add a quick task for today..." 
              className="w-full pl-4 pr-12 py-3 bg-card rounded-2xl border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none text-foreground transition-all" />
            <button type="submit" disabled={!quickAddTitle.trim()} className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-primary text-white rounded-xl hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all">
              <Plus size={18} />
            </button>
          </div>
        </form>
        <div className="flex gap-2">
          <button onClick={() => setShowCalendar(!showCalendar)} className={`px-4 py-3 rounded-2xl border transition-all flex items-center gap-2 ${showCalendar ? 'bg-primary text-white border-primary' : 'bg-card border-border hover:border-primary/50 text-foreground'}`}>
            <Calendar size={18} />
            <span className="hidden sm:inline">Calendar</span>
          </button>
          <button onClick={() => setShowModal(true)} className="px-4 py-3 bg-primary text-white rounded-2xl hover:bg-primary/90 transition-all flex items-center gap-2 shadow-lg shadow-primary/25">
            <Plus size={18} />
            <span>New Task</span>
          </button>
        </div>
      </div>

      {/* Calendar Panel */}
      <AnimatePresence>
        {showCalendar && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="p-5 bg-card rounded-3xl border border-border">
              <div className="flex items-center justify-between mb-4">
                <button onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1))} className="p-2 hover:bg-surface rounded-xl transition-colors"><ChevronLeft size={20} /></button>
                <h3 className="font-semibold text-foreground text-lg">{calendarMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h3>
                <button onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1))} className="p-2 hover:bg-surface rounded-xl transition-colors"><ChevronRight size={20} /></button>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-xs text-foreground-muted mb-2 font-medium">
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
                      className={`relative p-3 text-sm rounded-xl transition-all ${isSelected ? 'bg-primary text-white shadow-lg shadow-primary/30' : isToday ? 'bg-primary/10 text-primary font-semibold' : 'hover:bg-surface text-foreground'}`}>
                      {day}
                      {taskCount > 0 && <span className={`absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-primary'}`} />}
                    </button>
                  )
                })}
              </div>
              {selectedDate && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 pt-4 border-t border-border">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium text-foreground">{new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</h4>
                    <button onClick={() => { setSelectedDate(null); setPastTasks([]) }} className="text-xs text-foreground-muted hover:text-foreground px-2 py-1 rounded-lg hover:bg-surface transition-colors">Clear</button>
                  </div>
                  {pastTasks.length === 0 ? <p className="text-sm text-foreground-muted py-4 text-center">No tasks for this date</p> : (
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-2">{pastTasks.map(task => <TaskCard key={task.id} task={task} onToggle={() => handleToggleComplete(task)} onDelete={() => handleDeleteTask(task.id)} onDuplicate={() => handleDuplicateTask(task)} processing={processing.has(task.id)} canComplete={canCompleteTask(task)} compact />)}</div>
                  )}
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Kanban Board */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="h-64 bg-card rounded-3xl border border-border animate-pulse" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <KanbanColumn title="Overdue" icon="🔴" count={overdueTasks.length} color="rose" tasks={overdueTasks} processing={processing} onToggle={handleToggleComplete} onDelete={handleDeleteTask} onDuplicate={handleDuplicateTask} onMove={handleMoveTask} targetDate="" canComplete={canCompleteTask} />
          <KanbanColumn title="Today" icon="🎯" count={todayTasks.length} color="primary" tasks={todayTasks} processing={processing} onToggle={handleToggleComplete} onDelete={handleDeleteTask} onDuplicate={handleDuplicateTask} onMove={handleMoveTask} targetDate={today} canComplete={canCompleteTask} isToday />
          <KanbanColumn title="Tomorrow" icon="📅" count={tomorrowTasks.length} color="amber" tasks={tomorrowTasks} processing={processing} onToggle={handleToggleComplete} onDelete={handleDeleteTask} onDuplicate={handleDuplicateTask} onMove={handleMoveTask} targetDate={tomorrow} canComplete={canCompleteTask} />
          <KanbanColumn title="Done" icon="✅" count={completedTasks.length} color="emerald" tasks={completedTasks} processing={processing} onToggle={handleToggleComplete} onDelete={handleDeleteTask} onDuplicate={handleDuplicateTask} onMove={handleMoveTask} targetDate="" canComplete={canCompleteTask} isCompleted />
        </div>
      )}

      {/* Upcoming Section */}
      {upcomingTasks.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-card rounded-3xl border border-border overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-violet-500/10"><TrendingUp size={18} className="text-violet-500" /></div>
              <div>
                <h2 className="font-semibold text-foreground">Upcoming</h2>
                <p className="text-xs text-foreground-muted">{upcomingTasks.length} tasks scheduled</p>
              </div>
            </div>
          </div>
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-72 overflow-y-auto">
            {upcomingTasks.slice(0, 9).map(task => <TaskCard key={task.id} task={task} processing={processing.has(task.id)} onToggle={() => handleToggleComplete(task)} onDelete={() => handleDeleteTask(task.id)} onDuplicate={() => handleDuplicateTask(task)} showDate canComplete={canCompleteTask(task)} />)}
          </div>
        </motion.div>
      )}

      {/* Add Task Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setShowModal(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }} 
              className="w-full max-w-lg bg-card rounded-3xl border border-border shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
              <div className="px-6 py-4 border-b border-border bg-gradient-to-r from-primary/10 to-transparent">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-foreground">Create Task</h2>
                  <button onClick={() => setShowModal(false)} className="p-2 text-foreground-muted hover:text-foreground hover:bg-surface rounded-xl transition-colors"><X size={20} /></button>
                </div>
              </div>
              <form onSubmit={handleFormAdd} className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
                <div>
                  <input type="text" value={formData.title} onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))} placeholder="What needs to be done?" 
                    className="w-full px-4 py-3 bg-surface rounded-2xl border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none text-foreground text-lg font-medium placeholder:text-foreground-muted/50 transition-all" autoFocus />
                </div>
                <div>
                  <textarea value={formData.description} onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))} placeholder="Add description..." rows={2} 
                    className="w-full px-4 py-3 bg-surface rounded-2xl border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none text-foreground resize-none transition-all" />
                </div>
                
                {/* Priority Selection */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Priority</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['low', 'medium', 'high'] as const).map(p => (
                      <button key={p} type="button" onClick={() => setFormData(prev => ({ ...prev, priority: p }))}
                        className={`p-3 rounded-2xl border-2 transition-all flex items-center justify-center gap-2 ${formData.priority === p ? `${priorityConfig[p].bg} ${priorityConfig[p].border} ${priorityConfig[p].color}` : 'border-border hover:border-border-hover'}`}>
                        <span>{priorityConfig[p].icon}</span>
                        <span className="font-medium">{priorityConfig[p].label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Date & Time */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Due Date</label>
                    <input type="date" value={formData.dueDate} onChange={(e) => setFormData(prev => ({ ...prev, dueDate: e.target.value }))} 
                      className="w-full px-4 py-3 bg-surface rounded-2xl border border-border focus:border-primary focus:outline-none text-foreground transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Time</label>
                    <select value={formData.dueTime} onChange={(e) => setFormData(prev => ({ ...prev, dueTime: e.target.value }))} 
                      className="w-full px-4 py-3 bg-surface rounded-2xl border border-border focus:border-primary focus:outline-none text-foreground transition-all">
                      {timeSlots.map(slot => <option key={slot.value} value={slot.value}>{slot.label}</option>)}
                    </select>
                  </div>
                </div>

                {/* Tags */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Tags</label>
                  <div className="flex gap-2">
                    <input type="text" value={formData.tagInput} onChange={(e) => setFormData(prev => ({ ...prev, tagInput: e.target.value }))} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())} placeholder="Add tag..." 
                      className="flex-1 px-4 py-2.5 bg-surface rounded-xl border border-border focus:border-primary focus:outline-none text-foreground transition-all" />
                    <button type="button" onClick={handleAddTag} disabled={!formData.tagInput.trim() || formData.tags.length >= 5} className="px-4 py-2.5 bg-surface rounded-xl border border-border hover:bg-surface-secondary disabled:opacity-50 transition-all"><Tag size={18} /></button>
                  </div>
                  {formData.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {formData.tags.map((tag, i) => (
                        <span key={i} className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 text-primary rounded-full text-sm font-medium">
                          #{tag}
                          <button type="button" onClick={() => setFormData(prev => ({ ...prev, tags: prev.tags.filter(t => t !== tag) }))} className="hover:text-rose-500 transition-colors"><X size={14} /></button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Recurring */}
                <div className="flex items-center gap-4 p-4 bg-surface rounded-2xl">
                  <label className="flex items-center gap-3 cursor-pointer flex-1">
                    <input type="checkbox" checked={formData.recurring} onChange={(e) => setFormData(prev => ({ ...prev, recurring: e.target.checked }))} className="w-5 h-5 rounded-lg border-border text-primary focus:ring-primary" />
                    <Repeat size={18} className="text-foreground-muted" />
                    <span className="font-medium text-foreground">Repeat</span>
                  </label>
                  {formData.recurring && (
                    <select value={formData.recurrenceRule} onChange={(e) => setFormData(prev => ({ ...prev, recurrenceRule: e.target.value }))} className="px-4 py-2 bg-card rounded-xl border border-border text-foreground">
                      <option value="">Select...</option>
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  )}
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowModal(false)} className="flex-1 px-6 py-3 bg-surface text-foreground rounded-2xl hover:bg-surface-secondary transition-all font-medium">Cancel</button>
                  <button type="submit" disabled={!formData.title.trim()} className="flex-1 px-6 py-3 bg-primary text-white rounded-2xl hover:bg-primary/90 disabled:opacity-50 transition-all font-medium shadow-lg shadow-primary/25">Create Task</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function KanbanColumn({ title, icon, count, color, tasks, processing, onToggle, onDelete, onDuplicate, onMove, targetDate, canComplete, isToday = false, isCompleted = false }: {
  title: string; icon: string; count: number; color: string; tasks: Task[]; processing: Set<string>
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
      <div className={`flex items-center gap-2 px-4 py-3 rounded-t-2xl ${c.bg} border ${c.border} border-b-0`}>
        <span className="text-lg">{icon}</span>
        <span className={`font-semibold ${c.text}`}>{title}</span>
        <span className={`ml-auto text-xs font-bold px-2 py-0.5 rounded-full ${c.bg} ${c.text}`}>{count}</span>
      </div>
      <div onDragOver={(e) => { e.preventDefault(); if (targetDate) setIsDragOver(true) }} onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setIsDragOver(false); const taskId = e.dataTransfer.getData('taskId'); if (taskId && targetDate) onMove(taskId, targetDate) }}
        className={`flex-1 p-3 bg-card rounded-b-2xl border ${c.border} border-t-0 min-h-[240px] space-y-2 transition-all ${isDragOver ? `${c.bg} shadow-lg ${c.glow}` : ''} ${isToday ? 'ring-2 ring-primary/20' : ''}`}>
        {tasks.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center py-8 text-foreground-muted">
            <div className="w-12 h-12 rounded-2xl bg-surface flex items-center justify-center mb-2 text-2xl">{isDragOver ? '📥' : icon}</div>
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
  const getTagColor = (tag: string) => tagColors[tag.length % tagColors.length]
  const [showMenu, setShowMenu] = useState(false)
  
  const formatTime = (time?: string) => {
    if (!time) return null
    const [h] = time.split(':')
    const hour = parseInt(h)
    return `${hour > 12 ? hour - 12 : hour || 12}${hour >= 12 ? 'pm' : 'am'}`
  }

  return (
    <motion.div layout draggable={draggable && !task.is_completed} onDragStart={(e: any) => { e.dataTransfer?.setData('taskId', task.id) }}
      whileHover={{ scale: draggable ? 1.02 : 1 }} whileTap={{ scale: draggable ? 0.98 : 1 }}
      className={`group relative p-3 rounded-2xl border transition-all ${draggable && !task.is_completed ? 'cursor-grab active:cursor-grabbing' : ''} ${task.is_completed ? 'bg-emerald-500/5 border-emerald-500/20' : `bg-gradient-to-br ${priority.gradient} border-border hover:border-primary/30 hover:shadow-lg`} ${!canComplete.allowed && !task.is_completed ? 'opacity-70' : ''}`}>
      
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <button onClick={onToggle} disabled={processing || (!canComplete.allowed && !task.is_completed)} 
          className={`mt-0.5 flex-shrink-0 transition-all ${processing ? 'animate-pulse' : ''}`}>
          {task.is_completed ? (
            <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center">
              <CheckCircle2 size={16} className="text-white" />
            </div>
          ) : (
            <div className={`w-6 h-6 rounded-full border-2 ${priority.border} ${canComplete.allowed ? 'hover:scale-110 group-hover:border-primary' : ''} transition-all flex items-center justify-center`}>
              {canComplete.allowed && <div className={`w-2.5 h-2.5 rounded-full ${priority.bg} opacity-0 group-hover:opacity-100 transition-opacity`} />}
            </div>
          )}
        </button>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className={`px-2 py-0.5 text-[10px] font-bold rounded-lg ${priority.bg} ${priority.color}`}>{priority.icon} {priority.label}</span>
            {task.is_recurring && <span className="flex items-center gap-1 text-[10px] text-violet-500 bg-violet-500/10 px-2 py-0.5 rounded-lg"><Repeat size={10} />{task.recurrence_rule}</span>}
            {task.due_time && <span className="flex items-center gap-1 text-[10px] text-foreground-muted bg-surface px-2 py-0.5 rounded-lg"><Clock size={10} />{formatTime(task.due_time)}</span>}
            {showDate && task.due_date && <span className="flex items-center gap-1 text-[10px] text-foreground-muted bg-surface px-2 py-0.5 rounded-lg"><Calendar size={10} />{new Date(task.due_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>}
          </div>
          <h3 className={`text-sm font-medium leading-snug ${task.is_completed ? 'text-foreground-muted line-through' : 'text-foreground'}`}>{task.title}</h3>
          
          {/* Tags */}
          {!compact && task.tags && task.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {task.tags.map((tag, i) => {
                const color = getTagColor(tag)
                return <span key={i} className={`px-2 py-0.5 text-[10px] font-medium rounded-lg ${color.bg} ${color.text} border ${color.border}`}>#{tag}</span>
              })}
            </div>
          )}

          {/* Cannot complete message */}
          {!canComplete.allowed && !task.is_completed && (
            <p className="text-[10px] text-rose-500 mt-1.5 flex items-center gap-1"><AlertCircle size={10} /> {canComplete.reason}</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 flex-shrink-0">
          <span className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold ${task.is_completed ? 'bg-emerald-500/15 text-emerald-500' : 'bg-primary/10 text-primary'}`}>
            <Zap size={12} />+{task.is_completed ? task.xp_earned : task.xp_reward}
          </span>
          
          <div className="relative">
            <button onClick={() => setShowMenu(!showMenu)} className="p-1.5 text-foreground-muted opacity-0 group-hover:opacity-100 hover:text-foreground hover:bg-surface rounded-lg transition-all">
              <MoreHorizontal size={14} />
            </button>
            {showMenu && (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="absolute right-0 top-full mt-1 z-10 bg-card border border-border rounded-xl shadow-xl py-1 min-w-[120px]">
                {onDuplicate && <button onClick={() => { onDuplicate(); setShowMenu(false) }} className="w-full px-3 py-2 text-left text-sm hover:bg-surface flex items-center gap-2"><Copy size={14} /> Duplicate</button>}
                <button onClick={() => { onDelete(); setShowMenu(false) }} className="w-full px-3 py-2 text-left text-sm hover:bg-surface text-rose-500 flex items-center gap-2"><Trash2 size={14} /> Delete</button>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
