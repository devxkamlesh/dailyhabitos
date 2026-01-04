'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api/client'
import { Clock, CheckCircle2, Trophy } from 'lucide-react'
import { LoadingSpinner } from '@/components/shared/LoadingSpinner'

interface Activity {
  id: string
  type: string
  title: string
  timestamp: string
  color: string
}

export function RecentActivity() {
  const [activities, setActivities] = useState<Activity[]>([])
  const [loading, setLoading] = useState(true)

  const fetchActivity = useCallback(async () => {
    try {
      const activitiesList: Activity[] = []
      
      // Fetch in parallel
      const [habitsRes, badgesRes] = await Promise.all([
        api.habits.getAll(),
        api.rewards.getBadges(),
      ])

      if (habitsRes.success && habitsRes.data) {
        habitsRes.data
          .filter((h) => h.completed_today)
          .slice(0, 3)
          .forEach((habit) => {
            activitiesList.push({
              id: habit.id,
              type: 'habit',
              title: `Completed: ${habit.name}`,
              timestamp: habit.updated_at,
              color: 'text-accent-success',
            })
          })
      }

      if (badgesRes.success && badgesRes.data) {
        badgesRes.data.slice(0, 2).forEach((badge) => {
          activitiesList.push({
            id: badge.id,
            type: 'achievement',
            title: `Earned: ${badge.badge.name}`,
            timestamp: badge.earned_at,
            color: 'text-yellow-500',
          })
        })
      }

      activitiesList.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      setActivities(activitiesList.slice(0, 5))
    } catch (error) {
      console.error('Error fetching activity:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchActivity()
    const handleHabitUpdate = () => fetchActivity()
    window.addEventListener('habitUpdated', handleHabitUpdate)
    return () => window.removeEventListener('habitUpdated', handleHabitUpdate)
  }, [fetchActivity])

  const getTimeAgo = (timestamp: string) => {
    const diff = Date.now() - new Date(timestamp).getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)
    if (days > 0) return `${days}d ago`
    if (hours > 0) return `${hours}h ago`
    if (minutes > 0) return `${minutes}m ago`
    return 'Just now'
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-xl bg-primary/10">
          <Clock size={20} className="text-primary" />
        </div>
        <h2 className="text-lg font-semibold">Recent Activity</h2>
      </div>
      
      {loading ? (
        <div className="flex items-center justify-center py-8">
          <LoadingSpinner />
        </div>
      ) : activities.length === 0 ? (
        <div className="text-center py-8">
          <Clock size={32} className="mx-auto mb-2 text-foreground-muted opacity-30" />
          <p className="text-sm text-foreground-muted">No recent activity</p>
        </div>
      ) : (
        <div className="space-y-2">
          {activities.slice(0, 3).map((activity, index) => (
            <div key={`${activity.type}-${index}`} className="flex items-center gap-3 p-3 bg-surface rounded-xl">
              <div className={`p-2 rounded-lg bg-card ${activity.color}`}>
                {activity.type === 'habit' ? <CheckCircle2 size={14} /> : <Trophy size={14} />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{activity.title}</p>
                <p className="text-xs text-foreground-muted">{getTimeAgo(activity.timestamp)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
