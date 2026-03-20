'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Users, Activity, TrendingUp, DollarSign, CheckCircle, Clock, Shield,
  AlertTriangle, CreditCard, Target, Award, ShoppingBag,
  MessageSquare, Mail, Flag, Server, Database, FileText, Zap, ArrowUpRight,
  ArrowDownRight, RefreshCw, ChevronRight, BarChart3, Lock,
  Megaphone, Gift, Layers, Book, Eye
} from 'lucide-react'

interface DashboardMetrics {
  users: {
    total: number
    activeToday: number
    newThisWeek: number
    proUsers: number
    premiumUsers: number
    bannedUsers: number
    trend: number
  }
  habits: {
    total: number
    completionsToday: number
    completionsThisWeek: number
    avgCompletionRate: number
    trend: number
  }
  revenue: {
    total: number
    thisMonth: number
    lastMonth: number
    pendingOrders: number
    trend: number
  }
  engagement: {
    dailyActiveUsers: number
    weeklyActiveUsers: number
    avgSessionDuration: number
    focusSessionsToday: number
  }
  system: {
    apiHealth: 'healthy' | 'degraded' | 'down'
    dbHealth: 'healthy' | 'degraded' | 'down'
    errorRate: number
    avgResponseTime: number
  }
  moderation: {
    pendingReports: number
    pendingContacts: number
    pendingFeedback: number
  }
}

interface RecentActivity {
  id: string
  type: 'user_signup' | 'subscription' | 'order' | 'report' | 'feedback'
  message: string
  time: string
  icon: typeof Users
  color: string
}

const defaultMetrics: DashboardMetrics = {
  users: { total: 0, activeToday: 0, newThisWeek: 0, proUsers: 0, premiumUsers: 0, bannedUsers: 0, trend: 0 },
  habits: { total: 0, completionsToday: 0, completionsThisWeek: 0, avgCompletionRate: 0, trend: 0 },
  revenue: { total: 0, thisMonth: 0, lastMonth: 0, pendingOrders: 0, trend: 0 },
  engagement: { dailyActiveUsers: 0, weeklyActiveUsers: 0, avgSessionDuration: 0, focusSessionsToday: 0 },
  system: { apiHealth: 'healthy', dbHealth: 'healthy', errorRate: 0, avgResponseTime: 0 },
  moderation: { pendingReports: 0, pendingContacts: 0, pendingFeedback: 0 },
}

export default function AdminDashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics>(defaultMetrics)
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const fetchDashboardData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)

    try {
      const [metricsRes, activityRes] = await Promise.all([
        fetch('/api/admin/dashboard/metrics'),
        fetch('/api/admin/dashboard/activity'),
      ])

      if (metricsRes.ok) {
        const data = await metricsRes.json()
        if (data.success) setMetrics(data.data)
      }

      if (activityRes.ok) {
        const data = await activityRes.json()
        if (data.success) setRecentActivity(data.data)
      }

      setLastUpdated(new Date())
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchDashboardData()
    const interval = setInterval(() => fetchDashboardData(true), 300000) // Refresh every 5 minutes (reduced from 1 min)
    return () => clearInterval(interval)
  }, [])

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
    return num.toString()
  }

  const formatCurrency = (num: number) => `₹${formatNumber(num)}`

  const TrendIndicator = ({ value, suffix = '%' }: { value: number; suffix?: string }) => {
    if (value === 0) return <span className="text-foreground-muted text-xs">No change</span>
    const isPositive = value > 0
    const Icon = isPositive ? ArrowUpRight : ArrowDownRight
    return (
      <span className={`flex items-center gap-0.5 text-xs font-medium ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
        <Icon className="h-3 w-3" />
        {Math.abs(value).toFixed(1)}{suffix}
      </span>
    )
  }

  const StatusBadge = ({ status }: { status: 'healthy' | 'degraded' | 'down' }) => {
    const config = {
      healthy: { color: 'bg-green-500', text: 'Healthy' },
      degraded: { color: 'bg-yellow-500', text: 'Degraded' },
      down: { color: 'bg-red-500', text: 'Down' },
    }
    return (
      <span className="flex items-center gap-1.5">
        <span className={`h-2 w-2 rounded-full ${config[status].color} animate-pulse`} />
        <span className={status === 'healthy' ? 'text-green-400' : status === 'degraded' ? 'text-yellow-400' : 'text-red-400'}>
          {config[status].text}
        </span>
      </span>
    )
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-64 bg-card rounded-lg" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-32 bg-card rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Shield className="h-7 w-7 text-primary" />
            Admin Dashboard
          </h1>
          <p className="text-foreground-muted mt-1">
            Welcome back! Here's what's happening with your app.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <span className="text-xs text-foreground-muted">
              Updated {lastUpdated.toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={() => fetchDashboardData(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-card border border-border hover:bg-card-hover transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="text-sm">Refresh</span>
          </button>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Total Users */}
        <div className="rounded-xl border border-border bg-gradient-to-br from-blue-500/10 to-transparent p-5">
          <div className="flex items-center justify-between">
            <div className="p-2 rounded-lg bg-blue-500/20">
              <Users className="h-5 w-5 text-blue-400" />
            </div>
            <TrendIndicator value={metrics.users.trend} />
          </div>
          <p className="mt-4 text-3xl font-bold text-foreground">{formatNumber(metrics.users.total)}</p>
          <p className="text-sm text-foreground-muted">Total Users</p>
          <div className="mt-2 flex items-center gap-2 text-xs text-foreground-muted">
            <span className="text-green-400">+{metrics.users.newThisWeek}</span> this week
          </div>
        </div>

        {/* Active Today */}
        <div className="rounded-xl border border-border bg-gradient-to-br from-green-500/10 to-transparent p-5">
          <div className="flex items-center justify-between">
            <div className="p-2 rounded-lg bg-green-500/20">
              <Activity className="h-5 w-5 text-green-400" />
            </div>
            <span className="text-xs text-green-400 font-medium">Live</span>
          </div>
          <p className="mt-4 text-3xl font-bold text-foreground">{formatNumber(metrics.users.activeToday)}</p>
          <p className="text-sm text-foreground-muted">Active Today</p>
          <div className="mt-2 text-xs text-foreground-muted">
            {metrics.engagement.weeklyActiveUsers} weekly active
          </div>
        </div>

        {/* Completions Today */}
        <div className="rounded-xl border border-border bg-gradient-to-br from-purple-500/10 to-transparent p-5">
          <div className="flex items-center justify-between">
            <div className="p-2 rounded-lg bg-purple-500/20">
              <CheckCircle className="h-5 w-5 text-purple-400" />
            </div>
            <TrendIndicator value={metrics.habits.trend} />
          </div>
          <p className="mt-4 text-3xl font-bold text-foreground">{formatNumber(metrics.habits.completionsToday)}</p>
          <p className="text-sm text-foreground-muted">Completions Today</p>
          <div className="mt-2 text-xs text-foreground-muted">
            {metrics.habits.avgCompletionRate}% avg rate
          </div>
        </div>

        {/* Revenue */}
        <div className="rounded-xl border border-border bg-gradient-to-br from-emerald-500/10 to-transparent p-5">
          <div className="flex items-center justify-between">
            <div className="p-2 rounded-lg bg-emerald-500/20">
              <DollarSign className="h-5 w-5 text-emerald-400" />
            </div>
            <TrendIndicator value={metrics.revenue.trend} />
          </div>
          <p className="mt-4 text-3xl font-bold text-foreground">{formatCurrency(metrics.revenue.thisMonth)}</p>
          <p className="text-sm text-foreground-muted">Revenue This Month</p>
          <div className="mt-2 text-xs text-foreground-muted">
            {formatCurrency(metrics.revenue.total)} total
          </div>
        </div>
      </div>

      {/* Secondary Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Link href="/admin/subscriptions" className="rounded-xl border border-border bg-card p-4 hover:bg-card-hover transition-colors group">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/20">
                <CreditCard className="h-4 w-4 text-amber-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-foreground">{metrics.users.proUsers + metrics.users.premiumUsers}</p>
                <p className="text-xs text-foreground-muted">Paid Users</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-foreground-muted group-hover:text-foreground transition-colors" />
          </div>
        </Link>

        <Link href="/admin/orders" className="rounded-xl border border-border bg-card p-4 hover:bg-card-hover transition-colors group">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-orange-500/20">
                <Clock className="h-4 w-4 text-orange-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-foreground">{metrics.revenue.pendingOrders}</p>
                <p className="text-xs text-foreground-muted">Pending Orders</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-foreground-muted group-hover:text-foreground transition-colors" />
          </div>
        </Link>

        <Link href="/admin/banned" className="rounded-xl border border-border bg-card p-4 hover:bg-card-hover transition-colors group">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-red-500/20">
                <Lock className="h-4 w-4 text-red-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-foreground">{metrics.users.bannedUsers}</p>
                <p className="text-xs text-foreground-muted">Banned Users</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-foreground-muted group-hover:text-foreground transition-colors" />
          </div>
        </Link>

        <Link href="/admin/analytics" className="rounded-xl border border-border bg-card p-4 hover:bg-card-hover transition-colors group">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-cyan-500/20">
                <Target className="h-4 w-4 text-cyan-400" />
              </div>
              <div>
                <p className="text-xl font-bold text-foreground">{metrics.engagement.focusSessionsToday}</p>
                <p className="text-xs text-foreground-muted">Focus Sessions Today</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-foreground-muted group-hover:text-foreground transition-colors" />
          </div>
        </Link>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Quick Actions */}
        <div className="lg:col-span-2 space-y-6">
          {/* Quick Actions Grid */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Zap className="h-5 w-5 text-yellow-400" />
              Quick Actions
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { href: '/admin/users', label: 'Users', icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/10' },
                { href: '/admin/orders', label: 'Orders', icon: CreditCard, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
                { href: '/admin/announcements', label: 'Announce', icon: Megaphone, color: 'text-purple-400', bg: 'bg-purple-500/10' },
                { href: '/admin/feature-flags', label: 'Flags', icon: Flag, color: 'text-orange-400', bg: 'bg-orange-500/10' },
                { href: '/admin/shop', label: 'Shop', icon: ShoppingBag, color: 'text-pink-400', bg: 'bg-pink-500/10' },
                { href: '/admin/badges', label: 'Badges', icon: Award, color: 'text-amber-400', bg: 'bg-amber-500/10' },
                { href: '/admin/coupons', label: 'Coupons', icon: Gift, color: 'text-green-400', bg: 'bg-green-500/10' },
                { href: '/admin/newsletter', label: 'Newsletter', icon: Mail, color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
              ].map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl ${action.bg} hover:scale-105 transition-transform`}
                >
                  <action.icon className={`h-6 w-6 ${action.color}`} />
                  <span className="text-sm font-medium text-foreground">{action.label}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* Moderation Alerts */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-400" />
              Needs Attention
            </h2>
            <div className="space-y-3">
              {metrics.moderation.pendingContacts > 0 && (
                <Link href="/admin/contacts" className="flex items-center justify-between p-3 rounded-lg bg-orange-500/10 hover:bg-orange-500/20 transition-colors">
                  <div className="flex items-center gap-3">
                    <MessageSquare className="h-5 w-5 text-orange-400" />
                    <span className="text-foreground">{metrics.moderation.pendingContacts} pending contact messages</span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-foreground-muted" />
                </Link>
              )}
              {metrics.moderation.pendingReports > 0 && (
                <Link href="/admin/reports-content" className="flex items-center justify-between p-3 rounded-lg bg-red-500/10 hover:bg-red-500/20 transition-colors">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="h-5 w-5 text-red-400" />
                    <span className="text-foreground">{metrics.moderation.pendingReports} content reports to review</span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-foreground-muted" />
                </Link>
              )}
              {metrics.moderation.pendingFeedback > 0 && (
                <Link href="/admin/feedback" className="flex items-center justify-between p-3 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 transition-colors">
                  <div className="flex items-center gap-3">
                    <MessageSquare className="h-5 w-5 text-blue-400" />
                    <span className="text-foreground">{metrics.moderation.pendingFeedback} user feedback to review</span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-foreground-muted" />
                </Link>
              )}
              {metrics.moderation.pendingContacts === 0 && metrics.moderation.pendingReports === 0 && metrics.moderation.pendingFeedback === 0 && (
                <div className="flex items-center gap-3 p-3 rounded-lg bg-green-500/10">
                  <CheckCircle className="h-5 w-5 text-green-400" />
                  <span className="text-foreground">All caught up! No pending items.</span>
                </div>
              )}
            </div>
          </div>

          {/* Admin Sections Overview */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Layers className="h-5 w-5 text-purple-400" />
              Admin Sections
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {[
                { href: '/admin/analytics', label: 'Analytics', icon: BarChart3, desc: 'View insights' },
                { href: '/admin/user-analytics', label: 'User Analytics', icon: TrendingUp, desc: 'Behavior data' },
                { href: '/admin/api-logs', label: 'API Logs', icon: FileText, desc: 'Request logs' },
                { href: '/admin/audit-logs', label: 'Audit Logs', icon: Eye, desc: 'Activity trail' },
                { href: '/admin/cron-jobs', label: 'Cron Jobs', icon: Clock, desc: 'Scheduled tasks' },
                { href: '/admin/health', label: 'System Health', icon: Server, desc: 'Status check' },
                { href: '/admin/database', label: 'Database', icon: Database, desc: 'DB explorer' },
                { href: '/admin/settings', label: 'Settings', icon: Layers, desc: 'System config' },
                { href: '/admin/docs', label: 'Documentation', icon: Book, desc: 'Admin docs' },
              ].map((section) => (
                <Link
                  key={section.href}
                  href={section.href}
                  className="flex items-center gap-3 p-3 rounded-lg bg-surface hover:bg-card-hover transition-colors group"
                >
                  <section.icon className="h-5 w-5 text-foreground-muted group-hover:text-primary transition-colors" />
                  <div>
                    <p className="text-sm font-medium text-foreground">{section.label}</p>
                    <p className="text-xs text-foreground-muted">{section.desc}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* System Status */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Server className="h-5 w-5 text-cyan-400" />
              System Status
            </h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-foreground-muted">API</span>
                <StatusBadge status={metrics.system.apiHealth} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-foreground-muted">Database</span>
                <StatusBadge status={metrics.system.dbHealth} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-foreground-muted">Error Rate</span>
                <span className={metrics.system.errorRate > 5 ? 'text-red-400' : 'text-green-400'}>
                  {metrics.system.errorRate.toFixed(2)}%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-foreground-muted">Avg Response</span>
                <span className="text-foreground">{metrics.system.avgResponseTime}ms</span>
              </div>
              <Link
                href="/admin/health"
                className="flex items-center justify-center gap-2 w-full mt-2 p-2 rounded-lg bg-surface hover:bg-card-hover transition-colors text-sm text-foreground-muted hover:text-foreground"
              >
                View Details
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Subscription Breakdown */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-emerald-400" />
              Subscriptions
            </h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-gray-400" />
                  <span className="text-foreground-muted">Free</span>
                </div>
                <span className="text-foreground font-medium">
                  {metrics.users.total - metrics.users.proUsers - metrics.users.premiumUsers}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-blue-400" />
                  <span className="text-foreground-muted">Pro</span>
                </div>
                <span className="text-foreground font-medium">{metrics.users.proUsers}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-purple-400" />
                  <span className="text-foreground-muted">Premium</span>
                </div>
                <span className="text-foreground font-medium">{metrics.users.premiumUsers}</span>
              </div>
              <div className="pt-2 border-t border-border">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-foreground-muted">Conversion Rate</span>
                  <span className="text-foreground font-medium">
                    {metrics.users.total > 0
                      ? (((metrics.users.proUsers + metrics.users.premiumUsers) / metrics.users.total) * 100).toFixed(1)
                      : 0}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Activity className="h-5 w-5 text-green-400" />
              Recent Activity
            </h2>
            <div className="space-y-3">
              {recentActivity.length > 0 ? (
                recentActivity.slice(0, 5).map((activity) => {
                  const Icon = activity.icon || Activity
                  return (
                    <div key={activity.id} className="flex items-start gap-3">
                      <div className={`p-1.5 rounded-lg ${activity.color || 'bg-gray-500/20'}`}>
                        <Icon className="h-3.5 w-3.5 text-foreground-muted" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-foreground truncate">{activity.message}</p>
                        <p className="text-xs text-foreground-muted">{activity.time}</p>
                      </div>
                    </div>
                  )
                })
              ) : (
                <p className="text-sm text-foreground-muted text-center py-4">No recent activity</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
