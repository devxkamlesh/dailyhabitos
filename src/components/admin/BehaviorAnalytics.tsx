'use client'

import { useEffect, useState } from 'react'
import { 
  Brain, TrendingUp, TrendingDown, AlertTriangle, CheckCircle, 
  Target, Users, Zap, Clock, Star, RefreshCw, ArrowUp, ArrowDown,
  Minus, Activity, BarChart3, PieChart, LineChart, Shield,
  Lightbulb, Flag, Eye, Calendar, Timer
} from 'lucide-react'

interface BehaviorAnalytics {
  current: {
    engagement_score: number
    consistency_score: number
    growth_score: number
    social_score: number
    churn_probability: number
    retention_risk: string
    session_quality: string
    habit_completion_trend: string
    peak_activity_hours: number[]
    most_active_day: string
    average_session_length: number
    daily_active_streak: number
    feature_adoption_rate: number
    predicted_ltv: number
    is_power_user: boolean
    is_at_risk: boolean
    needs_intervention: boolean
    analysis_date: string
  } | null
  historical: {
    date: string
    engagement_score: number
    consistency_score: number
    churn_probability: number
    retention_risk: string
  }[]
  insights: {
    id: string
    insight_type: string
    title: string
    description: string
    confidence_score: number
    priority: string
    category: string
    suggested_actions: string[]
    expected_impact: string
    is_active: boolean
    created_at: string
  }[]
  recommendations: {
    immediate: string[]
    shortTerm: string[]
    longTerm: string[]
  }
  riskFactors: {
    factor: string
    impact: 'high' | 'medium' | 'low'
    description: string
  }[]
  engagementBreakdown: {
    category: string
    score: number
    trend: 'up' | 'down' | 'stable'
    description: string
  }[]
}

interface BehaviorAnalyticsProps {
  userId: string
}

export default function BehaviorAnalytics({ userId }: BehaviorAnalyticsProps) {
  const [data, setData] = useState<BehaviorAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [activeView, setActiveView] = useState<'overview' | 'trends' | 'insights' | 'recommendations'>('overview')

  useEffect(() => {
    fetchAnalytics()
  }, [userId])

  const fetchAnalytics = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/admin/users/${userId}/behavior-analytics`)
      const result = await response.json()
      if (result.success) {
        setData(result.data)
        setMessage(result.message || null)
        // Don't retry if we got a successful response - even if current is null
        // The API will have already tried to calculate analytics
      } else {
        console.error('Failed to fetch analytics:', result.error)
        setMessage(result.error || 'Failed to fetch analytics')
      }
    } catch (error) {
      console.error('Failed to fetch behavior analytics:', error)
      setMessage('Network error while fetching analytics')
    } finally {
      setLoading(false)
    }
  }

  const generateAnalytics = async () => {
    setRefreshing(true)
    try {
      console.log('Generating analytics for user:', userId)
      const response = await fetch(`/api/admin/users/${userId}/behavior-analytics`, {
        method: 'POST'
      })
      const result = await response.json()
      if (result.success) {
        setData(result.data)
        setMessage(result.message || null)
        console.log('Analytics generated successfully')
      } else {
        console.error('Failed to generate analytics:', result.error)
        setMessage(result.error || 'Failed to generate analytics')
      }
    } catch (error) {
      console.error('Failed to generate analytics:', error)
      setMessage('Network error while generating analytics')
    } finally {
      setRefreshing(false)
    }
  }

  const recalculateAnalytics = async () => {
    await generateAnalytics()
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-400'
    if (score >= 60) return 'text-blue-400'
    if (score >= 40) return 'text-amber-400'
    return 'text-red-400'
  }

  const getScoreBg = (score: number) => {
    if (score >= 80) return 'bg-green-500/20'
    if (score >= 60) return 'bg-blue-500/20'
    if (score >= 40) return 'bg-amber-500/20'
    return 'bg-red-500/20'
  }

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'critical': return 'text-red-400 bg-red-500/20'
      case 'high': return 'text-orange-400 bg-orange-500/20'
      case 'medium': return 'text-amber-400 bg-amber-500/20'
      default: return 'text-green-400 bg-green-500/20'
    }
  }

  const TrendIndicator = ({ trend }: { trend: 'up' | 'down' | 'stable' }) => {
    if (trend === 'up') return <ArrowUp className="h-4 w-4 text-green-400" />
    if (trend === 'down') return <ArrowDown className="h-4 w-4 text-red-400" />
    return <Minus className="h-4 w-4 text-foreground-muted" />
  }

  const CircularProgress = ({ value, size = 120, strokeWidth = 8, color = '#3b82f6' }: {
    value: number
    size?: number
    strokeWidth?: number
    color?: string
  }) => {
    const radius = (size - strokeWidth) / 2
    const circumference = radius * 2 * Math.PI
    const strokeDasharray = `${(value / 100) * circumference} ${circumference}`

    return (
      <div className="relative inline-flex items-center justify-center">
        <svg width={size} height={size} className="transform -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="currentColor"
            strokeWidth={strokeWidth}
            fill="none"
            className="text-card-hover"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={strokeDasharray}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-2xl font-bold text-foreground">{value}%</span>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            Behavior Analytics
          </h3>
          <RefreshCw className="h-5 w-5 animate-spin text-foreground-muted" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 bg-card-hover rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  if (!data?.current) {
    return (
      <div className="rounded-xl border border-border bg-card p-8 text-center">
        <Brain className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-foreground mb-2">
          No Analytics Data
        </h3>
        <p className="text-foreground-muted mb-4">
          {message || 'Analytics data has not been generated for this user yet.'}
        </p>
        
        {message && (
          <div className="mb-4 bg-amber-500/10 border border-amber-500/20 rounded-lg p-4 text-left">
            <h4 className="font-medium text-amber-400 mb-2">Status</h4>
            <p className="text-sm text-foreground-muted">{message}</p>
          </div>
        )}
        
        <button
          onClick={generateAnalytics}
          disabled={refreshing}
          className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2 mx-auto mb-6"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Generating...' : 'Generate Analytics'}
        </button>
        
        <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4 text-left">
          <h4 className="font-medium text-blue-400 mb-2">Requirements for Analytics</h4>
          <ul className="text-sm text-foreground-muted space-y-1">
            <li>• User must have created at least one habit</li>
            <li>• Some habit completions in the last 30 days</li>
            <li>• User account must be active</li>
          </ul>
        </div>
      </div>
    )
  }

  const { current } = data

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            Behavior Analytics
          </h3>
          <p className="text-sm text-foreground-muted">
            AI-powered user behavior insights • Last updated: {new Date(current.analysis_date).toLocaleDateString()}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={recalculateAnalytics}
            disabled={refreshing}
            className="px-3 py-2 border border-border rounded-lg hover:bg-card-hover disabled:opacity-50 flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Recalculate
          </button>
        </div>
      </div>

      {/* Status Alerts */}
      {(current.is_at_risk || current.needs_intervention || current.is_power_user) && (
        <div className="grid gap-3 md:grid-cols-3">
          {current.is_at_risk && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="h-5 w-5 text-red-400" />
                <span className="font-medium text-red-400">At Risk User</span>
              </div>
              <p className="text-sm text-foreground-muted">
                High churn probability ({current.churn_probability}%). Immediate intervention recommended.
              </p>
            </div>
          )}
          
          {current.needs_intervention && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Flag className="h-5 w-5 text-amber-400" />
                <span className="font-medium text-amber-400">Needs Intervention</span>
              </div>
              <p className="text-sm text-foreground-muted">
                Low engagement detected. Consider reaching out to provide support.
              </p>
            </div>
          )}
          
          {current.is_power_user && (
            <div className="rounded-lg border border-green-500/30 bg-green-500/5 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Star className="h-5 w-5 text-green-400" />
                <span className="font-medium text-green-400">Power User</span>
              </div>
              <p className="text-sm text-foreground-muted">
                Highly engaged user. Consider for beta testing or testimonials.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex gap-1 p-1 bg-card rounded-xl border border-border w-fit">
        {(['overview', 'trends', 'insights', 'recommendations'] as const).map(view => (
          <button
            key={view}
            onClick={() => setActiveView(view)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all capitalize ${
              activeView === view
                ? 'bg-primary text-white shadow-md'
                : 'text-foreground-muted hover:text-foreground hover:bg-card-hover'
            }`}
          >
            {view}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeView === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Core Scores */}
          <div className="lg:col-span-2 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h4 className="font-semibold text-foreground">Engagement Score</h4>
                  <p className="text-sm text-foreground-muted">Overall platform activity</p>
                </div>
                <Activity className="h-5 w-5 text-blue-400" />
              </div>
              <div className="flex items-center justify-center mb-4">
                <CircularProgress 
                  value={current.engagement_score} 
                  color={current.engagement_score >= 70 ? '#10b981' : current.engagement_score >= 40 ? '#f59e0b' : '#ef4444'}
                />
              </div>
              <div className="text-center">
                <span className={`text-sm font-medium ${getScoreColor(current.engagement_score)}`}>
                  {current.engagement_score >= 80 ? 'Excellent' : 
                   current.engagement_score >= 60 ? 'Good' :
                   current.engagement_score >= 40 ? 'Fair' : 'Poor'}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h4 className="font-semibold text-foreground">Consistency Score</h4>
                  <p className="text-sm text-foreground-muted">Habit completion rate</p>
                </div>
                <Target className="h-5 w-5 text-green-400" />
              </div>
              <div className="flex items-center justify-center mb-4">
                <CircularProgress 
                  value={current.consistency_score}
                  color={current.consistency_score >= 70 ? '#10b981' : current.consistency_score >= 40 ? '#f59e0b' : '#ef4444'}
                />
              </div>
              <div className="text-center">
                <span className={`text-sm font-medium ${getScoreColor(current.consistency_score)}`}>
                  {current.consistency_score >= 80 ? 'Very Consistent' : 
                   current.consistency_score >= 60 ? 'Consistent' :
                   current.consistency_score >= 40 ? 'Inconsistent' : 'Very Inconsistent'}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h4 className="font-semibold text-foreground">Growth Score</h4>
                  <p className="text-sm text-foreground-muted">Improvement trend</p>
                </div>
                <TrendingUp className="h-5 w-5 text-purple-400" />
              </div>
              <div className="flex items-center justify-center mb-4">
                <CircularProgress 
                  value={current.growth_score}
                  color={current.growth_score >= 70 ? '#10b981' : current.growth_score >= 40 ? '#f59e0b' : '#ef4444'}
                />
              </div>
              <div className="text-center">
                <span className={`text-sm font-medium ${getScoreColor(current.growth_score)}`}>
                  {current.habit_completion_trend === 'improving' ? 'Improving' :
                   current.habit_completion_trend === 'declining' ? 'Declining' : 'Stable'}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h4 className="font-semibold text-foreground">Social Score</h4>
                  <p className="text-sm text-foreground-muted">Community engagement</p>
                </div>
                <Users className="h-5 w-5 text-cyan-400" />
              </div>
              <div className="flex items-center justify-center mb-4">
                <CircularProgress 
                  value={current.social_score}
                  color={current.social_score >= 70 ? '#10b981' : current.social_score >= 40 ? '#f59e0b' : '#ef4444'}
                />
              </div>
              <div className="text-center">
                <span className={`text-sm font-medium ${getScoreColor(current.social_score)}`}>
                  {current.social_score >= 60 ? 'Social' : 
                   current.social_score >= 30 ? 'Moderate' : 'Isolated'}
                </span>
              </div>
            </div>
          </div>

          {/* Risk Assessment */}
          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-card p-6">
              <h4 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                Risk Assessment
              </h4>
              
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-foreground-muted">Churn Probability</span>
                    <span className="text-lg font-bold text-red-400">{current.churn_probability}%</span>
                  </div>
                  <div className="w-full bg-card-hover rounded-full h-2">
                    <div 
                      className="bg-red-500 h-2 rounded-full transition-all duration-1000"
                      style={{ width: `${current.churn_probability}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-foreground-muted">Retention Risk</span>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRiskColor(current.retention_risk)}`}>
                      {current.retention_risk.toUpperCase()}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-foreground-muted">Session Quality</span>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      current.session_quality === 'high' ? 'bg-green-500/20 text-green-400' :
                      current.session_quality === 'medium' ? 'bg-amber-500/20 text-amber-400' :
                      'bg-red-500/20 text-red-400'
                    }`}>
                      {current.session_quality.toUpperCase()}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-foreground-muted">Predicted LTV</span>
                    <span className="text-lg font-bold text-green-400">₹{current.predicted_ltv.toFixed(0)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Activity Patterns */}
            <div className="rounded-xl border border-border bg-card p-6">
              <h4 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                Activity Patterns
              </h4>
              
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-foreground-muted">Most Active Day</span>
                  <span className="text-foreground font-medium">{current.most_active_day}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-foreground-muted">Peak Hours</span>
                  <span className="text-foreground font-medium">
                    {current.peak_activity_hours.slice(0, 2).map(h => `${h}:00`).join(', ')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-foreground-muted">Avg Session</span>
                  <span className="text-foreground font-medium">{current.average_session_length}min</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-foreground-muted">Active Streak</span>
                  <span className="text-foreground font-medium">{current.daily_active_streak} days</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Trends Tab */}
      {activeView === 'trends' && (
        <div className="space-y-6">
          {/* Engagement Breakdown */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h4 className="font-semibold text-foreground mb-6 flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              Engagement Breakdown
            </h4>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {data.engagementBreakdown.map((item, index) => (
                <div key={index} className="p-4 rounded-lg bg-card-hover">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-foreground">{item.category}</span>
                    <TrendIndicator trend={item.trend} />
                  </div>
                  <div className="mb-2">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-2xl font-bold text-foreground">{item.score}%</span>
                    </div>
                    <div className="w-full bg-surface rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full transition-all duration-1000 ${
                          item.score >= 70 ? 'bg-green-500' : 
                          item.score >= 40 ? 'bg-amber-500' : 'bg-red-500'
                        }`}
                        style={{ width: `${item.score}%` }}
                      />
                    </div>
                  </div>
                  <p className="text-xs text-foreground-muted">{item.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Score Comparison Chart - Always visible */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h4 className="font-semibold text-foreground mb-6 flex items-center gap-2">
              <LineChart className="h-5 w-5 text-primary" />
              Score Comparison
            </h4>
            <div className="h-64 flex items-end justify-around gap-4 pb-8 relative">
              {/* Y-axis labels */}
              <div className="absolute left-0 top-0 bottom-8 w-8 flex flex-col justify-between text-xs text-foreground-muted">
                <span>100</span>
                <span>75</span>
                <span>50</span>
                <span>25</span>
                <span>0</span>
              </div>
              
              {/* Grid lines */}
              <div className="absolute left-10 right-0 top-0 bottom-8 flex flex-col justify-between pointer-events-none">
                {[0, 1, 2, 3, 4].map(i => (
                  <div key={i} className="border-t border-border/30 w-full" />
                ))}
              </div>
              
              {/* Bars */}
              <div className="flex-1 flex items-end justify-around gap-4 ml-10 h-full">
                {/* Engagement */}
                <div className="flex flex-col items-center gap-2 flex-1 max-w-[100px]">
                  <div className="w-full flex justify-center">
                    <div 
                      className="w-12 bg-gradient-to-t from-blue-600 to-blue-400 rounded-t-lg transition-all duration-1000 relative group"
                      style={{ height: `${(current.engagement_score / 100) * 200}px` }}
                    >
                      <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-card border border-border rounded px-2 py-1 text-xs whitespace-nowrap shadow-lg z-10">
                        {current.engagement_score}%
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-foreground-muted text-center">Engagement</span>
                  <span className="text-sm font-bold text-blue-400">{current.engagement_score}%</span>
                </div>
                
                {/* Consistency */}
                <div className="flex flex-col items-center gap-2 flex-1 max-w-[100px]">
                  <div className="w-full flex justify-center">
                    <div 
                      className="w-12 bg-gradient-to-t from-green-600 to-green-400 rounded-t-lg transition-all duration-1000 relative group"
                      style={{ height: `${(current.consistency_score / 100) * 200}px` }}
                    >
                      <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-card border border-border rounded px-2 py-1 text-xs whitespace-nowrap shadow-lg z-10">
                        {current.consistency_score}%
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-foreground-muted text-center">Consistency</span>
                  <span className="text-sm font-bold text-green-400">{current.consistency_score}%</span>
                </div>
                
                {/* Growth */}
                <div className="flex flex-col items-center gap-2 flex-1 max-w-[100px]">
                  <div className="w-full flex justify-center">
                    <div 
                      className="w-12 bg-gradient-to-t from-purple-600 to-purple-400 rounded-t-lg transition-all duration-1000 relative group"
                      style={{ height: `${(current.growth_score / 100) * 200}px` }}
                    >
                      <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-card border border-border rounded px-2 py-1 text-xs whitespace-nowrap shadow-lg z-10">
                        {current.growth_score}%
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-foreground-muted text-center">Growth</span>
                  <span className="text-sm font-bold text-purple-400">{current.growth_score}%</span>
                </div>
                
                {/* Social */}
                <div className="flex flex-col items-center gap-2 flex-1 max-w-[100px]">
                  <div className="w-full flex justify-center">
                    <div 
                      className="w-12 bg-gradient-to-t from-cyan-600 to-cyan-400 rounded-t-lg transition-all duration-1000 relative group"
                      style={{ height: `${(current.social_score / 100) * 200}px` }}
                    >
                      <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-card border border-border rounded px-2 py-1 text-xs whitespace-nowrap shadow-lg z-10">
                        {current.social_score}%
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-foreground-muted text-center">Social</span>
                  <span className="text-sm font-bold text-cyan-400">{current.social_score}%</span>
                </div>
                
                {/* Churn Risk (inverted - lower is better) */}
                <div className="flex flex-col items-center gap-2 flex-1 max-w-[100px]">
                  <div className="w-full flex justify-center">
                    <div 
                      className="w-12 bg-gradient-to-t from-red-600 to-red-400 rounded-t-lg transition-all duration-1000 relative group"
                      style={{ height: `${(current.churn_probability / 100) * 200}px` }}
                    >
                      <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-card border border-border rounded px-2 py-1 text-xs whitespace-nowrap shadow-lg z-10">
                        {current.churn_probability}%
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-foreground-muted text-center">Churn Risk</span>
                  <span className="text-sm font-bold text-red-400">{current.churn_probability}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Historical Trends - Only show if we have historical data */}
          {data.historical.length > 0 ? (
            <div className="rounded-xl border border-border bg-card p-6">
              <h4 className="font-semibold text-foreground mb-6 flex items-center gap-2">
                <LineChart className="h-5 w-5 text-primary" />
                30-Day Trends
              </h4>
              <div className="h-64 flex items-end gap-1 pb-4 relative">
                {/* Y-axis */}
                <div className="absolute left-0 top-0 bottom-4 w-8 flex flex-col justify-between text-xs text-foreground-muted">
                  <span>100</span>
                  <span>50</span>
                  <span>0</span>
                </div>
                
                {/* Chart area */}
                <div className="flex-1 flex items-end gap-1 ml-10 h-full">
                  {data.historical.map((day, index) => {
                    const maxScore = 100
                    const engagementHeight = (day.engagement_score / maxScore) * 100
                    const consistencyHeight = (day.consistency_score / maxScore) * 100
                    
                    return (
                      <div key={index} className="flex-1 flex flex-col justify-end gap-0.5 min-w-[4px] max-w-[20px] group relative">
                        <div 
                          className="bg-blue-500 rounded-t transition-all hover:bg-blue-400"
                          style={{ height: `${engagementHeight}%`, minHeight: day.engagement_score > 0 ? '4px' : '0' }}
                        />
                        <div 
                          className="bg-green-500 rounded-t transition-all hover:bg-green-400"
                          style={{ height: `${consistencyHeight}%`, minHeight: day.consistency_score > 0 ? '4px' : '0' }}
                        />
                        
                        {/* Tooltip */}
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover:block z-10">
                          <div className="bg-card border border-border rounded px-2 py-1 text-xs whitespace-nowrap shadow-lg">
                            <p className="font-medium">{new Date(day.date).toLocaleDateString()}</p>
                            <p className="text-blue-400">Engagement: {day.engagement_score}%</p>
                            <p className="text-green-400">Consistency: {day.consistency_score}%</p>
                            <p className="text-red-400">Churn Risk: {day.churn_probability}%</p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
              <div className="flex items-center gap-4 text-xs text-foreground-muted ml-10">
                <div className="flex items-center gap-1">
                  <div className="w-3 h-3 bg-blue-500 rounded" />
                  <span>Engagement</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-3 h-3 bg-green-500 rounded" />
                  <span>Consistency</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-card p-6">
              <h4 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                <LineChart className="h-5 w-5 text-primary" />
                30-Day Trends
              </h4>
              <div className="text-center py-8">
                <Calendar className="h-12 w-12 text-foreground-muted mx-auto mb-4" />
                <p className="text-foreground-muted mb-2">No historical data available yet</p>
                <p className="text-sm text-foreground-muted">
                  Historical trends will appear after analytics are calculated over multiple days.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Insights Tab */}
      {activeView === 'insights' && (
        <div className="space-y-6">
          {/* Risk Factors */}
          {data.riskFactors.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-6">
              <h4 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-primary" />
                Risk Factors
              </h4>
              <div className="space-y-3">
                {data.riskFactors.map((risk, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-card-hover">
                    <div className={`p-1 rounded-full ${
                      risk.impact === 'high' ? 'bg-red-500/20' :
                      risk.impact === 'medium' ? 'bg-amber-500/20' : 'bg-blue-500/20'
                    }`}>
                      <div className={`w-2 h-2 rounded-full ${
                        risk.impact === 'high' ? 'bg-red-500' :
                        risk.impact === 'medium' ? 'bg-amber-500' : 'bg-blue-500'
                      }`} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-foreground">{risk.factor}</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          risk.impact === 'high' ? 'bg-red-500/20 text-red-400' :
                          risk.impact === 'medium' ? 'bg-amber-500/20 text-amber-400' :
                          'bg-blue-500/20 text-blue-400'
                        }`}>
                          {risk.impact.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-sm text-foreground-muted">{risk.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* AI Insights */}
          {data.insights.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-6">
              <h4 className="font-semibold text-foreground mb-4 flex items-center gap-2">
                <Eye className="h-5 w-5 text-primary" />
                AI-Generated Insights
              </h4>
              <div className="space-y-4">
                {data.insights.map((insight) => (
                  <div key={insight.id} className="p-4 rounded-lg border border-border bg-card-hover">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">{insight.title}</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          insight.priority === 'critical' ? 'bg-red-500/20 text-red-400' :
                          insight.priority === 'high' ? 'bg-orange-500/20 text-orange-400' :
                          insight.priority === 'medium' ? 'bg-amber-500/20 text-amber-400' :
                          'bg-blue-500/20 text-blue-400'
                        }`}>
                          {insight.priority.toUpperCase()}
                        </span>
                      </div>
                      <span className="text-xs text-foreground-muted">
                        {insight.confidence_score}% confidence
                      </span>
                    </div>
                    <p className="text-sm text-foreground-muted mb-3">{insight.description}</p>
                    {insight.suggested_actions.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-foreground mb-2">Suggested Actions:</p>
                        <ul className="text-xs text-foreground-muted space-y-1">
                          {insight.suggested_actions.map((action, i) => (
                            <li key={i} className="flex items-center gap-2">
                              <div className="w-1 h-1 bg-primary rounded-full" />
                              {action}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Recommendations Tab */}
      {activeView === 'recommendations' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-6">
            <h4 className="font-semibold text-red-400 mb-4 flex items-center gap-2">
              <Zap className="h-5 w-5" />
              Immediate Actions
            </h4>
            {data.recommendations.immediate.length > 0 ? (
              <ul className="space-y-2">
                {data.recommendations.immediate.map((rec, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm">
                    <CheckCircle className="h-4 w-4 text-red-400 mt-0.5 shrink-0" />
                    <span className="text-foreground">{rec}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-foreground-muted">No immediate actions needed.</p>
            )}
          </div>

          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-6">
            <h4 className="font-semibold text-amber-400 mb-4 flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Short-term (1-2 weeks)
            </h4>
            {data.recommendations.shortTerm.length > 0 ? (
              <ul className="space-y-2">
                {data.recommendations.shortTerm.map((rec, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm">
                    <CheckCircle className="h-4 w-4 text-amber-400 mt-0.5 shrink-0" />
                    <span className="text-foreground">{rec}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-foreground-muted">No short-term actions needed.</p>
            )}
          </div>

          <div className="rounded-xl border border-green-500/30 bg-green-500/5 p-6">
            <h4 className="font-semibold text-green-400 mb-4 flex items-center gap-2">
              <Timer className="h-5 w-5" />
              Long-term (1+ months)
            </h4>
            {data.recommendations.longTerm.length > 0 ? (
              <ul className="space-y-2">
                {data.recommendations.longTerm.map((rec, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm">
                    <CheckCircle className="h-4 w-4 text-green-400 mt-0.5 shrink-0" />
                    <span className="text-foreground">{rec}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-foreground-muted">No long-term actions needed.</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}