'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft, User, Mail, Calendar, Crown, Shield, Target, Flame, Coins, Gem, Star,
  Trophy, Clock, Activity, Globe, Smartphone, Ban, UserCheck, Edit2, Gift, CreditCard,
  FileText, AlertTriangle, CheckCircle, XCircle, Zap, TrendingUp, History, Bell,
  ShoppingBag, BookOpen, Timer, BarChart3, Settings, Key, RefreshCw, Brain
} from 'lucide-react'
import BehaviorAnalytics from '@/components/admin/BehaviorAnalytics'

interface UserDetails {
  // Basic Info
  id: string
  email: string
  created_at: string
  last_sign_in: string | null
  // Profile
  profile: {
    display_name: string | null
    username: string | null
    avatar_url: string | null
    bio: string | null
    timezone: string | null
    theme: string | null
  } | null
  // Subscription
  subscription: {
    plan_key: string
    status: string
    started_at: string
    expires_at: string | null
  } | null
  // Rewards
  rewards: {
    xp: number
    total_xp: number
    level: number
    coins: number
    gems: number
    current_streak: number
    longest_streak: number
  } | null
  // Stats
  stats: {
    habits_count: number
    completions_count: number
    achievements_count: number
    focus_sessions: number
    focus_minutes: number
    journal_entries: number
    shop_purchases: number
  }
  // Ban Status
  is_banned: boolean
  ban_type: string | null
  ban_reason: string | null
  banned_at: string | null
  banned_until: string | null
}

interface TimelineEvent {
  id: string
  type: 'signup' | 'login' | 'habit' | 'achievement' | 'purchase' | 'subscription' | 'api' | 'focus' | 'journal' | 'reward' | 'ban' | 'notification'
  title: string
  description: string | null
  metadata: Record<string, unknown> | null
  created_at: string
}

interface ApiLog {
  id: string
  endpoint: string
  method: string
  status_code: number
  response_time: number
  ip_address: string | null
  user_agent: string | null
  error_message: string | null
  created_at: string
}

interface UserHabit {
  id: string
  name: string
  category: string
  frequency: string
  is_active: boolean
  created_at: string
  current_streak: number
  longest_streak: number
  total_completions: number
  completion_rate: number
}

interface RewardTransaction {
  id: string
  currency: 'xp' | 'coins' | 'gems'
  amount: number
  balance_after: number
  source_type: string
  description: string | null
  created_at: string
}

const eventIcons: Record<string, { icon: typeof User; color: string; bg: string }> = {
  signup: { icon: User, color: 'text-green-400', bg: 'bg-green-500/20' },
  login: { icon: Key, color: 'text-blue-400', bg: 'bg-blue-500/20' },
  habit: { icon: Target, color: 'text-purple-400', bg: 'bg-purple-500/20' },
  achievement: { icon: Trophy, color: 'text-amber-400', bg: 'bg-amber-500/20' },
  purchase: { icon: ShoppingBag, color: 'text-pink-400', bg: 'bg-pink-500/20' },
  subscription: { icon: Crown, color: 'text-yellow-400', bg: 'bg-yellow-500/20' },
  api: { icon: Globe, color: 'text-cyan-400', bg: 'bg-cyan-500/20' },
  focus: { icon: Timer, color: 'text-orange-400', bg: 'bg-orange-500/20' },
  journal: { icon: BookOpen, color: 'text-indigo-400', bg: 'bg-indigo-500/20' },
  reward: { icon: Gift, color: 'text-emerald-400', bg: 'bg-emerald-500/20' },
  ban: { icon: Ban, color: 'text-red-400', bg: 'bg-red-500/20' },
  notification: { icon: Bell, color: 'text-sky-400', bg: 'bg-sky-500/20' },
}

const categoryColors: Record<string, { bg: string; text: string }> = {
  health: { bg: 'bg-green-500/20', text: 'text-green-400' },
  fitness: { bg: 'bg-orange-500/20', text: 'text-orange-400' },
  productivity: { bg: 'bg-blue-500/20', text: 'text-blue-400' },
  learning: { bg: 'bg-purple-500/20', text: 'text-purple-400' },
  mindfulness: { bg: 'bg-cyan-500/20', text: 'text-cyan-400' },
  social: { bg: 'bg-pink-500/20', text: 'text-pink-400' },
  finance: { bg: 'bg-amber-500/20', text: 'text-amber-400' },
  creativity: { bg: 'bg-indigo-500/20', text: 'text-indigo-400' },
  uncategorized: { bg: 'bg-gray-500/20', text: 'text-gray-400' },
}

export default function UserDetailPage() {
  const params = useParams()
  const router = useRouter()
  const userId = params.id as string

  const [user, setUser] = useState<UserDetails | null>(null)
  const [timeline, setTimeline] = useState<TimelineEvent[]>([])
  const [apiLogs, setApiLogs] = useState<ApiLog[]>([])
  const [habits, setHabits] = useState<UserHabit[]>([])
  const [transactions, setTransactions] = useState<RewardTransaction[]>([])
  const [loading, setLoading] = useState(true)
  const [habitsLoading, setHabitsLoading] = useState(false)
  const [transactionsLoading, setTransactionsLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<'overview' | 'behavior' | 'timeline' | 'api' | 'habits' | 'transactions'>('overview')
  const [refreshing, setRefreshing] = useState(false)
  const [currencyFilter, setCurrencyFilter] = useState<string>('all')
  const [todayActivity, setTodayActivity] = useState<{
    isActiveToday: boolean
    lastSeen: string | null
    heartbeats: number
    pageviews: number
    sessions: number
    topPages: { page: string; count: number }[]
    events: { pageview: number; interval: number; focus: number; activity: number; unload: number }
  } | null>(null)

  useEffect(() => {
    fetchUserData()
    fetchTodayActivity()
  }, [userId])

  useEffect(() => {
    if (activeTab === 'habits' && habits.length === 0 && !habitsLoading) {
      fetchHabits()
    }
    if (activeTab === 'transactions' && transactions.length === 0 && !transactionsLoading) {
      fetchTransactions()
    }
  }, [activeTab])

  useEffect(() => {
    if (activeTab === 'transactions') {
      fetchTransactions()
    }
  }, [currencyFilter])

  async function fetchUserData() {
    setLoading(true)
    try {
      const [userRes, timelineRes, apiRes] = await Promise.all([
        fetch(`/api/admin/users/${userId}/details`),
        fetch(`/api/admin/users/${userId}/timeline`),
        fetch(`/api/admin/users/${userId}/api-logs`),
      ])
      
      if (userRes.ok) {
        const userData = await userRes.json()
        if (userData.success) setUser(userData.data)
      }
      if (timelineRes.ok) {
        const timelineData = await timelineRes.json()
        if (timelineData.success) setTimeline(timelineData.data || [])
      }
      if (apiRes.ok) {
        const apiData = await apiRes.json()
        if (apiData.success) setApiLogs(apiData.data || [])
      }
    } catch (error) {
      console.error('Failed to fetch user data:', error)
    } finally {
      setLoading(false)
    }
  }

  async function fetchHabits() {
    setHabitsLoading(true)
    try {
      const res = await fetch(`/api/admin/users/${userId}/habits`)
      if (res.ok) {
        const data = await res.json()
        if (data.success) setHabits(data.data || [])
      }
    } catch (error) {
      console.error('Failed to fetch habits:', error)
    } finally {
      setHabitsLoading(false)
    }
  }

  async function fetchTransactions() {
    setTransactionsLoading(true)
    try {
      const url = currencyFilter === 'all' 
        ? `/api/admin/users/${userId}/transactions`
        : `/api/admin/users/${userId}/transactions?currency=${currencyFilter}`
      const res = await fetch(url)
      if (res.ok) {
        const data = await res.json()
        if (data.success) setTransactions(data.data || [])
      }
    } catch (error) {
      console.error('Failed to fetch transactions:', error)
    } finally {
      setTransactionsLoading(false)
    }
  }

  async function fetchTodayActivity() {
    try {
      const res = await fetch(`/api/admin/users/${userId}/activity`)
      if (res.ok) {
        const data = await res.json()
        if (data.success) setTodayActivity(data.data)
      }
    } catch (error) {
      console.error('Failed to fetch today activity:', error)
    }
  }

  async function refresh() {
    setRefreshing(true)
    await Promise.all([fetchUserData(), fetchTodayActivity()])
    setRefreshing(false)
  }

  const formatDate = (date: string) => new Date(date).toLocaleDateString('en-IN', { 
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' 
  })

  const getTitle = (level: number): string => {
    if (level >= 96) return 'Legend'
    if (level >= 81) return 'Grandmaster'
    if (level >= 61) return 'Master'
    if (level >= 41) return 'Expert'
    if (level >= 26) return 'Practitioner'
    if (level >= 11) return 'Apprentice'
    return 'Beginner'
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-card-hover rounded animate-pulse" />
        <div className="grid gap-4 md:grid-cols-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-32 bg-card-hover rounded-xl animate-pulse" />)}
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="text-center py-12">
        <User className="h-16 w-16 text-foreground-muted mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-foreground mb-2">User Not Found</h2>
        <Link href="/admin/users" className="text-primary hover:underline">Back to Users</Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/users" className="p-2 rounded-lg hover:bg-card-hover text-foreground-muted hover:text-foreground">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="flex items-center gap-4">
            <img
              src={user.profile?.avatar_url || `https://api.dicebear.com/7.x/adventurer/svg?seed=${user.profile?.username || user.id}`}
              alt="Avatar"
              className="h-16 w-16 rounded-full bg-card-hover border-2 border-border"
            />
            <div>
              <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
                {user.profile?.display_name || 'No Name'}
                {user.subscription?.plan_key === 'premium' && <Crown className="h-5 w-5 text-amber-400" />}
                {user.subscription?.plan_key === 'pro' && <Zap className="h-5 w-5 text-blue-400" />}
              </h1>
              <p className="text-foreground-muted">{user.email}</p>
              {user.profile?.username && <p className="text-sm text-foreground-muted">@{user.profile.username}</p>}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={refresh} disabled={refreshing} className="p-2 rounded-lg border border-border hover:bg-card-hover">
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
          {user.is_banned ? (
            <span className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400 text-sm font-medium flex items-center gap-1">
              <Ban className="h-4 w-4" /> Banned
            </span>
          ) : (
            <span className="px-3 py-1.5 rounded-lg bg-green-500/20 text-green-400 text-sm font-medium flex items-center gap-1">
              <UserCheck className="h-4 w-4" /> Active
            </span>
          )}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-500/20"><Star className="h-5 w-5 text-purple-400" /></div>
            <div>
              <p className="text-2xl font-bold text-foreground">Lv. {user.rewards?.level || 1}</p>
              <p className="text-xs text-foreground-muted">{getTitle(user.rewards?.level || 1)} • {(user.rewards?.total_xp || 0).toLocaleString()} XP</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/20"><Coins className="h-5 w-5 text-amber-400" /></div>
            <div>
              <p className="text-2xl font-bold text-amber-400">{(user.rewards?.coins || 0).toLocaleString()}</p>
              <p className="text-xs text-foreground-muted">Coins</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-cyan-500/20"><Gem className="h-5 w-5 text-cyan-400" /></div>
            <div>
              <p className="text-2xl font-bold text-cyan-400">{(user.rewards?.gems || 0).toLocaleString()}</p>
              <p className="text-xs text-foreground-muted">Gems</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-orange-500/20"><Flame className="h-5 w-5 text-orange-400" /></div>
            <div>
              <p className="text-2xl font-bold text-orange-400">{user.rewards?.current_streak || 0}</p>
              <p className="text-xs text-foreground-muted">Day Streak • Best: {user.rewards?.longest_streak || 0}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border">
        {(['overview', 'behavior', 'timeline', 'api', 'habits', 'transactions'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab ? 'border-primary text-primary' : 'border-transparent text-foreground-muted hover:text-foreground'
            }`}
          >
            {tab === 'behavior' ? 'Behavior Analytics' : tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Today's Activity Card */}
      {todayActivity && (
        <div className={`rounded-xl border p-6 ${todayActivity.isActiveToday ? 'border-green-500/30 bg-green-500/5' : 'border-border bg-card'}`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Today&apos;s Activity
            </h3>
            <span className={`px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1.5 ${
              todayActivity.isActiveToday ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'
            }`}>
              {todayActivity.isActiveToday ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
              {todayActivity.isActiveToday ? 'Active Today' : 'Not Active Today'}
            </span>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="p-3 rounded-lg bg-card-hover">
              <p className="text-xs text-foreground-muted mb-1">Last Seen</p>
              <p className="font-medium text-foreground">
                {todayActivity.lastSeen ? new Date(todayActivity.lastSeen).toLocaleTimeString() : 'Never'}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-card-hover">
              <p className="text-xs text-foreground-muted mb-1">Heartbeats</p>
              <p className="font-medium text-foreground">{todayActivity.heartbeats}</p>
            </div>
            <div className="p-3 rounded-lg bg-card-hover">
              <p className="text-xs text-foreground-muted mb-1">Page Views</p>
              <p className="font-medium text-foreground">{todayActivity.pageviews}</p>
            </div>
            <div className="p-3 rounded-lg bg-card-hover">
              <p className="text-xs text-foreground-muted mb-1">Sessions</p>
              <p className="font-medium text-foreground">{todayActivity.sessions}</p>
            </div>
          </div>
          {todayActivity.topPages.length > 0 && (
            <div className="mt-4 pt-4 border-t border-border">
              <p className="text-xs text-foreground-muted mb-2">Top Pages Today</p>
              <div className="flex flex-wrap gap-2">
                {todayActivity.topPages.slice(0, 5).map((p, i) => (
                  <span key={i} className="px-2 py-1 rounded bg-card-hover text-xs font-mono text-foreground">
                    {p.page} <span className="text-foreground-muted">({p.count})</span>
                  </span>
                ))}
              </div>
            </div>
          )}
          {todayActivity.heartbeats > 0 && (
            <div className="mt-4 pt-4 border-t border-border">
              <p className="text-xs text-foreground-muted mb-2">Event Breakdown</p>
              <div className="flex flex-wrap gap-3">
                {Object.entries(todayActivity.events).map(([event, count]) => (
                  <div key={event} className="flex items-center gap-1.5 text-xs">
                    <span className={`h-2 w-2 rounded-full ${
                      event === 'pageview' ? 'bg-blue-500' :
                      event === 'interval' ? 'bg-green-500' :
                      event === 'focus' ? 'bg-purple-500' :
                      event === 'activity' ? 'bg-amber-500' : 'bg-red-500'
                    }`} />
                    <span className="text-foreground capitalize">{event}:</span>
                    <span className="text-foreground-muted">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* User Info */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2"><User className="h-5 w-5" /> Account Info</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-foreground-muted">User ID</span><span className="text-foreground font-mono text-xs">{user.id.slice(0, 8)}...</span></div>
              <div className="flex justify-between"><span className="text-foreground-muted">Email</span><span className="text-foreground">{user.email}</span></div>
              <div className="flex justify-between"><span className="text-foreground-muted">Username</span><span className="text-foreground">@{user.profile?.username || 'N/A'}</span></div>
              <div className="flex justify-between"><span className="text-foreground-muted">Timezone</span><span className="text-foreground">{user.profile?.timezone || 'Not set'}</span></div>
              <div className="flex justify-between"><span className="text-foreground-muted">Theme</span><span className="text-foreground capitalize">{user.profile?.theme || 'System'}</span></div>
              <div className="flex justify-between"><span className="text-foreground-muted">Joined</span><span className="text-foreground">{formatDate(user.created_at)}</span></div>
              <div className="flex justify-between"><span className="text-foreground-muted">Last Login</span><span className="text-foreground">{user.last_sign_in ? formatDate(user.last_sign_in) : 'Never'}</span></div>
            </div>
          </div>

          {/* Subscription */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2"><CreditCard className="h-5 w-5" /> Subscription</h3>
            {user.subscription ? (
              <div className="space-y-3 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-foreground-muted">Plan</span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    user.subscription.plan_key === 'premium' ? 'bg-amber-500/20 text-amber-400' :
                    user.subscription.plan_key === 'pro' ? 'bg-blue-500/20 text-blue-400' : 'bg-gray-500/20 text-gray-400'
                  }`}>{user.subscription.plan_key}</span>
                </div>
                <div className="flex justify-between"><span className="text-foreground-muted">Status</span><span className={user.subscription.status === 'active' ? 'text-green-400' : 'text-red-400'}>{user.subscription.status}</span></div>
                <div className="flex justify-between"><span className="text-foreground-muted">Started</span><span className="text-foreground">{formatDate(user.subscription.started_at)}</span></div>
                <div className="flex justify-between"><span className="text-foreground-muted">Expires</span><span className="text-foreground">{user.subscription.expires_at ? formatDate(user.subscription.expires_at) : 'Never'}</span></div>
              </div>
            ) : (
              <p className="text-foreground-muted text-sm">Free plan (no subscription)</p>
            )}
          </div>

          {/* Activity Stats */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2"><BarChart3 className="h-5 w-5" /> Activity Stats</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-foreground-muted">Habits</span><span className="text-foreground font-medium">{user.stats.habits_count}</span></div>
              <div className="flex justify-between"><span className="text-foreground-muted">Completions</span><span className="text-foreground font-medium">{user.stats.completions_count.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-foreground-muted">Achievements</span><span className="text-foreground font-medium">{user.stats.achievements_count}</span></div>
              <div className="flex justify-between"><span className="text-foreground-muted">Focus Sessions</span><span className="text-foreground font-medium">{user.stats.focus_sessions}</span></div>
              <div className="flex justify-between"><span className="text-foreground-muted">Focus Time</span><span className="text-foreground font-medium">{Math.round(user.stats.focus_minutes / 60)}h {user.stats.focus_minutes % 60}m</span></div>
              <div className="flex justify-between"><span className="text-foreground-muted">Journal Entries</span><span className="text-foreground font-medium">{user.stats.journal_entries}</span></div>
              <div className="flex justify-between"><span className="text-foreground-muted">Shop Purchases</span><span className="text-foreground font-medium">{user.stats.shop_purchases}</span></div>
            </div>
          </div>

          {/* Ban Info */}
          {user.is_banned && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-6 lg:col-span-3">
              <h3 className="text-lg font-semibold text-red-400 mb-4 flex items-center gap-2"><AlertTriangle className="h-5 w-5" /> Ban Information</h3>
              <div className="grid gap-4 md:grid-cols-4 text-sm">
                <div><span className="text-foreground-muted block">Type</span><span className="text-foreground font-medium capitalize">{user.ban_type || 'Permanent'}</span></div>
                <div><span className="text-foreground-muted block">Banned At</span><span className="text-foreground">{user.banned_at ? formatDate(user.banned_at) : 'N/A'}</span></div>
                <div><span className="text-foreground-muted block">Until</span><span className="text-foreground">{user.banned_until ? formatDate(user.banned_until) : 'Permanent'}</span></div>
                <div><span className="text-foreground-muted block">Reason</span><span className="text-foreground">{user.ban_reason || 'No reason provided'}</span></div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Behavior Analytics Tab */}
      {activeTab === 'behavior' && (
        <BehaviorAnalytics userId={userId} />
      )}

      {/* Timeline Tab */}
      {activeTab === 'timeline' && (
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="text-lg font-semibold text-foreground mb-6">Activity Timeline</h3>
          {timeline.length === 0 ? (
            <p className="text-foreground-muted text-center py-8">No activity recorded</p>
          ) : (
            <div className="relative">
              <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-border" />
              <div className="space-y-6">
                {timeline.map((event, index) => {
                  const config = eventIcons[event.type] || eventIcons.api
                  const Icon = config.icon
                  return (
                    <div key={event.id} className="relative flex gap-4 pl-2">
                      <div className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full ${config.bg} border-2 border-background`}>
                        <Icon className={`h-5 w-5 ${config.color}`} />
                      </div>
                      <div className="flex-1 pt-1">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-medium text-foreground">{event.title}</p>
                            {event.description && <p className="text-sm text-foreground-muted mt-0.5">{event.description}</p>}
                            {event.metadata && (
                              <div className="mt-2 p-2 rounded bg-surface text-xs font-mono text-foreground-muted overflow-x-auto">
                                {JSON.stringify(event.metadata, null, 2)}
                              </div>
                            )}
                          </div>
                          <span className="text-xs text-foreground-muted whitespace-nowrap ml-4">{formatDate(event.created_at)}</span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* API Logs Tab */}
      {activeTab === 'api' && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-6 py-4 border-b border-border">
            <h3 className="text-lg font-semibold text-foreground">API Request Logs</h3>
            <p className="text-sm text-foreground-muted">Last 100 API requests from this user</p>
          </div>
          {apiLogs.length === 0 ? (
            <div className="p-8 text-center">
              <Globe className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
              <p className="text-foreground-muted">No API logs found for this user</p>
              <p className="text-xs text-foreground-muted mt-1">API requests will appear here once the user makes requests</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-card-hover border-b border-border">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Endpoint</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Method</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Time</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">IP</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Error</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {apiLogs.map(log => (
                    <tr key={log.id} className={`hover:bg-card-hover ${log.status_code >= 400 ? 'bg-red-500/5' : ''}`}>
                      <td className="px-4 py-3 font-mono text-sm text-foreground max-w-[200px] truncate">{log.endpoint}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                          log.method === 'GET' ? 'bg-green-500/20 text-green-400' :
                          log.method === 'POST' ? 'bg-blue-500/20 text-blue-400' :
                          log.method === 'PUT' ? 'bg-amber-500/20 text-amber-400' :
                          log.method === 'PATCH' ? 'bg-purple-500/20 text-purple-400' :
                          log.method === 'DELETE' ? 'bg-red-500/20 text-red-400' :
                          'bg-gray-500/20 text-gray-400'
                        }`}>{log.method}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                          log.status_code < 300 ? 'bg-green-500/20 text-green-400' :
                          log.status_code < 400 ? 'bg-blue-500/20 text-blue-400' :
                          log.status_code < 500 ? 'bg-amber-500/20 text-amber-400' :
                          'bg-red-500/20 text-red-400'
                        }`}>{log.status_code}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-sm font-mono ${
                          log.response_time < 100 ? 'text-green-400' :
                          log.response_time < 500 ? 'text-amber-400' :
                          log.response_time < 1000 ? 'text-orange-400' :
                          'text-red-400'
                        }`}>{log.response_time}ms</span>
                      </td>
                      <td className="px-4 py-3 text-sm text-foreground-muted font-mono">{log.ip_address || '-'}</td>
                      <td className="px-4 py-3 text-sm text-red-400 max-w-[150px] truncate">{log.error_message || '-'}</td>
                      <td className="px-4 py-3 text-sm text-foreground-muted whitespace-nowrap">{formatDate(log.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Habits Tab */}
      {activeTab === 'habits' && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-6 py-4 border-b border-border">
            <h3 className="text-lg font-semibold text-foreground">User Habits</h3>
            <p className="text-sm text-foreground-muted">All habits created by this user</p>
          </div>
          {habitsLoading ? (
            <div className="p-8 text-center">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent" />
              <p className="mt-2 text-foreground-muted">Loading habits...</p>
            </div>
          ) : habits.length === 0 ? (
            <p className="text-foreground-muted text-center py-8">No habits found</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-card-hover border-b border-border">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Habit</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Category</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Frequency</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Streak</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Completions</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Rate</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Created</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {habits.map(habit => {
                    const catColor = categoryColors[habit.category.toLowerCase()] || categoryColors.uncategorized
                    return (
                      <tr key={habit.id} className="hover:bg-card-hover">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Target className="h-4 w-4 text-foreground-muted" />
                            <span className="font-medium text-foreground">{habit.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${catColor.bg} ${catColor.text}`}>
                            {habit.category}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-foreground capitalize">{habit.frequency}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <Flame className="h-4 w-4 text-orange-400" />
                            <span className="text-foreground font-medium">{habit.current_streak}</span>
                            <span className="text-foreground-muted text-xs">(best: {habit.longest_streak})</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-foreground font-medium">{habit.total_completions}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-2 bg-surface rounded-full overflow-hidden">
                              <div 
                                className={`h-full rounded-full ${
                                  habit.completion_rate >= 80 ? 'bg-green-500' :
                                  habit.completion_rate >= 50 ? 'bg-amber-500' : 'bg-red-500'
                                }`}
                                style={{ width: `${habit.completion_rate}%` }}
                              />
                            </div>
                            <span className="text-xs text-foreground-muted">{habit.completion_rate}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-foreground-muted">{formatDate(habit.created_at)}</td>
                        <td className="px-4 py-3">
                          {habit.is_active ? (
                            <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-400 flex items-center gap-1 w-fit">
                              <CheckCircle className="h-3 w-3" /> Active
                            </span>
                          ) : (
                            <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-500/20 text-gray-400 flex items-center gap-1 w-fit">
                              <XCircle className="h-3 w-3" /> Archived
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Transactions Tab */}
      {activeTab === 'transactions' && (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-6 py-4 border-b border-border flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-foreground">Reward Transactions</h3>
              <p className="text-sm text-foreground-muted">Last 100 reward transactions</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-foreground-muted">Filter:</span>
              <select
                value={currencyFilter}
                onChange={(e) => setCurrencyFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-border bg-surface text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="all">All Currencies</option>
                <option value="xp">XP Only</option>
                <option value="coins">Coins Only</option>
                <option value="gems">Gems Only</option>
              </select>
            </div>
          </div>
          {transactionsLoading ? (
            <div className="p-8 text-center">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent" />
              <p className="mt-2 text-foreground-muted">Loading transactions...</p>
            </div>
          ) : transactions.length === 0 ? (
            <p className="text-foreground-muted text-center py-8">No transactions found</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-card-hover border-b border-border">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Date</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Type</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Amount</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Source</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Description</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-foreground-muted uppercase">Balance After</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {transactions.map(tx => {
                    const isPositive = tx.amount > 0
                    const currencyIcon = tx.currency === 'xp' ? Star : tx.currency === 'coins' ? Coins : Gem
                    const CurrencyIcon = currencyIcon
                    const currencyColor = tx.currency === 'xp' ? 'text-purple-400' : tx.currency === 'coins' ? 'text-amber-400' : 'text-cyan-400'
                    
                    return (
                      <tr key={tx.id} className="hover:bg-card-hover">
                        <td className="px-4 py-3 text-sm text-foreground-muted">{formatDate(tx.created_at)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <CurrencyIcon className={`h-4 w-4 ${currencyColor}`} />
                            <span className={`text-sm font-medium ${currencyColor} uppercase`}>{tx.currency}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`font-medium ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
                            {isPositive ? '+' : ''}{tx.amount.toLocaleString()}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-1 rounded-full text-xs font-medium bg-surface text-foreground">
                            {tx.source_type?.replace(/_/g, ' ') || 'Unknown'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-foreground-muted max-w-xs truncate">
                          {tx.description || '-'}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <CurrencyIcon className={`h-3.5 w-3.5 ${currencyColor}`} />
                            <span className="text-sm text-foreground font-medium">{tx.balance_after?.toLocaleString() || '-'}</span>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
