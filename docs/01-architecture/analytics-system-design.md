# Daily Habit OS — Analytics Intelligence System

## Philosophy
> "The best analytics don't show you numbers. They show you yourself."

This system transforms raw behavioral data into calm, actionable self-awareness.

---

## Suggested Additional Data Tables

For the full analytics intelligence system, consider adding these tables in a future migration:

### 1. `analytics_daily_snapshot` (Recommended)
Pre-computed daily metrics for fast analytics queries.

```sql
CREATE TABLE analytics_daily_snapshot (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL,
  
  -- Habit metrics
  habits_total INTEGER DEFAULT 0,
  habits_completed INTEGER DEFAULT 0,
  completion_rate DECIMAL(5,2) DEFAULT 0,
  
  -- Streak metrics
  total_streak_days INTEGER DEFAULT 0,
  habits_with_active_streak INTEGER DEFAULT 0,
  
  -- Focus metrics
  focus_sessions INTEGER DEFAULT 0,
  focus_minutes INTEGER DEFAULT 0,
  focus_completed INTEGER DEFAULT 0,
  
  -- Mood metrics
  mood_score INTEGER,
  journal_word_count INTEGER DEFAULT 0,
  
  -- Rewards
  xp_earned INTEGER DEFAULT 0,
  coins_earned INTEGER DEFAULT 0,
  
  -- Computed scores
  consistency_score INTEGER DEFAULT 0,
  productivity_score INTEGER DEFAULT 0,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, snapshot_date)
);
```

### 2. `habit_correlation` (Optional - for advanced insights)
Tracks which habits are often completed together.

```sql
CREATE TABLE habit_correlation (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  habit_a_id UUID NOT NULL REFERENCES habit(id) ON DELETE CASCADE,
  habit_b_id UUID NOT NULL REFERENCES habit(id) ON DELETE CASCADE,
  co_completion_count INTEGER DEFAULT 0,
  correlation_score DECIMAL(5,4) DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, habit_a_id, habit_b_id)
);
```

### 3. `user_insight` (Optional - for AI-generated insights)
Stores generated insights for users.

```sql
CREATE TABLE user_insight (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  insight_type VARCHAR(50) NOT NULL,
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  data JSONB DEFAULT '{}',
  priority INTEGER DEFAULT 0,
  is_read BOOLEAN DEFAULT false,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## Current Implementation (Using Existing Tables)

The analytics system will use these existing tables:
- `habit` - Habit definitions
- `habit_completion` - Completion records
- `habit_streak` - Streak data
- `focus_session` - Focus sessions
- `journal_entry` - Journal with mood
- `reward_balance` - XP, coins, level
- `leaderboard_snapshot` - Rankings
- `user_subscription` - Plan info

---

## Graph Components

### Level 1: Glanceable (Dashboard)
1. **Today's Progress Ring** - Completion percentage
2. **Streak Counter** - Current streak with fire animation
3. **Mood Indicator** - Today's mood emoji
4. **XP Progress** - Level progress bar

### Level 2: Explorable (Analytics Page)
1. **Consistency Heatmap** - GitHub-style calendar
2. **Weekly Progress Chart** - Bar chart with trends
3. **Focus Quality Radar** - 5-axis spider chart
4. **Mood Journey Line** - Smooth line with emoji markers
5. **Category Performance** - Horizontal bar breakdown
6. **Habit Ecosystem** - Network visualization
7. **Energy Flow Timeline** - 24-hour activity chart
8. **Weekly Rhythm** - Polar chart by day

### Level 3: Reflective (Insights)
1. **Pattern Cards** - AI-detected patterns
2. **Weekly Summary** - Narrative report
3. **Streak Predictions** - Risk indicators
4. **Growth Velocity** - Progress over time

---

## Component Architecture

```
src/components/features/analytics/
├── index.ts                    # Exports
├── types.ts                    # TypeScript types
├── AnalyticsPageClient.tsx     # Main page component
├── cards/
│   ├── OverviewCard.tsx
│   ├── InsightCard.tsx
│   └── PatternCard.tsx
├── charts/
│   ├── ConsistencyHeatmap.tsx
│   ├── WeeklyProgressChart.tsx
│   ├── FocusRadar.tsx
│   ├── MoodJourneyLine.tsx
│   ├── CategoryBreakdown.tsx
│   ├── HabitEcosystem.tsx
│   ├── EnergyTimeline.tsx
│   └── WeeklyRhythm.tsx
├── insights/
│   ├── PatternEngine.tsx
│   ├── StreakPredictor.tsx
│   └── InsightGenerator.tsx
└── hooks/
    ├── useAnalyticsData.ts
    ├── useInsights.ts
    └── useChartData.ts
```

---

## API Endpoints

```
/api/analytics/overview      - Quick stats for dashboard
/api/analytics/weekly        - Weekly chart data
/api/analytics/heatmap       - Calendar heatmap data
/api/analytics/focus         - Focus session analytics
/api/analytics/mood          - Mood correlation data
/api/analytics/insights      - Generated insights
/api/analytics/patterns      - Detected patterns
```

---

## Implementation Priority

### Phase 1 (Core)
- [ ] Consistency Heatmap
- [ ] Weekly Progress Chart
- [ ] Category Breakdown
- [ ] Overview Cards (enhanced)

### Phase 2 (Advanced)
- [ ] Mood Journey Line
- [ ] Focus Quality Radar
- [ ] Energy Flow Timeline
- [ ] Weekly Rhythm Chart

### Phase 3 (Intelligence)
- [ ] Pattern Recognition
- [ ] Streak Predictions
- [ ] Habit Correlations
- [ ] Personalized Insights

---

## Design Guidelines

1. **Apple HIG Compliance** - No gradients, no glow, minimal animation
2. **Calm Design** - Muted colors, generous whitespace
3. **Progressive Disclosure** - Show summary first, details on tap
4. **Positive Framing** - Lead with wins, suggest improvements gently
5. **Personal Focus** - Compare to past self, not others
