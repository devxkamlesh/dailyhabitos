import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { SupabaseClient } from '@supabase/supabase-js'

export const dynamic = 'force-dynamic'

// Direct analytics calculation function (doesn't rely on RPC)
async function calculateAnalyticsDirectly(serviceClient: SupabaseClient, userId: string) {
  const today = new Date().toISOString().split('T')[0]
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

  // Get user's habits
  const { data: habits } = await serviceClient
    .from('habit')
    .select('id')
    .eq('user_id', userId)
    .eq('is_active', true)
    .eq('is_deleted', false)

  const totalHabits = habits?.length || 0

  // Get habit completions in last 30 days
  const { data: completions } = await serviceClient
    .from('habit_completion')
    .select('completion_date, habit_id')
    .eq('user_id', userId)
    .gte('completion_date', thirtyDaysAgo.split('T')[0])

  // Get recent completions (7 days)
  const recentCompletions = completions?.filter(c => c.completion_date >= sevenDaysAgo.split('T')[0]) || []
  const olderCompletions = completions?.filter(c => c.completion_date < sevenDaysAgo.split('T')[0]) || []

  // Calculate engagement score based on completions
  const uniqueDays = new Set(completions?.map(c => c.completion_date) || []).size
  const engagementScore = Math.min(100, Math.round((uniqueDays / 30) * 100))

  // Calculate consistency score
  let consistencyScore = 0
  if (totalHabits > 0 && completions) {
    const avgCompletionsPerDay = completions.length / 30
    const expectedPerDay = totalHabits
    consistencyScore = Math.min(100, Math.round((avgCompletionsPerDay / expectedPerDay) * 100))
  }

  // Calculate growth score (recent vs older performance)
  let growthScore = 50
  if (recentCompletions.length > 0 || olderCompletions.length > 0) {
    const recentRate = recentCompletions.length / 7
    const olderRate = olderCompletions.length / 23
    if (olderRate > 0) {
      growthScore = Math.min(100, Math.max(0, Math.round(50 + ((recentRate - olderRate) / olderRate) * 50)))
    } else if (recentRate > 0) {
      growthScore = 70
    }
  }

  // Get social score (friends count)
  const { count: friendsCount } = await serviceClient
    .from('friendship')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('status', 'accepted')

  const socialScore = Math.min(100, (friendsCount || 0) * 10)

  // Calculate churn probability
  let churnProbability = 50
  let retentionRisk = 'medium'
  if (uniqueDays === 0) {
    churnProbability = 90
    retentionRisk = 'critical'
  } else if (uniqueDays <= 3) {
    churnProbability = 70
    retentionRisk = 'high'
  } else if (uniqueDays <= 7) {
    churnProbability = 50
    retentionRisk = 'medium'
  } else if (uniqueDays <= 15) {
    churnProbability = 30
    retentionRisk = 'low'
  } else {
    churnProbability = 10
    retentionRisk = 'low'
  }

  // Determine flags
  const isPowerUser = engagementScore >= 80 && consistencyScore >= 70
  const isAtRisk = churnProbability >= 60
  const needsIntervention = engagementScore <= 30 || churnProbability >= 70

  // Calculate predicted LTV
  const predictedLtv = (engagementScore * 0.5) + (consistencyScore * 0.3) + (socialScore * 0.2)

  // Get streak info
  const { data: streakData } = await serviceClient
    .from('habit_streak')
    .select('current_streak')
    .eq('user_id', userId)
    .order('current_streak', { ascending: false })
    .limit(1)
    .maybeSingle()

  const dailyStreak = streakData?.current_streak || 0

  // Build analytics object
  const analytics = {
    user_id: userId,
    analysis_date: today,
    engagement_score: engagementScore,
    consistency_score: consistencyScore,
    growth_score: growthScore,
    social_score: socialScore,
    churn_probability: churnProbability,
    retention_risk: retentionRisk,
    session_quality: engagementScore >= 60 ? 'high' : engagementScore >= 30 ? 'medium' : 'low',
    habit_completion_trend: growthScore > 55 ? 'improving' : growthScore < 45 ? 'declining' : 'stable',
    peak_activity_hours: [9, 18, 21], // Default peak hours
    most_active_day: 'Monday',
    average_session_length: 0,
    daily_active_streak: dailyStreak,
    feature_adoption_rate: Math.min(100, totalHabits * 10),
    predicted_ltv: predictedLtv,
    is_power_user: isPowerUser,
    is_at_risk: isAtRisk,
    needs_intervention: needsIntervention,
  }

  // Try to save to database (optional - don't fail if it doesn't work)
  try {
    await serviceClient
      .from('user_behavior_analytics')
      .upsert(analytics, { onConflict: 'user_id,analysis_date' })
  } catch (e) {
    console.log('Could not save analytics to database:', e)
  }

  return analytics
}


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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const serviceClient = createServiceClient()

    // Check admin permissions
    const { data: role } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()

    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const { userId } = await params

    // Get current behavior analytics
    const { data: currentAnalytics } = await serviceClient
      .from('user_behavior_analytics')
      .select('*')
      .eq('user_id', userId)
      .order('analysis_date', { ascending: false })
      .limit(1)
      .single()

    // Get historical data (last 30 days)
    const { data: historicalData } = await serviceClient
      .from('user_behavior_analytics')
      .select('analysis_date, engagement_score, consistency_score, churn_probability, retention_risk')
      .eq('user_id', userId)
      .gte('analysis_date', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0])
      .order('analysis_date', { ascending: true })

    // Get active insights
    const { data: insights } = await serviceClient
      .from('user_behavior_insights')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('priority', { ascending: false })
      .order('created_at', { ascending: false })

    // If no current analytics exist, calculate them directly
    if (!currentAnalytics) {
      console.log(`No analytics found for user ${userId}, generating...`)
      
      try {
        // Calculate analytics directly instead of using RPC
        const calculatedAnalytics = await calculateAnalyticsDirectly(serviceClient, userId)
        
        if (calculatedAnalytics) {
          return NextResponse.json({
            success: true,
            data: buildAnalyticsResponse(calculatedAnalytics, historicalData || [], insights || [])
          })
        }
        
        // Return empty analytics structure with helpful message
        return NextResponse.json({
          success: true,
          data: buildAnalyticsResponse(null, historicalData || [], insights || []),
          message: 'No activity data found for this user yet.'
        })
      } catch (calcError) {
        console.error('Analytics calculation error:', calcError)
        // Return empty analytics structure instead of failing
        return NextResponse.json({
          success: true,
          data: buildAnalyticsResponse(null, historicalData || [], insights || []),
          message: 'Unable to calculate analytics. User may not have enough activity data.'
        })
      }
    }

    const analyticsData = buildAnalyticsResponse(
      currentAnalytics,
      historicalData || [],
      insights || []
    )

    return NextResponse.json({
      success: true,
      data: analyticsData
    })

  } catch (error) {
    console.error('Behavior analytics error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch behavior analytics' },
      { status: 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const serviceClient = createServiceClient()

    // Check admin permissions
    const { data: role } = await serviceClient
      .from('user_admin_role')
      .select('role_key')
      .eq('user_id', user.id)
      .single()

    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const { userId } = await params

    // Recalculate behavior analytics directly
    const calculatedAnalytics = await calculateAnalyticsDirectly(serviceClient, userId)

    // Fetch historical data
    const { data: historicalData } = await serviceClient
      .from('user_behavior_analytics')
      .select('analysis_date, engagement_score, consistency_score, churn_probability, retention_risk')
      .eq('user_id', userId)
      .gte('analysis_date', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0])
      .order('analysis_date', { ascending: true })

    const { data: insights } = await serviceClient
      .from('user_behavior_insights')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('priority', { ascending: false })

    return NextResponse.json({
      success: true,
      data: buildAnalyticsResponse(calculatedAnalytics, historicalData || [], insights || [])
    })

  } catch (error) {
    console.error('Recalculate analytics error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to recalculate analytics' },
      { status: 500 }
    )
  }
}

function buildAnalyticsResponse(
  current: any,
  historical: any[],
  insights: any[]
): BehaviorAnalytics {
  // Generate recommendations based on current state
  const recommendations = generateRecommendations(current)
  
  // Identify risk factors
  const riskFactors = identifyRiskFactors(current)
  
  // Create engagement breakdown
  const engagementBreakdown = createEngagementBreakdown(current, historical)

  return {
    current: current ? {
      engagement_score: current.engagement_score || 0,
      consistency_score: current.consistency_score || 0,
      growth_score: current.growth_score || 0,
      social_score: current.social_score || 0,
      churn_probability: current.churn_probability || 0,
      retention_risk: current.retention_risk || 'low',
      session_quality: current.session_quality || 'medium',
      habit_completion_trend: current.habit_completion_trend || 'stable',
      peak_activity_hours: current.peak_activity_hours || [],
      most_active_day: current.most_active_day || 'Monday',
      average_session_length: current.average_session_length || 0,
      daily_active_streak: current.daily_active_streak || 0,
      feature_adoption_rate: current.feature_adoption_rate || 0,
      predicted_ltv: parseFloat(current.predicted_ltv) || 0,
      is_power_user: current.is_power_user || false,
      is_at_risk: current.is_at_risk || false,
      needs_intervention: current.needs_intervention || false,
      analysis_date: current.analysis_date
    } : null,
    historical: historical.map(h => ({
      date: h.analysis_date,
      engagement_score: h.engagement_score || 0,
      consistency_score: h.consistency_score || 0,
      churn_probability: h.churn_probability || 0,
      retention_risk: h.retention_risk || 'low'
    })),
    insights: insights.map(i => ({
      id: i.id,
      insight_type: i.insight_type,
      title: i.title,
      description: i.description,
      confidence_score: i.confidence_score || 0,
      priority: i.priority,
      category: i.category,
      suggested_actions: i.suggested_actions || [],
      expected_impact: i.expected_impact || 'neutral',
      is_active: i.is_active,
      created_at: i.created_at
    })),
    recommendations,
    riskFactors,
    engagementBreakdown
  }
}

function generateRecommendations(analytics: any) {
  const immediate: string[] = []
  const shortTerm: string[] = []
  const longTerm: string[] = []

  if (!analytics) return { immediate, shortTerm, longTerm }

  // Immediate recommendations
  if (analytics.churn_probability >= 70) {
    immediate.push('Send personalized re-engagement email')
    immediate.push('Offer premium trial or discount')
  }
  if (analytics.engagement_score <= 30) {
    immediate.push('Schedule onboarding call')
    immediate.push('Provide habit setup assistance')
  }
  if (analytics.needs_intervention) {
    immediate.push('Flag for customer success team')
  }

  // Short-term recommendations
  if (analytics.consistency_score <= 50) {
    shortTerm.push('Suggest easier habit variations')
    shortTerm.push('Enable habit reminders')
  }
  if (analytics.social_score <= 20) {
    shortTerm.push('Encourage friend connections')
    shortTerm.push('Invite to community challenges')
  }

  // Long-term recommendations
  if (analytics.growth_score <= 40) {
    longTerm.push('Develop personalized growth plan')
    longTerm.push('Introduce advanced features gradually')
  }
  if (analytics.is_power_user) {
    longTerm.push('Consider for beta testing program')
    longTerm.push('Invite to provide testimonial')
  }

  return { immediate, shortTerm, longTerm }
}

function identifyRiskFactors(analytics: any) {
  const factors: { factor: string; impact: 'high' | 'medium' | 'low'; description: string }[] = []

  if (!analytics) return factors

  if (analytics.churn_probability >= 60) {
    factors.push({
      factor: 'High Churn Risk',
      impact: 'high',
      description: `${analytics.churn_probability}% probability of churning within 30 days`
    })
  }

  if (analytics.engagement_score <= 30) {
    factors.push({
      factor: 'Low Engagement',
      impact: 'high',
      description: 'User shows minimal platform interaction'
    })
  }

  if (analytics.consistency_score <= 40) {
    factors.push({
      factor: 'Poor Habit Consistency',
      impact: 'medium',
      description: 'Struggling to maintain regular habit completion'
    })
  }

  if (analytics.session_quality === 'low') {
    factors.push({
      factor: 'Short Sessions',
      impact: 'medium',
      description: 'User sessions are typically brief and shallow'
    })
  }

  if (analytics.social_score <= 10) {
    factors.push({
      factor: 'Social Isolation',
      impact: 'low',
      description: 'Limited social connections and community engagement'
    })
  }

  return factors
}

function createEngagementBreakdown(current: any, historical: any[]) {
  if (!current) return []

  const breakdown = [
    {
      category: 'Daily Activity',
      score: current.engagement_score,
      trend: getTrend(historical, 'engagement_score'),
      description: 'Overall platform engagement and activity level'
    },
    {
      category: 'Habit Consistency',
      score: current.consistency_score,
      trend: getTrend(historical, 'consistency_score'),
      description: 'Regularity of habit completion and maintenance'
    },
    {
      category: 'Growth & Progress',
      score: current.growth_score,
      trend: 'stable' as const,
      description: 'Improvement and development over time'
    },
    {
      category: 'Social Engagement',
      score: current.social_score,
      trend: 'stable' as const,
      description: 'Community participation and social connections'
    }
  ]

  return breakdown
}

function getTrend(historical: any[], field: string): 'up' | 'down' | 'stable' {
  if (historical.length < 2) return 'stable'
  
  const recent = historical.slice(-3).map(h => h[field] || 0)
  const older = historical.slice(-6, -3).map(h => h[field] || 0)
  
  const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length
  const olderAvg = older.reduce((a, b) => a + b, 0) / older.length
  
  if (recentAvg > olderAvg + 5) return 'up'
  if (recentAvg < olderAvg - 5) return 'down'
  return 'stable'
}