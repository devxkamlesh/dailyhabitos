-- =============================================
-- 027: Update Get User Badges Function
-- Add purchase fields to the function return
-- =============================================

-- Drop existing function first
DROP FUNCTION IF EXISTS get_user_badges(UUID);

-- Function to get all badges with user's earned status and purchase info
CREATE OR REPLACE FUNCTION get_user_badges(p_user_id UUID)
RETURNS TABLE (
  id UUID,
  name VARCHAR(100),
  description TEXT,
  icon VARCHAR(50),
  rarity VARCHAR(20),
  category VARCHAR(30),
  requirement_type VARCHAR(50),
  requirement_value INTEGER,
  xp_reward INTEGER,
  coin_reward INTEGER,
  ap_reward INTEGER,
  is_time_limited BOOLEAN,
  is_purchasable BOOLEAN,
  coin_price INTEGER,
  sort_order INTEGER,
  is_earned BOOLEAN,
  is_owned BOOLEAN,
  earned_at TIMESTAMPTZ,
  is_featured BOOLEAN,
  progress INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    b.id,
    b.name,
    b.description,
    b.icon,
    b.rarity,
    b.category,
    b.requirement_type,
    b.requirement_value,
    b.xp_reward,
    b.coin_reward,
    b.ap_reward,
    b.is_time_limited,
    COALESCE(b.is_purchasable, true) as is_purchasable,
    COALESCE(b.coin_price, 0) as coin_price,
    b.sort_order,
    CASE WHEN ub.id IS NOT NULL THEN true ELSE false END as is_earned,
    CASE WHEN ub.id IS NOT NULL THEN true ELSE false END as is_owned,
    ub.earned_at,
    COALESCE(ub.is_featured, false) as is_featured,
    -- Calculate progress based on requirement type
    CASE 
      WHEN ub.id IS NOT NULL THEN 100
      WHEN b.requirement_type = 'streak' THEN 
        LEAST(100, COALESCE(
          (SELECT COALESCE(current_streak, 0) * 100 / NULLIF(b.requirement_value, 0) 
           FROM user_rewards WHERE user_id = p_user_id), 0
        ))
      WHEN b.requirement_type = 'level' THEN 
        LEAST(100, COALESCE(
          (SELECT COALESCE(level, 1) * 100 / NULLIF(b.requirement_value, 0) 
           FROM user_rewards WHERE user_id = p_user_id), 0
        ))
      WHEN b.requirement_type = 'completions' THEN 
        LEAST(100, COALESCE(
          (SELECT COUNT(*) * 100 / NULLIF(b.requirement_value, 0) 
           FROM habit_logs WHERE user_id = p_user_id AND completed = true), 0
        ))
      WHEN b.requirement_type = 'habits' THEN 
        LEAST(100, COALESCE(
          (SELECT COUNT(*) * 100 / NULLIF(b.requirement_value, 0) 
           FROM habits WHERE user_id = p_user_id AND is_active = true AND is_deleted = false), 0
        ))
      WHEN b.requirement_type = 'focus_sessions' THEN 
        LEAST(100, COALESCE(
          (SELECT COUNT(*) * 100 / NULLIF(b.requirement_value, 0) 
           FROM focus_sessions WHERE user_id = p_user_id AND status = 'completed'), 0
        ))
      ELSE 0
    END::INTEGER as progress
  FROM badges b
  LEFT JOIN user_badges ub ON b.id = ub.badge_id AND ub.user_id = p_user_id
  ORDER BY 
    CASE b.rarity 
      WHEN 'legendary' THEN 1 
      WHEN 'epic' THEN 2 
      WHEN 'rare' THEN 3 
      ELSE 4 
    END,
    b.sort_order,
    b.name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION get_user_badges(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_badges(UUID) TO service_role;