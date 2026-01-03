-- =============================================
-- 036: User Behavior Analytics System
-- Advanced user intelligence and churn prediction
-- =============================================

-- 1. User Behavior Analytics Table
CREATE TABLE IF NOT EXISTS user_behavior_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  analysis_date DATE NOT NULL,
  
  -- Engagement Metrics (0-100 scores)
  engagement_score INTEGER DEFAULT 0 CHECK (engagement_score >= 0 AND engagement_score <= 100),
  consistency_score INTEGER DEFAULT 0 CHECK (consistency_score >= 0 AND consistency_score <= 100),
  growth_score INTEGER DEFAULT 0 CHECK (growth_score >= 0 AND growth_score <= 100),
  social_score INTEGER DEFAULT 0 CHECK (social_score >= 0 AND social_score <= 100),
  
  -- Activity Patterns
  peak_activity_hours INTEGER[] DEFAULT '{}',
  most_active_day VARCHAR(10), -- monday, tuesday, etc.
  average_session_length INTEGER DEFAULT 0, -- minutes
  daily_active_streak INTEGER DEFAULT 0,
  
  -- Behavioral Indicators
  session_quality VARCHAR(10) DEFAULT 'medium' CHECK (session_quality IN ('low', 'medium', 'high')),
  feature_adoption_rate INTEGER DEFAULT 0 CHECK (feature_adoption_rate >= 0 AND feature_adoption_rate <= 100),
  habit_completion_trend VARCHAR(15) DEFAULT 'stable' CHECK (habit_completion_trend IN ('improving', 'stable', 'declining')),
  
  -- Churn Prediction
  churn_probability INTEGER DEFAULT 0 CHECK (churn_probability >= 0 AND churn_probability <= 100),
  retention_risk VARCHAR(10) DEFAULT 'low' CHECK (retention_risk IN ('low', 'medium', 'high', 'critical')),
  
  -- Feature Usage (JSONB for flexibility)
  feature_usage JSONB DEFAULT '{}',
  
  -- Behavioral Flags
  is_power_user BOOLEAN DEFAULT false,
  is_at_risk BOOLEAN DEFAULT false,
  needs_intervention BOOLEAN DEFAULT false,
  
  -- Predictions and Recommendations
  predicted_ltv DECIMAL(10,2) DEFAULT 0,
  next_likely_action VARCHAR(100),
  recommended_interventions TEXT[],
  
  -- Metadata
  calculation_version VARCHAR(10) DEFAULT '1.0',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_id, analysis_date)
);

-- Indexes for performance
CREATE INDEX idx_behavior_analytics_user_date ON user_behavior_analytics(user_id, analysis_date DESC);
CREATE INDEX idx_behavior_analytics_engagement ON user_behavior_analytics(engagement_score DESC);
CREATE INDEX idx_behavior_analytics_churn ON user_behavior_analytics(churn_probability DESC);
CREATE INDEX idx_behavior_analytics_risk ON user_behavior_analytics(retention_risk);
CREATE INDEX idx_behavior_analytics_date ON user_behavior_analytics(analysis_date DESC);

-- 2. User Engagement Events Table (for detailed tracking)
CREATE TABLE IF NOT EXISTS user_engagement_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  event_type VARCHAR(50) NOT NULL,
  event_category VARCHAR(30) NOT NULL, -- habit, focus, journal, social, shop, etc.
  event_value INTEGER DEFAULT 1,
  session_id VARCHAR(100),
  page_path VARCHAR(255),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for engagement events
CREATE INDEX idx_engagement_events_user_date ON user_engagement_events(user_id, created_at DESC);
CREATE INDEX idx_engagement_events_type ON user_engagement_events(event_type, created_at DESC);
CREATE INDEX idx_engagement_events_category ON user_engagement_events(event_category, created_at DESC);

-- 3. User Behavior Insights Table (for storing AI-generated insights)
CREATE TABLE IF NOT EXISTS user_behavior_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  insight_type VARCHAR(50) NOT NULL, -- pattern, prediction, recommendation, alert
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  confidence_score INTEGER DEFAULT 0 CHECK (confidence_score >= 0 AND confidence_score <= 100),
  priority VARCHAR(10) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  category VARCHAR(30) NOT NULL, -- engagement, churn, growth, feature_usage
  
  -- Action items
  suggested_actions TEXT[],
  expected_impact VARCHAR(20), -- positive, negative, neutral
  
  -- Status tracking
  is_active BOOLEAN DEFAULT true,
  is_acknowledged BOOLEAN DEFAULT false,
  acknowledged_by UUID REFERENCES "user"(id),
  acknowledged_at TIMESTAMPTZ,
  
  -- Metadata
  data_sources TEXT[], -- api_logs, habits, focus_sessions, etc.
  generated_by VARCHAR(50) DEFAULT 'system', -- system, admin, ai
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for insights
CREATE INDEX idx_behavior_insights_user ON user_behavior_insights(user_id, created_at DESC);
CREATE INDEX idx_behavior_insights_type ON user_behavior_insights(insight_type);
CREATE INDEX idx_behavior_insights_priority ON user_behavior_insights(priority, is_active);
CREATE INDEX idx_behavior_insights_category ON user_behavior_insights(category);

-- RLS Policies
ALTER TABLE user_behavior_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_engagement_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_behavior_insights ENABLE ROW LEVEL SECURITY;

-- Admin-only access policies
CREATE POLICY "behavior_analytics_admin_only" ON user_behavior_analytics FOR ALL USING (
  EXISTS (
    SELECT 1 FROM user_admin_role 
    WHERE user_id = auth.uid() 
    AND role_key IN ('super_admin', 'admin')
  )
);

CREATE POLICY "engagement_events_admin_only" ON user_engagement_events FOR ALL USING (
  EXISTS (
    SELECT 1 FROM user_admin_role 
    WHERE user_id = auth.uid() 
    AND role_key IN ('super_admin', 'admin')
  )
);

CREATE POLICY "behavior_insights_admin_only" ON user_behavior_insights FOR ALL USING (
  EXISTS (
    SELECT 1 FROM user_admin_role 
    WHERE user_id = auth.uid() 
    AND role_key IN ('super_admin', 'admin')
  )
);

-- =============================================
-- Function: Calculate User Behavior Analytics
-- Called daily via cron job or on-demand
-- =============================================

CREATE OR REPLACE FUNCTION calculate_user_behavior_analytics(target_user_id UUID, target_date DATE DEFAULT CURRENT_DATE)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_engagement_score INTEGER := 0;
  v_consistency_score INTEGER := 0;
  v_growth_score INTEGER := 0;
  v_social_score INTEGER := 0;
  v_churn_probability INTEGER := 0;
  v_retention_risk VARCHAR(10) := 'low';
  v_session_quality VARCHAR(10) := 'medium';
  v_habit_trend VARCHAR(15) := 'stable';
  v_peak_hours INTEGER[];
  v_most_active_day VARCHAR(10);
  v_avg_session_length INTEGER := 0;
  v_daily_streak INTEGER := 0;
  v_feature_adoption INTEGER := 0;
  v_predicted_ltv DECIMAL(10,2) := 0;
  v_is_power_user BOOLEAN := false;
  v_is_at_risk BOOLEAN := false;
  v_needs_intervention BOOLEAN := false;
BEGIN
  -- Calculate engagement score (0-100)
  -- Based on: daily activity, habit completions, session length, feature usage
  SELECT 
    LEAST(100, GREATEST(0, 
      (COUNT(DISTINCT DATE(created_at)) * 10) + -- Daily activity (max 30 days = 300 points, capped at 50)
      (COUNT(*) / 10) + -- Total activities (1 point per 10 activities, max 30)
      (COALESCE(AVG(EXTRACT(EPOCH FROM (lag(created_at) OVER (ORDER BY created_at) - created_at))), 0) / 60) -- Session engagement
    ))::INTEGER
  INTO v_engagement_score
  FROM api_logs 
  WHERE user_id = target_user_id 
    AND created_at >= target_date - INTERVAL '30 days'
    AND method = 'HEARTBEAT';

  -- Calculate consistency score based on habit completions
  SELECT 
    COALESCE(AVG(
      CASE 
        WHEN total_habits > 0 THEN (completed_habits::DECIMAL / total_habits * 100)
        ELSE 0 
      END
    ), 0)::INTEGER
  INTO v_consistency_score
  FROM (
    SELECT 
      DATE(hc.completion_date) as completion_date,
      COUNT(DISTINCT h.id) as total_habits,
      COUNT(hc.id) as completed_habits
    FROM habit h
    LEFT JOIN habit_completion hc ON h.id = hc.habit_id 
      AND hc.completion_date >= target_date - INTERVAL '30 days'
    WHERE h.user_id = target_user_id 
      AND h.is_active = true 
      AND h.is_deleted = false
    GROUP BY DATE(hc.completion_date)
  ) daily_stats;

  -- Calculate growth score (improvement over time)
  WITH recent_performance AS (
    SELECT AVG(completion_rate) as recent_rate
    FROM (
      SELECT 
        DATE(completion_date),
        COUNT(*)::DECIMAL / (SELECT COUNT(*) FROM habit WHERE user_id = target_user_id AND is_active = true) * 100 as completion_rate
      FROM habit_completion 
      WHERE user_id = target_user_id 
        AND completion_date >= target_date - INTERVAL '7 days'
      GROUP BY DATE(completion_date)
    ) recent
  ),
  past_performance AS (
    SELECT AVG(completion_rate) as past_rate
    FROM (
      SELECT 
        DATE(completion_date),
        COUNT(*)::DECIMAL / (SELECT COUNT(*) FROM habit WHERE user_id = target_user_id AND is_active = true) * 100 as completion_rate
      FROM habit_completion 
      WHERE user_id = target_user_id 
        AND completion_date >= target_date - INTERVAL '30 days'
        AND completion_date < target_date - INTERVAL '7 days'
      GROUP BY DATE(completion_date)
    ) past
  )
  SELECT 
    LEAST(100, GREATEST(0, 
      50 + (COALESCE(r.recent_rate, 0) - COALESCE(p.past_rate, 0))
    ))::INTEGER
  INTO v_growth_score
  FROM recent_performance r, past_performance p;

  -- Calculate social score (friends, leaderboard participation)
  SELECT 
    LEAST(100, 
      (COUNT(DISTINCT f.friend_id) * 10) + -- 10 points per friend
      (COUNT(DISTINCT l.id) * 5) -- 5 points per leaderboard entry
    )::INTEGER
  INTO v_social_score
  FROM "user" u
  LEFT JOIN user_friend f ON u.id = f.user_id
  LEFT JOIN leaderboard_entry l ON u.id = l.user_id
  WHERE u.id = target_user_id;

  -- Calculate churn probability and retention risk
  WITH activity_metrics AS (
    SELECT 
      COUNT(DISTINCT DATE(created_at)) as active_days,
      MAX(created_at) as last_activity,
      COUNT(*) as total_events
    FROM api_logs 
    WHERE user_id = target_user_id 
      AND created_at >= target_date - INTERVAL '30 days'
      AND method = 'HEARTBEAT'
  )
  SELECT 
    CASE 
      WHEN active_days = 0 THEN 90
      WHEN active_days <= 3 THEN 70
      WHEN active_days <= 7 THEN 50
      WHEN active_days <= 15 THEN 30
      WHEN active_days <= 22 THEN 15
      ELSE 5
    END,
    CASE 
      WHEN active_days = 0 THEN 'critical'
      WHEN active_days <= 3 THEN 'high'
      WHEN active_days <= 7 THEN 'medium'
      ELSE 'low'
    END
  INTO v_churn_probability, v_retention_risk
  FROM activity_metrics;

  -- Determine session quality
  SELECT 
    CASE 
      WHEN AVG(session_length) >= 300 THEN 'high'    -- 5+ minutes
      WHEN AVG(session_length) >= 120 THEN 'medium'  -- 2+ minutes  
      ELSE 'low'
    END
  INTO v_session_quality
  FROM (
    SELECT 
      DATE(created_at) as session_date,
      COUNT(*) * 30 as session_length -- Approximate session length
    FROM api_logs 
    WHERE user_id = target_user_id 
      AND created_at >= target_date - INTERVAL '7 days'
      AND method = 'HEARTBEAT'
    GROUP BY DATE(created_at)
  ) sessions;

  -- Calculate peak activity hours
  SELECT ARRAY_AGG(hour ORDER BY activity_count DESC)
  INTO v_peak_hours
  FROM (
    SELECT 
      EXTRACT(HOUR FROM created_at)::INTEGER as hour,
      COUNT(*) as activity_count
    FROM api_logs 
    WHERE user_id = target_user_id 
      AND created_at >= target_date - INTERVAL '30 days'
      AND method = 'HEARTBEAT'
    GROUP BY EXTRACT(HOUR FROM created_at)
    ORDER BY activity_count DESC
    LIMIT 3
  ) peak_analysis;

  -- Calculate most active day
  SELECT day_name
  INTO v_most_active_day
  FROM (
    SELECT 
      TO_CHAR(created_at, 'Day') as day_name,
      COUNT(*) as activity_count
    FROM api_logs 
    WHERE user_id = target_user_id 
      AND created_at >= target_date - INTERVAL '30 days'
      AND method = 'HEARTBEAT'
    GROUP BY TO_CHAR(created_at, 'Day')
    ORDER BY activity_count DESC
    LIMIT 1
  ) day_analysis;

  -- Set behavioral flags
  v_is_power_user := (v_engagement_score >= 80 AND v_consistency_score >= 70);
  v_is_at_risk := (v_churn_probability >= 60 OR v_retention_risk IN ('high', 'critical'));
  v_needs_intervention := (v_engagement_score <= 30 OR v_churn_probability >= 70);

  -- Calculate predicted LTV (simplified)
  v_predicted_ltv := (v_engagement_score * 0.5) + (v_consistency_score * 0.3) + (v_social_score * 0.2);

  -- Upsert the analytics record
  INSERT INTO user_behavior_analytics (
    user_id, analysis_date, engagement_score, consistency_score, growth_score, social_score,
    churn_probability, retention_risk, session_quality, habit_completion_trend,
    peak_activity_hours, most_active_day, average_session_length, daily_active_streak,
    feature_adoption_rate, predicted_ltv, is_power_user, is_at_risk, needs_intervention
  ) VALUES (
    target_user_id, target_date, v_engagement_score, v_consistency_score, v_growth_score, v_social_score,
    v_churn_probability, v_retention_risk, v_session_quality, v_habit_trend,
    v_peak_hours, TRIM(v_most_active_day), v_avg_session_length, v_daily_streak,
    v_feature_adoption, v_predicted_ltv, v_is_power_user, v_is_at_risk, v_needs_intervention
  )
  ON CONFLICT (user_id, analysis_date) DO UPDATE SET
    engagement_score = EXCLUDED.engagement_score,
    consistency_score = EXCLUDED.consistency_score,
    growth_score = EXCLUDED.growth_score,
    social_score = EXCLUDED.social_score,
    churn_probability = EXCLUDED.churn_probability,
    retention_risk = EXCLUDED.retention_risk,
    session_quality = EXCLUDED.session_quality,
    peak_activity_hours = EXCLUDED.peak_activity_hours,
    most_active_day = EXCLUDED.most_active_day,
    predicted_ltv = EXCLUDED.predicted_ltv,
    is_power_user = EXCLUDED.is_power_user,
    is_at_risk = EXCLUDED.is_at_risk,
    needs_intervention = EXCLUDED.needs_intervention,
    updated_at = NOW();

END;
$$;

-- Create sample data for testing (optional)
COMMENT ON TABLE user_behavior_analytics IS 'Advanced user behavior analytics with engagement scoring and churn prediction';
COMMENT ON FUNCTION calculate_user_behavior_analytics IS 'Calculates comprehensive user behavior metrics and analytics';