-- =============================================
-- 024: Plan Badges System
-- Add Pro and Premium badges that are awarded when user upgrades
-- =============================================

-- Insert Pro Badge
INSERT INTO badges (
  id,
  name,
  description,
  icon,
  rarity,
  category,
  requirement_type,
  requirement_value,
  xp_reward,
  coin_reward,
  ap_reward,
  sort_order
) VALUES (
  'b0000000-0000-0000-0000-000000000001',
  'Pro Member',
  'Upgraded to Pro plan - Supporting the community!',
  'crown',
  'rare',
  'special',
  'plan_upgrade',
  1,
  100,
  50,
  25,
  1000
) ON CONFLICT (id) DO NOTHING;

-- Insert Premium Badge
INSERT INTO badges (
  id,
  name,
  description,
  icon,
  rarity,
  category,
  requirement_type,
  requirement_value,
  xp_reward,
  coin_reward,
  ap_reward,
  sort_order
) VALUES (
  'b0000000-0000-0000-0000-000000000002',
  'Premium Member',
  'Upgraded to Premium plan - Ultimate supporter!',
  'gem',
  'legendary',
  'special',
  'plan_upgrade',
  2,
  250,
  100,
  50,
  1001
) ON CONFLICT (id) DO NOTHING;

-- Function to award plan badge when user upgrades
CREATE OR REPLACE FUNCTION award_plan_badge(
  p_user_id UUID,
  p_plan_type TEXT
)
RETURNS TABLE (
  badge_id UUID,
  badge_name TEXT,
  badge_icon TEXT,
  xp_reward INTEGER,
  coin_reward INTEGER,
  already_had BOOLEAN
) AS $$
DECLARE
  v_badge_id UUID;
  v_badge_name TEXT;
  v_badge_icon TEXT;
  v_xp_reward INTEGER;
  v_coin_reward INTEGER;
  v_already_had BOOLEAN := false;
BEGIN
  -- Determine which badge to award
  IF p_plan_type = 'pro' THEN
    v_badge_id := 'b0000000-0000-0000-0000-000000000001';
  ELSIF p_plan_type = 'premium' THEN
    v_badge_id := 'b0000000-0000-0000-0000-000000000002';
  ELSE
    RETURN;
  END IF;

  -- Get badge details
  SELECT b.name, b.icon, b.xp_reward, b.coin_reward
  INTO v_badge_name, v_badge_icon, v_xp_reward, v_coin_reward
  FROM badges b
  WHERE b.id = v_badge_id;

  -- Check if user already has this badge
  IF EXISTS (SELECT 1 FROM user_badges WHERE user_id = p_user_id AND badge_id = v_badge_id) THEN
    v_already_had := true;
  ELSE
    -- Award the badge
    INSERT INTO user_badges (user_id, badge_id, is_featured, display_order, earned_at)
    VALUES (p_user_id, v_badge_id, false, 0, NOW());

    -- Award XP and coins
    UPDATE user_rewards
    SET 
      total_xp = total_xp + v_xp_reward,
      coins = coins + v_coin_reward,
      updated_at = NOW()
    WHERE user_id = p_user_id;
  END IF;

  -- Return badge info
  RETURN QUERY SELECT v_badge_id, v_badge_name, v_badge_icon, v_xp_reward, v_coin_reward, v_already_had;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION award_plan_badge(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION award_plan_badge(UUID, TEXT) TO service_role;
