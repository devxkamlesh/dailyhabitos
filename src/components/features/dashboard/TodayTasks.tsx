'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { CheckCircle, Circle, ListTodo, Zap, ArrowRight, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react'
import { useAuth } from '@/lib/hooks/use-auth'

interface Task {
  id: string
  title: string
  priority: 'low' | 'medium' | 'high'
  is_completed: boolean
  xp_reward: number
  xp_earned: number
  due_date?: string
}

const priorityColors = {
  high: 'text-accent-error',
  medium: 'text-accent-warning',
  low: 'text-accent-success',
}

export function TodayTasks() {
  const { session } = useAuth()
  const [tasks, setTasks] = useState<Task[]>([])
  const [completedTasks, setCompletedTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [processing, setProcessing] = useState<string | null>(null)
  const [showCompleted, setShowCompleted] = useState(false)

  const fetchTasks = useCallback(async (isRefresh = false) => {
    if (!session?.access_token) return
    if (isRefresh) setRefreshing(true)

    try {
      const res = await fetch('/api/tasks?filter=today_all', {
        headers: { Authorization: `Bearer ${session.access_token}` }
      })
      const data = await res.json()
      if (data.success) {
        const allTasks = data.data || []
        
        // Incomplete tasks for today
        const incomplete = allTasks.filter((t: Task) => !t.is_completed).slice(0, 5)
        setTasks(incomplete)
        
        // Completed tasks for today
        const completed = allTasks.filter((t: Task) => t.is_completed)
        setCompletedTasks(completed)
      }
    } catch (error) {
      console.error('Failed to fetch tasks:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [session?.access_token])

  useEffect(() => {
    fetchTasks()
  }, [fetchTasks])

  const handleToggle = async (task: Task) => {
    if (processing || task.is_completed) return
    setProcessing(task.id)

    try {
      const res = await fetch('/api/tasks/complete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({ task_id: task.id })
      })
      const data = await res.json()
      if (data.success) {
        const completedTask = { ...task, is_completed: true, xp_earned: data.data.total_xp }
        setTasks(prev => prev.filter(t => t.id !== task.id))
        setCompletedTasks(prev => [completedTask, ...prev])
        window.dispatchEvent(new CustomEvent('taskUpdated'))
      }
    } catch (error) {
      console.error('Failed to complete task:', error)
    } finally {
      setProcessing(null)
    }
  }

  const totalIncomplete = tasks.length
  const totalCompleted = completedTasks.length

  if (loading) {
    return (
      <div className="p-5 bg-card rounded-2xl border border-border animate-pulse">
        <div className="h-5 w-32 bg-surface rounded mb-4" />
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-10 bg-surface rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="p-5 bg-card rounded-2xl border border-border">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-accent-success/10">
            <ListTodo size={18} className="text-accent-success" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">Today's Tasks</h3>
            <p className="text-xs text-foreground-muted">{totalCompleted} done • {totalIncomplete} left</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchTasks(true)}
            disabled={refreshing}
            className="p-1.5 text-foreground-muted hover:text-foreground hover:bg-surface rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
          </button>
          <Link 
            href="/tasks" 
            className="flex items-center gap-1 text-xs text-primary font-medium hover:underline"
          >
            View all <ArrowRight size={12} />
          </Link>
        </div>
      </div>

      {/* Incomplete Tasks */}
      {tasks.length === 0 && completedTasks.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-sm text-foreground-muted mb-2">No tasks for today</p>
          <Link href="/tasks" className="text-xs text-primary font-medium hover:underline">
            Add a task
          </Link>
        </div>
      ) : (
        <>
          {tasks.length > 0 && (
            <div className="space-y-2">
              {tasks.map(task => (
                <TaskItem 
                  key={task.id} 
                  task={task} 
                  processing={processing === task.id}
                  onToggle={() => handleToggle(task)}
                />
              ))}
            </div>
          )}

          {tasks.length === 0 && completedTasks.length > 0 && (
            <div className="py-4 text-center">
              <p className="text-sm text-accent-success font-medium">🎉 All tasks done!</p>
            </div>
          )}

          {/* Completed Tasks Section */}
          {completedTasks.length > 0 && (
            <div className="mt-3 pt-3 border-t border-border">
              <button
                onClick={() => setShowCompleted(!showCompleted)}
                className="flex items-center justify-between w-full text-xs text-foreground-muted hover:text-foreground transition-colors"
              >
                <span>Completed today ({completedTasks.length})</span>
                {showCompleted ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
              
              {showCompleted && (
                <div className="mt-2 space-y-2">
                  {completedTasks.slice(0, 5).map(task => (
                    <TaskItem key={task.id} task={task} processing={false} onToggle={() => {}} />
                  ))}
                  {completedTasks.length > 5 && (
                    <p className="text-xs text-foreground-muted text-center">
                      +{completedTasks.length - 5} more
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}

function TaskItem({ task, processing, onToggle }: { task: Task; processing: boolean; onToggle: () => void }) {
  return (
    <div className={`flex items-center gap-3 p-2.5 rounded-xl transition-colors ${
      task.is_completed ? 'bg-accent-success/5' : 'bg-surface hover:bg-surface-secondary'
    }`}>
      <button
        onClick={onToggle}
        disabled={processing || task.is_completed}
        className="flex-shrink-0"
      >
        {task.is_completed ? (
          <CheckCircle size={18} className="text-accent-success" />
        ) : (
          <Circle 
            size={18} 
            className={`${priorityColors[task.priority]} ${processing ? 'animate-pulse' : 'hover:scale-110'} transition-transform`} 
          />
        )}
      </button>
      
      <span className={`flex-1 text-sm truncate ${
        task.is_completed ? 'text-foreground-muted line-through' : 'text-foreground'
      }`}>
        {task.title}
      </span>

      <span className={`flex items-center gap-0.5 text-[10px] font-medium ${
        task.is_completed ? 'text-accent-success' : 'text-foreground-muted'
      }`}>
        <Zap size={10} />
        +{task.is_completed ? task.xp_earned : task.xp_reward}
      </span>
    </div>
  )
}
