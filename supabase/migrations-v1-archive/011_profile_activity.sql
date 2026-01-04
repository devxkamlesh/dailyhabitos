-- =============================================
-- 011: Profile Activity & Sharing
-- activity_heatmap, profile_shares
-- =============================================

-- Activity heatmap table for tracking daily activity
CREATE TABLE activity_heatmap (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  habits_completed INTEGER DEFAULT 0,
  total_habits INTEGER DEFAULT 0,
  xp_earned INTEGER DEFAULT 0,
  perfect_day BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, date)
);

-- Profile shares table for shareable profile cards
CREATE TABLE profile_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  share_code VARCHAR(20) UNIQUE NOT NULL,
  share_type VARCHAR(20) DEFAULT 'stats',
  metadata JSONB DEFAULT '{}',
  views INTEGER DEFAULT 0,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_activity_heatmap_user_date ON activity_heatmap(user_id, date);
CREATE INDEX idx_profile_shares_code ON profile_shares(share_code);
CREATE INDEX idx_profile_shares_user ON profile_shares(user_id);

-- RLS
ALTER TABLE activity_heatmap ENABLE ROW LEVEL SECURITY;
ALTER TABLE profile_shares ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own heatmap" ON activity_heatmap FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can view friends heatmap" ON activity_heatmap FOR SELECT USING (
  EXISTS (SELECT 1 FROM friends f WHERE f.user_id = auth.uid() AND f.friend_id = activity_heatmap.user_id)
);
CREATE POLICY "Users can manage their own shares" ON profile_shares FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Anyone can view shares by code" ON profile_shares FOR SELECT USING (true);

-- Update activity heatmap on habit completion
CREATE OR REPLACE FUNCTION update_activity_heatmap()
RETURNS TRIGGER AS $$
DECLARE v_user_id UUID; v_date DATE; v_total_habits INTEGER; v_completed_habits INTEGER;
BEGIN
  SELECT user_id INTO v_user_id FROM habits WHERE id = NEW.habit_id;
  v_date := NEW.date::DATE;
  
  SELECT COUNT(*) INTO v_total_habits FROM habits WHERE user_id = v_user_id AND is_active = true AND is_deleted = false;
  SELECT COUNT(*) INTO v_completed_habits FROM habit_logs hl JOIN habits h ON hl.habit_id = h.id
  WHERE h.user_id = v_user_id AND hl.date = v_date AND hl.completed = true;
  
  INSERT INTO activity_heatmap (user_id, date, habits_completed, total_habits, xp_earned, perfect_day)
  VALUES (v_user_id, v_date, v_completed_habits, v_total_habits, COALESCE(NEW.xp_earned, 0), v_completed_habits >= v_total_habits AND v_total_habits > 0)
  ON CONFLICT (user_id, date) DO UPDATE SET
    habits_completed = EXCLUDED.habits_completed, total_habits = EXCLUDED.total_habits,
    xp_earned = activity_heatmap.xp_earned + COALESCE(NEW.xp_earned, 0), perfect_day = EXCLUDED.perfect_day, updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_activity_heatmap AFTER INSERT OR UPDATE ON habit_logs FOR EACH ROW WHEN (NEW.completed = true) EXECUTE FUNCTION update_activity_heatmap();

-- Generate share code
CREATE OR REPLACE FUNCTION generate_share_code()
RETURNS TEXT AS $$
DECLARE chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'; result TEXT := ''; i INTEGER;
BEGIN
  FOR i IN 1..10 LOOP result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1); END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Profile stats view
CREATE OR REPLACE VIEW profile_stats AS
SELECT p.id as user_id, p.display_name, p.username, p.avatar_url, p.created_at as member_since,
  COALESCE(ur.total_xp, 0) as total_xp, COALESCE(ur.coins, 0) as coins,
  COALESCE(ur.current_streak, 0) as current_streak, COALESCE(ur.longest_streak, 0) as longest_streak,
  COALESCE(ur.perfect_days, 0) as perfect_days,
  (SELECT COUNT(*) FROM habits h WHERE h.user_id = p.id AND h.is_active = true AND h.is_deleted = false) as total_habits,
  (SELECT COUNT(*) FROM habit_logs hl JOIN habits h ON hl.habit_id = h.id WHERE h.user_id = p.id AND hl.completed = true) as total_completions,
  (SELECT COUNT(DISTINCT ub.badge_id) FROM user_badges ub WHERE ub.user_id = p.id) as badges_earned
FROM profiles p LEFT JOIN user_rewards ur ON ur.user_id = p.id;
