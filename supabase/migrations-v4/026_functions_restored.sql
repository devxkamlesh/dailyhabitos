-- =============================================
-- Daily Habit OS - Database Schema V4
-- Migration: 026_functions_restored.sql
--
-- The 16 functions the application calls via .rpc() that no migration ever created.
-- Every one is CREATE OR REPLACE, so this file is re-runnable.
--
-- Was supabase/self-hosted/003_functions.sql. Verified against 019_functions.sql
-- before renumbering: none of these 16 names is defined anywhere else in
-- migrations-v4, so nothing here redefines an earlier function. It must still run
-- after 019, because check_plan_limit calls get_user_plan() and
-- sync_streak_from_completions calls update_habit_streak_atomic(), both defined there.
-- GRANTs at the bottom target dhos_app, whose existence 024 guarantees.
--
-- PROVENANCE - read this before changing anything here.
--
--   PORTED (4) - definition existed in supabase/migrations-v3/, carried over with
--   only the changes the v4 schema forces. Each notes its source file.
--     get_user_badges, has_two_factor_enabled, log_two_factor_event,
--     sync_streak_from_completions
--
--   RECONSTRUCTED (12) - no definition exists anywhere in the repo. These lived only
--   in the hosted Supabase project. Each was rebuilt from its call site: the argument
--   names the caller passes and the shape it destructures. Every one carries a
--   PROVENANCE comment naming the call site and the behaviour that was inferred.
--   Where a contract was ambiguous the conservative reading was taken and said so.
--     activate_boost, check_plan_limit, check_rank_milestone, generate_share_code,
--     get_friend_streak, get_friend_streaks_batch, get_journal_stats,
--     get_leaderboard_by_time, increment_coupon_usage, increment_monthly_usage,
--     search_leaderboard_user, search_users
--
-- SECURITY MODEL
--   dhos_app holds BYPASSRLS, so none of these strictly need SECURITY DEFINER today.
--   SECURITY INVOKER is therefore the default here. DEFINER is used only where the
--   function reads rows belonging to users other than the caller, or mutates a
--   global table the caller should not write directly - so the function keeps
--   working if dhos_app ever loses BYPASSRLS. Every DEFINER function pins
--   search_path, since a definer with a mutable search_path is an escalation vector.
--   The 4 ported functions keep the security mode their v3 definition declared.
--
-- Set-returning reconstructions are LANGUAGE sql on purpose: in plpgsql a RETURNS
-- TABLE output column is a variable, and a bare column reference of the same name
-- ("user_id", "level", "rank") raises "column reference is ambiguous". LANGUAGE sql
-- has no such collision.
-- =============================================

BEGIN;

-- =============================================
-- 1. get_user_badges  [PORTED]
--
-- Source: supabase/migrations-v3/016_functions.sql
-- Callers: src/app/api/shop/badges/route.ts, src/app/(app)/(insights)/progress/page.tsx
--          both pass { p_user_id } and consume the row array unchanged.
--
-- v4 adjustments, and only these:
--   * name widened VARCHAR(100) -> VARCHAR(200) and category VARCHAR(30) ->
--     VARCHAR(50) to match achievement_definition. The v3 casts truncated silently.
--   * v4 added real requirement_type / requirement_value columns. They are used as a
--     fallback after criteria->>'type' / criteria->>'value', so v3 behaviour is
--     preserved and only null results change.
--   * v4 widened the rarity CHECK to include 'mythic' and 'uncommon'. The sort ladder
--     was extended to rank them; under v3's ladder both fell into the ELSE bucket.
-- =============================================
CREATE OR REPLACE FUNCTION get_user_badges(p_user_id UUID)
RETURNS TABLE (
  id UUID,
  name VARCHAR(200),
  description TEXT,
  icon VARCHAR(50),
  rarity VARCHAR(20),
  category VARCHAR(50),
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
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $fn$
BEGIN
  RETURN QUERY
  SELECT
    ad.id,
    ad.name::VARCHAR(200),
    ad.description::TEXT,
    COALESCE(ad.icon, '')::VARCHAR(50),
    COALESCE(ad.rarity, 'common')::VARCHAR(20),
    ad.category::VARCHAR(50),
    COALESCE((ad.criteria->>'type')::VARCHAR(50), ad.requirement_type, ad.category)::VARCHAR(50)
      AS requirement_type,
    COALESCE((ad.criteria->>'value')::INTEGER, ad.requirement_value, 0) AS requirement_value,
    COALESCE(ad.xp_reward, 0)::INTEGER,
    COALESCE(ad.coin_reward, 0)::INTEGER,
    0::INTEGER AS ap_reward,
    false AS is_time_limited,
    COALESCE(ad.is_purchasable, false) AS is_purchasable,
    COALESCE(ad.coin_price, 0)::INTEGER AS coin_price,
    COALESCE(ad.sort_order, 0)::INTEGER,
    CASE WHEN ua.id IS NOT NULL THEN true ELSE false END AS is_earned,
    CASE WHEN ua.id IS NOT NULL THEN true ELSE false END AS is_owned,
    ua.earned_at,
    COALESCE(ua.is_featured, false) AS is_featured,
    CASE
      WHEN ua.id IS NOT NULL THEN 100
      WHEN ad.category = 'streak' THEN
        LEAST(100, COALESCE(
          (SELECT GREATEST(MAX(hs.current_streak), 0) * 100
                  / NULLIF(COALESCE((ad.criteria->>'value')::INTEGER, ad.requirement_value, 1), 0)
           FROM habit_streak hs WHERE hs.user_id = p_user_id), 0
        ))
      WHEN ad.category = 'level' THEN
        LEAST(100, COALESCE(
          (SELECT COALESCE(rb.level, 1) * 100
                  / NULLIF(COALESCE((ad.criteria->>'value')::INTEGER, ad.requirement_value, 1), 0)
           FROM reward_balance rb WHERE rb.user_id = p_user_id), 0
        ))
      WHEN ad.category = 'completion' THEN
        LEAST(100, COALESCE(
          (SELECT COUNT(*) * 100
                  / NULLIF(COALESCE((ad.criteria->>'value')::INTEGER, ad.requirement_value, 1), 0)
           FROM habit_completion hc WHERE hc.user_id = p_user_id), 0
        ))
      WHEN ad.category = 'social' THEN
        LEAST(100, COALESCE(
          (SELECT COUNT(*) * 100
                  / NULLIF(COALESCE((ad.criteria->>'value')::INTEGER, ad.requirement_value, 1), 0)
           FROM friendship f WHERE f.user_id = p_user_id AND f.status = 'accepted'), 0
        ))
      WHEN ad.category = 'focus' THEN
        LEAST(100, COALESCE(
          (SELECT COUNT(*) * 100
                  / NULLIF(COALESCE((ad.criteria->>'value')::INTEGER, ad.requirement_value, 1), 0)
           FROM focus_session fs WHERE fs.user_id = p_user_id AND fs.status = 'completed'), 0
        ))
      ELSE 0
    END::INTEGER AS progress
  FROM achievement_definition ad
  LEFT JOIN user_achievement ua ON ad.key = ua.achievement_key AND ua.user_id = p_user_id
  WHERE ad.is_active = true
  ORDER BY
    CASE ad.rarity
      WHEN 'mythic'    THEN 1
      WHEN 'legendary' THEN 2
      WHEN 'epic'      THEN 3
      WHEN 'rare'      THEN 4
      WHEN 'uncommon'  THEN 5
      ELSE 6
    END,
    COALESCE(ad.sort_order, 999),
    ad.name;
END;
$fn$;

COMMENT ON FUNCTION get_user_badges(UUID) IS
'PORTED from migrations-v3/016_functions.sql. All active badge definitions joined to
the user''s earned rows, with a per-category progress percentage.';


-- =============================================
-- 2. has_two_factor_enabled  [PORTED]
--
-- Source: supabase/migrations-v3/020_two_factor_auth.sql (unchanged apart from the
-- search_path pin, which the original omitted).
-- Caller: src/lib/services/two-factor-service.ts isEnabled() -> tests `data === true`.
-- =============================================
CREATE OR REPLACE FUNCTION has_two_factor_enabled(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $fn$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM user_two_factor
    WHERE user_id = p_user_id
      AND is_enabled = true
      AND is_verified = true
  );
END;
$fn$;

COMMENT ON FUNCTION has_two_factor_enabled(UUID) IS
'PORTED from migrations-v3/020_two_factor_auth.sql. True only when 2FA is both enabled
and verified.';


-- =============================================
-- 3. log_two_factor_event  [PORTED]
--
-- Source: supabase/migrations-v3/020_two_factor_auth.sql (unchanged apart from the
-- search_path pin).
-- Caller: src/lib/services/two-factor-service.ts, 7 call sites, passing
--         p_user_id, p_event_type, p_ip_address, p_user_agent, p_success.
--         Return value is ignored. p_event_type values used by the app
--         ('enabled', 'failed_attempt', ...) all satisfy the v4 CHECK constraint
--         on user_two_factor_log.event_type.
-- =============================================
CREATE OR REPLACE FUNCTION log_two_factor_event(
  p_user_id UUID,
  p_event_type VARCHAR(50),
  p_ip_address INET DEFAULT NULL,
  p_user_agent TEXT DEFAULT NULL,
  p_success BOOLEAN DEFAULT true,
  p_metadata JSONB DEFAULT '{}'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $fn$
DECLARE
  v_log_id UUID;
BEGIN
  INSERT INTO user_two_factor_log (
    user_id, event_type, ip_address, user_agent, success, metadata
  ) VALUES (
    p_user_id, p_event_type, p_ip_address, p_user_agent, p_success, p_metadata
  ) RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$fn$;

COMMENT ON FUNCTION log_two_factor_event(UUID, VARCHAR, INET, TEXT, BOOLEAN, JSONB) IS
'PORTED from migrations-v3/020_two_factor_auth.sql. Appends a row to the 2FA audit log.';


-- =============================================
-- 4. sync_streak_from_completions  [PORTED, with a required bug fix]
--
-- Source: supabase/migrations-v3/025_streak_improvements.sql
-- Caller: src/app/api/streaks/sync/route.ts passes { p_user_id, p_habit_id } and reads
--         calculated_streak and synced off each row.
--
-- The v3 definition declared no security clause, so it stays SECURITY INVOKER here.
--
-- BUG FIX, not a port artefact: the v3 body wrote `WHERE habit_id = v_habit.id`
-- against habit_completion and habit_streak while `habit_id` is also this function's
-- OUT parameter. Under the default plpgsql.variable_conflict = error that raises
-- "column reference habit_id is ambiguous" on the first call, so the v3 function
-- could never have run. All such references are now table-qualified. Logic is
-- otherwise unchanged.
-- =============================================
CREATE OR REPLACE FUNCTION sync_streak_from_completions(
  p_user_id UUID,
  p_habit_id UUID DEFAULT NULL
)
RETURNS TABLE (
  habit_id UUID,
  calculated_streak INTEGER,
  db_streak INTEGER,
  synced BOOLEAN
)
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $fn$
DECLARE
  v_habit     RECORD;
  v_dates     DATE[];
  v_streak    INTEGER;
  v_check_date DATE;
  v_today     DATE := CURRENT_DATE;
  v_yesterday DATE := CURRENT_DATE - INTERVAL '1 day';
  v_db_streak INTEGER;
BEGIN
  FOR v_habit IN
    SELECT h.id, h.user_id
    FROM habit h
    WHERE h.user_id = p_user_id
      AND h.is_active = true
      AND h.is_deleted = false
      AND (p_habit_id IS NULL OR h.id = p_habit_id)
  LOOP
    SELECT ARRAY_AGG(hc.completion_date ORDER BY hc.completion_date DESC)
    INTO v_dates
    FROM habit_completion hc
    WHERE hc.habit_id = v_habit.id
      AND hc.user_id = p_user_id;

    v_streak := 0;

    IF v_dates IS NOT NULL AND array_length(v_dates, 1) > 0 THEN
      IF v_dates[1] = v_today OR v_dates[1] = v_yesterday THEN
        v_check_date := v_dates[1];
        v_streak := 1;

        FOR i IN 2..array_length(v_dates, 1) LOOP
          v_check_date := v_check_date - INTERVAL '1 day';
          IF v_dates[i] = v_check_date THEN
            v_streak := v_streak + 1;
          ELSE
            EXIT;
          END IF;
        END LOOP;
      END IF;
    END IF;

    SELECT hs.current_streak INTO v_db_streak
    FROM habit_streak hs
    WHERE hs.habit_id = v_habit.id;

    IF v_db_streak IS NULL OR v_db_streak <> v_streak THEN
      PERFORM update_habit_streak_atomic(v_habit.id, p_user_id, v_today);
      RETURN QUERY SELECT v_habit.id, v_streak, COALESCE(v_db_streak, 0), true;
    ELSE
      RETURN QUERY SELECT v_habit.id, v_streak, v_db_streak, false;
    END IF;
  END LOOP;
END;
$fn$;

COMMENT ON FUNCTION sync_streak_from_completions(UUID, UUID) IS
'PORTED from migrations-v3/025_streak_improvements.sql, with habit_id references
table-qualified to clear an OUT-parameter/column ambiguity that made the v3 body
unrunnable. Recomputes each habit streak from habit_completion and repairs drift.';


-- =============================================
-- 5. search_users  [RECONSTRUCTED]
--
-- PROVENANCE: src/lib/services/social-service.ts searchUsers(). Calls
--   rpc('search_users', { searcher_id, search_query, result_limit: 20 }) and returns
--   the rows straight through as
--   { id, display_name, username, avatar_url, is_friend, has_pending_request }[].
--
-- INFERRED BEHAVIOUR: that call site carries its own hand-written fallback query,
-- which is the only specification of this function that exists. This implementation
-- mirrors it: ILIKE on display_name or username, self excluded, friendship looked up
-- in both directions, status 'accepted' -> is_friend, 'pending' -> has_pending_request.
--
-- TWO DELIBERATE DEPARTURES FROM THAT FALLBACK, both toward the safer reading:
--   * A blank or NULL search_query returns no rows. The fallback builds '%%' and
--     would enumerate every profile in the database, which is a disclosure bug.
--   * % and _ in search_query are escaped, so a user typing '%' matches a literal
--     percent sign instead of every row.
-- The fallback does not exclude users you have blocked and neither does this, since
-- nothing in the repo indicates the original did.
-- =============================================
CREATE OR REPLACE FUNCTION search_users(
  searcher_id UUID,
  search_query TEXT,
  result_limit INTEGER DEFAULT 20
)
RETURNS TABLE (
  id UUID,
  display_name VARCHAR(100),
  username VARCHAR(50),
  avatar_url TEXT,
  is_friend BOOLEAN,
  has_pending_request BOOLEAN
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $fn$
  WITH q AS (
    SELECT '%' || replace(replace(replace(btrim(search_query), '\', '\\'), '%', '\%'), '_', '\_') || '%' AS pat,
           btrim(search_query) AS raw
  )
  SELECT p.user_id,
         p.display_name,
         p.username,
         p.avatar_url,
         COALESCE(fr.status = 'accepted', false),
         COALESCE(fr.status = 'pending',  false)
  FROM user_profile p
  CROSS JOIN q
  LEFT JOIN LATERAL (
    SELECT f.status
    FROM friendship f
    WHERE (f.user_id = searcher_id AND f.friend_id = p.user_id)
       OR (f.friend_id = searcher_id AND f.user_id = p.user_id)
    ORDER BY CASE f.status WHEN 'accepted' THEN 1 WHEN 'pending' THEN 2 ELSE 3 END
    LIMIT 1
  ) fr ON true
  WHERE q.raw <> ''
    AND p.user_id <> searcher_id
    AND (p.display_name ILIKE q.pat OR p.username ILIKE q.pat)
  ORDER BY (p.username ILIKE q.raw) DESC,
           (p.display_name ILIKE q.raw) DESC,
           p.display_name
  LIMIT LEAST(GREATEST(COALESCE(result_limit, 20), 1), 100);
$fn$;

COMMENT ON FUNCTION search_users(UUID, TEXT, INTEGER) IS
'RECONSTRUCTED from social-service.ts searchUsers() and its in-repo fallback query.
Blank queries return no rows and LIKE wildcards are escaped.';


-- =============================================
-- 6. get_friend_streak  [RECONSTRUCTED]
--
-- PROVENANCE: src/lib/services/social-service.ts getFriendStreak(). Calls
--   rpc('get_friend_streak', { user1_id, user2_id }) and uses `data || 0`, so the
--   return is a bare integer, not a row.
--
-- INFERRED BEHAVIOUR: a mutual streak. getFriendsWithStreaks() describes the intent
-- in a comment - "Get mutual completion data for streak calculation" - so this counts
-- consecutive calendar days on which BOTH users logged at least one habit completion.
-- The run must reach today or yesterday, matching how every other streak in this
-- schema is computed (see sync_streak_from_completions); otherwise the streak is 0.
-- Ordering of the two arguments does not matter.
-- =============================================
CREATE OR REPLACE FUNCTION get_friend_streak(user1_id UUID, user2_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $fn$
DECLARE
  v_streak INTEGER;
BEGIN
  WITH shared AS (
    SELECT hc.completion_date AS d
    FROM habit_completion hc WHERE hc.user_id = user1_id
    INTERSECT
    SELECT hc.completion_date
    FROM habit_completion hc WHERE hc.user_id = user2_id
  ),
  islands AS (
    SELECT s.d,
           s.d - (ROW_NUMBER() OVER (ORDER BY s.d))::INTEGER AS grp
    FROM shared s
  ),
  runs AS (
    SELECT COUNT(*)::INTEGER AS len, MAX(i.d) AS last_day
    FROM islands i
    GROUP BY i.grp
  )
  SELECT r.len INTO v_streak
  FROM runs r
  WHERE r.last_day IN (CURRENT_DATE, CURRENT_DATE - 1)
  ORDER BY r.last_day DESC
  LIMIT 1;

  RETURN COALESCE(v_streak, 0);
END;
$fn$;

COMMENT ON FUNCTION get_friend_streak(UUID, UUID) IS
'RECONSTRUCTED from social-service.ts getFriendStreak(). Consecutive days both users
logged a completion, counting back from today or yesterday; 0 if the run is stale.';


-- =============================================
-- 7. get_friend_streaks_batch  [RECONSTRUCTED]
--
-- PROVENANCE: src/lib/services/social-service.ts getFriendsWithStreaks(). Calls
--   rpc('get_friend_streaks_batch', { p_user_id, p_friend_ids }) and builds a Map
--   from `Array<{ friend_id: string; streak: number }>`.
--
-- INFERRED BEHAVIOUR: the batch form of get_friend_streak, which the same call site
-- says it exists to replace ("PERFORMANCE FIX: Batch fetch friend streaks instead of
-- N+1 queries"). It delegates to get_friend_streak so the two can never disagree.
-- A NULL or empty p_friend_ids yields no rows; the caller's `|| 0` covers that.
-- =============================================
CREATE OR REPLACE FUNCTION get_friend_streaks_batch(
  p_user_id UUID,
  p_friend_ids UUID[]
)
RETURNS TABLE (
  friend_id UUID,
  streak INTEGER
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $fn$
  SELECT f.fid, get_friend_streak(p_user_id, f.fid)
  FROM unnest(COALESCE(p_friend_ids, ARRAY[]::UUID[])) AS f(fid)
  WHERE f.fid IS NOT NULL;
$fn$;

COMMENT ON FUNCTION get_friend_streaks_batch(UUID, UUID[]) IS
'RECONSTRUCTED from social-service.ts getFriendsWithStreaks(). Delegates to
get_friend_streak so batch and single-pair results always agree.';


-- =============================================
-- 8. get_journal_stats  [RECONSTRUCTED]
--
-- PROVENANCE: src/lib/services/journal-service.ts getStats() and
--   src/app/(app)/journal/page.tsx. Both call rpc('get_journal_stats', { p_user_id })
--   and treat the result as a single object, so this returns jsonb, not a row set.
--   The exact key set comes from the JournalStats interface in src/types/database.ts
--   and from the literal default the service falls back to:
--     total_entries, current_streak, longest_streak, total_words,
--     mood_distribution, entries_this_month
--
-- INFERRED BEHAVIOUR:
--   * current_streak / longest_streak count consecutive days with a journal entry.
--     journal_entry is UNIQUE (user_id, entry_date), so one entry per day.
--     current_streak requires the run to reach today or yesterday, consistent with
--     habit streaks elsewhere in this schema.
--   * total_words sums journal_entry.word_count, the column the schema already keeps.
--   * mood_distribution is a count per non-null mood value, '{}' when there are none.
--     Keys are whatever the mood CHECK allows (great/good/okay/bad/terrible), which
--     matches the JournalMood union.
--   * entries_this_month counts from the first of the current month.
-- =============================================
CREATE OR REPLACE FUNCTION get_journal_stats(p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SET search_path = public, pg_temp
AS $fn$
DECLARE
  v_total    INTEGER := 0;
  v_words    INTEGER := 0;
  v_month    INTEGER := 0;
  v_current  INTEGER := 0;
  v_longest  INTEGER := 0;
  v_moods    JSONB   := '{}'::JSONB;
BEGIN
  SELECT COUNT(*)::INTEGER,
         COALESCE(SUM(je.word_count), 0)::INTEGER,
         COUNT(*) FILTER (
           WHERE je.entry_date >= date_trunc('month', CURRENT_DATE)::DATE
         )::INTEGER
  INTO v_total, v_words, v_month
  FROM journal_entry je
  WHERE je.user_id = p_user_id;

  SELECT COALESCE(jsonb_object_agg(m.mood, m.n), '{}'::JSONB)
  INTO v_moods
  FROM (
    SELECT je.mood, COUNT(*)::INTEGER AS n
    FROM journal_entry je
    WHERE je.user_id = p_user_id AND je.mood IS NOT NULL
    GROUP BY je.mood
  ) m;

  WITH islands AS (
    SELECT je.entry_date AS d,
           je.entry_date - (ROW_NUMBER() OVER (ORDER BY je.entry_date))::INTEGER AS grp
    FROM journal_entry je
    WHERE je.user_id = p_user_id
  ),
  runs AS (
    SELECT COUNT(*)::INTEGER AS len, MAX(i.d) AS last_day
    FROM islands i
    GROUP BY i.grp
  )
  SELECT COALESCE(MAX(r.len), 0),
         COALESCE(MAX(r.len) FILTER (
           WHERE r.last_day IN (CURRENT_DATE, CURRENT_DATE - 1)
         ), 0)
  INTO v_longest, v_current
  FROM runs r;

  RETURN jsonb_build_object(
    'total_entries',      v_total,
    'current_streak',     v_current,
    'longest_streak',     v_longest,
    'total_words',        v_words,
    'mood_distribution',  v_moods,
    'entries_this_month',  v_month
  );
END;
$fn$;

COMMENT ON FUNCTION get_journal_stats(UUID) IS
'RECONSTRUCTED from journal-service.ts getStats() and the JournalStats type. Returns a
single jsonb object; key set matches the service''s own zero-value fallback.';


-- =============================================
-- 9. get_leaderboard_by_time  [RECONSTRUCTED]
--
-- PROVENANCE: src/lib/services/social-service.ts getLeaderboardByTime(). Calls
--   rpc('get_leaderboard_by_time', { time_filter, sort_by, result_limit }) and maps
--   { user_id, display_name, avatar_url, total_xp, current_streak, level, rank,
--     xp_gained }. time_filter is 'daily' | 'weekly' | 'monthly' | 'all_time',
--   sort_by is 'xp' | 'streak' | 'level'. The caller passes limit + offset as
--   result_limit and slices the offset off itself, so this returns from rank 1.
--
-- INFERRED BEHAVIOUR:
--   * The row shape is mv_leaderboard's, so the same population is used: users with
--     a reward_balance and a profile that has not opted out of the leaderboard.
--     show_on_leaderboard IS NULL is treated as visible, matching mv_leaderboard's
--     inner join semantics for a defaulted column.
--   * xp_gained is positive xp credited inside the window, summed from
--     reward_transaction. For 'all_time' there is no window, so xp_gained is
--     total_xp - the only reading under which the 'all_time' result is not all zeros.
--   * sort_by 'xp' orders by xp_gained, which is what makes a time filter mean
--     anything; for 'all_time' that is identical to ordering by total_xp.
--     'level' breaks ties on total_xp, as mv_leaderboard does.
--   * rank is the position in this ordering, densely numbered from 1.
--
-- AMBIGUITY, conservative reading taken: an unrecognised time_filter falls through to
-- all-time rather than raising, because the caller wraps this in try/catch and would
-- silently swap in the unfiltered global leaderboard on error - a quieter and more
-- confusing outcome than simply returning all-time data.
-- =============================================
CREATE OR REPLACE FUNCTION get_leaderboard_by_time(
  time_filter TEXT DEFAULT 'all_time',
  sort_by TEXT DEFAULT 'xp',
  result_limit INTEGER DEFAULT 100
)
RETURNS TABLE (
  user_id UUID,
  display_name VARCHAR(100),
  avatar_url TEXT,
  total_xp INTEGER,
  current_streak INTEGER,
  level INTEGER,
  rank INTEGER,
  xp_gained INTEGER
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $fn$
  WITH win AS (
    SELECT CASE lower(COALESCE(time_filter, 'all_time'))
             WHEN 'daily'   THEN date_trunc('day',   now())
             WHEN 'weekly'  THEN date_trunc('week',  now())
             WHEN 'monthly' THEN date_trunc('month', now())
             ELSE NULL
           END AS from_ts
  ),
  base AS (
    SELECT rb.user_id AS uid,
           p.display_name AS dname,
           p.avatar_url AS avatar,
           rb.total_xp AS txp,
           rb.level AS lvl,
           COALESCE(MAX(hs.current_streak), 0) AS streak
    FROM reward_balance rb
    JOIN user_profile p ON p.user_id = rb.user_id
    LEFT JOIN habit_streak hs ON hs.user_id = rb.user_id
    WHERE COALESCE(p.show_on_leaderboard, true)
    GROUP BY rb.user_id, p.display_name, p.avatar_url, rb.total_xp, rb.level
  ),
  scored AS (
    SELECT b.*,
           CASE
             WHEN w.from_ts IS NULL THEN b.txp
             ELSE COALESCE((
               SELECT SUM(rt.amount)::INTEGER
               FROM reward_transaction rt
               WHERE rt.user_id = b.uid
                 AND lower(rt.currency) = 'xp'
                 AND rt.amount > 0
                 AND rt.created_at >= w.from_ts
             ), 0)
           END AS gained
    FROM base b CROSS JOIN win w
  ),
  ranked AS (
    SELECT s.*,
           ROW_NUMBER() OVER (
             ORDER BY CASE lower(COALESCE(sort_by, 'xp'))
                        WHEN 'streak' THEN s.streak
                        WHEN 'level'  THEN s.lvl
                        ELSE s.gained
                      END DESC,
                      s.txp DESC,
                      s.uid
           )::INTEGER AS rnk
    FROM scored s
  )
  SELECT r.uid, r.dname, r.avatar, r.txp, r.streak, r.lvl, r.rnk, r.gained
  FROM ranked r
  ORDER BY r.rnk
  LIMIT LEAST(GREATEST(COALESCE(result_limit, 100), 1), 1000);
$fn$;

COMMENT ON FUNCTION get_leaderboard_by_time(TEXT, TEXT, INTEGER) IS
'RECONSTRUCTED from social-service.ts getLeaderboardByTime(). Row shape mirrors
mv_leaderboard; xp_gained is windowed xp from reward_transaction, or total_xp for
all_time. Unknown time_filter degrades to all_time.';


-- =============================================
-- 10. search_leaderboard_user  [RECONSTRUCTED]
--
-- PROVENANCE: src/lib/services/social-service.ts searchLeaderboardUser(). Calls
--   rpc('search_leaderboard_user', { search_query, sort_by }) and maps the same shape
--   as get_leaderboard_by_time minus xp_gained. No limit argument is passed.
--
-- INFERRED BEHAVIOUR: rank is computed over the whole leaderboard first and only then
-- filtered by name, so a matched user reports their real standing rather than their
-- position within the search results. Any other reading would make the returned rank
-- meaningless. Same population, ordering and wildcard-escaping rules as
-- get_leaderboard_by_time and search_users. Blank query returns no rows.
--
-- AMBIGUITY: the caller passes no limit, so one had to be chosen. Capped at 20, the
-- same ceiling searchUsers() uses, on the reasoning that this feeds a search box.
-- =============================================
CREATE OR REPLACE FUNCTION search_leaderboard_user(
  search_query TEXT,
  sort_by TEXT DEFAULT 'xp'
)
RETURNS TABLE (
  user_id UUID,
  display_name VARCHAR(100),
  avatar_url TEXT,
  total_xp INTEGER,
  current_streak INTEGER,
  level INTEGER,
  rank INTEGER
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $fn$
  WITH q AS (
    SELECT '%' || replace(replace(replace(btrim(search_query), '\', '\\'), '%', '\%'), '_', '\_') || '%' AS pat,
           btrim(search_query) AS raw
  ),
  base AS (
    SELECT rb.user_id AS uid,
           p.display_name AS dname,
           p.username AS uname,
           p.avatar_url AS avatar,
           rb.total_xp AS txp,
           rb.level AS lvl,
           COALESCE(MAX(hs.current_streak), 0) AS streak
    FROM reward_balance rb
    JOIN user_profile p ON p.user_id = rb.user_id
    LEFT JOIN habit_streak hs ON hs.user_id = rb.user_id
    WHERE COALESCE(p.show_on_leaderboard, true)
    GROUP BY rb.user_id, p.display_name, p.username, p.avatar_url, rb.total_xp, rb.level
  ),
  ranked AS (
    SELECT b.*,
           ROW_NUMBER() OVER (
             ORDER BY CASE lower(COALESCE(sort_by, 'xp'))
                        WHEN 'streak' THEN b.streak
                        WHEN 'level'  THEN b.lvl
                        ELSE b.txp
                      END DESC,
                      b.txp DESC,
                      b.uid
           )::INTEGER AS rnk
    FROM base b
  )
  SELECT r.uid, r.dname, r.avatar, r.txp, r.streak, r.lvl, r.rnk
  FROM ranked r
  CROSS JOIN q
  WHERE q.raw <> ''
    AND (r.dname ILIKE q.pat OR r.uname ILIKE q.pat)
  ORDER BY r.rnk
  LIMIT 20;
$fn$;

COMMENT ON FUNCTION search_leaderboard_user(TEXT, TEXT) IS
'RECONSTRUCTED from social-service.ts searchLeaderboardUser(). Ranks the full
leaderboard, then filters by name, so rank is the user''s true standing.';


-- =============================================
-- 11. check_rank_milestone  [RECONSTRUCTED - see the caveat, this one is partial]
--
-- PROVENANCE: src/lib/services/social-service.ts checkRankMilestone() calls
--   rpc('check_rank_milestone', { p_user_id, p_rank, p_leaderboard_type }) and reads
--   `data?.[0] || null`, so this is a row set of at most one row shaped
--   { milestone_type, is_new }. src/app/api/leaderboard/route.ts then does
--   `milestone: milestone?.is_new ? milestone : null`, so is_new alone decides whether
--   the UI celebrates.
--
-- INFERRED BEHAVIOUR: milestone_type is the tightest top-N band the rank falls in.
-- Ranks past 100 produce no row, which the caller already handles as null.
--
-- CAVEAT - is_new is hardcoded false, and that is a real functional gap.
--   Deciding whether a milestone is new requires remembering the ones already
--   awarded. The only table the codebase names for that is rank_milestones
--   (queried by getUserRankMilestones) and it does not exist in the v4 schema - v4
--   dropped both it and leaderboard_snapshot. Returning true would re-fire the
--   celebration on every single leaderboard page load, so false is the conservative
--   choice: the band is reported, nothing is ever flagged as newly reached.
--   p_user_id and p_leaderboard_type are accepted to satisfy the call signature but
--   cannot influence the result until that table exists.
-- =============================================
CREATE OR REPLACE FUNCTION check_rank_milestone(
  p_user_id UUID,
  p_rank INTEGER,
  p_leaderboard_type TEXT DEFAULT 'global'
)
RETURNS TABLE (
  milestone_type TEXT,
  is_new BOOLEAN
)
LANGUAGE sql
IMMUTABLE
SET search_path = public, pg_temp
AS $fn$
  SELECT m.band, false
  FROM (
    SELECT CASE
             WHEN p_rank IS NULL OR p_rank < 1 THEN NULL
             WHEN p_rank = 1   THEN 'top_1'
             WHEN p_rank <= 3  THEN 'top_3'
             WHEN p_rank <= 10 THEN 'top_10'
             WHEN p_rank <= 50 THEN 'top_50'
             WHEN p_rank <= 100 THEN 'top_100'
             ELSE NULL
           END AS band
  ) m
  WHERE m.band IS NOT NULL;
$fn$;

COMMENT ON FUNCTION check_rank_milestone(UUID, INTEGER, TEXT) IS
'RECONSTRUCTED (PARTIAL) from social-service.ts checkRankMilestone(). Reports the
top-N band for a rank. is_new is always false because the rank_milestones table the
codebase expects does not exist in v4; without it, true would re-fire on every load.';


-- =============================================
-- 12. check_plan_limit  [RECONSTRUCTED]
--
-- PROVENANCE: src/lib/services/plan-service.ts, two call sites -
--   checkHabitLimit()        -> p_limit_type 'max_habits'
--   checkFocusSessionLimit() -> p_limit_type 'max_focus_sessions_daily'
--   Both pass { p_user_id, p_limit_type, p_current_count } and cast the result
--   directly to LimitCheckResult, i.e. a single object, so this returns jsonb:
--   { allowed, limit, current, plan, upgrade_required }.
--   The caller counts the rows itself and passes the count in, so this function does
--   no counting - it only resolves the plan's ceiling and compares.
--
-- INFERRED BEHAVIOUR, and the one thing that would have silently broken:
--   subscription_plan.limits in v4 is keyed { "habits", "focus_sessions" }, but the
--   app asks for 'max_habits' and 'max_focus_sessions_daily'. A naive lookup returns
--   null for every plan and every check passes. So the limit name is resolved via an
--   alias map, preferring an exact key hit when a plan happens to define one.
--   -1 means unlimited, following get_user_plan and the caller's own fallback.
--
-- AMBIGUITY, conservative reading taken: a limit type no plan defines at all
-- (max_friends and max_journal_entries_monthly are absent from every seeded plan)
-- resolves to unlimited rather than blocked. Blocking on an unconfigured key would
-- disable those features outright, which is the more damaging failure of the two.
-- =============================================
CREATE OR REPLACE FUNCTION check_plan_limit(
  p_user_id UUID,
  p_limit_type TEXT,
  p_current_count INTEGER DEFAULT 0
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SET search_path = public, pg_temp
AS $fn$
DECLARE
  v_plan    VARCHAR(50);
  v_limits  JSONB;
  v_key     TEXT;
  v_limit   INTEGER;
  v_current INTEGER := GREATEST(COALESCE(p_current_count, 0), 0);
  v_allowed BOOLEAN;
BEGIN
  SELECT gp.plan_key, gp.limits
  INTO v_plan, v_limits
  FROM get_user_plan(p_user_id) gp;

  v_plan   := COALESCE(v_plan, 'free');
  v_limits := COALESCE(v_limits, '{}'::JSONB);

  -- v4 renamed the limit keys; map the app's names onto them.
  v_key := CASE p_limit_type
             WHEN 'max_habits'                   THEN 'habits'
             WHEN 'max_focus_sessions_daily'     THEN 'focus_sessions'
             WHEN 'max_friends'                  THEN 'friends'
             WHEN 'max_journal_entries_monthly'  THEN 'journal_entries'
             ELSE p_limit_type
           END;

  -- An exact key on the plan wins over the alias.
  IF v_limits ? p_limit_type THEN
    v_key := p_limit_type;
  END IF;

  v_limit := NULLIF(v_limits->>v_key, '')::INTEGER;

  IF v_limit IS NULL THEN
    v_limit := -1;   -- not configured for this plan => unlimited
  END IF;

  v_allowed := (v_limit = -1) OR (v_current < v_limit);

  RETURN jsonb_build_object(
    'allowed',          v_allowed,
    'limit',            v_limit,
    'current',          v_current,
    'plan',             v_plan,
    'upgrade_required', NOT v_allowed
  );
END;
$fn$;

COMMENT ON FUNCTION check_plan_limit(UUID, TEXT, INTEGER) IS
'RECONSTRUCTED from plan-service.ts. Resolves the caller''s limit name against
subscription_plan.limits (v4 renamed the keys, so an alias map is required) and
compares it to the count the caller supplies. -1 means unlimited.';


-- =============================================
-- 13. increment_monthly_usage  [RECONSTRUCTED - see the caveat]
--
-- PROVENANCE: src/lib/services/plan-service.ts incrementUsage() calls
--   rpc('increment_monthly_usage', { p_user_id, p_field, p_amount: 1 }) and reads the
--   result as a bare number. p_field is typed in the caller as exactly
--   'focus_sessions_count' | 'journal_entries_created'.
--
-- CAVEAT - there is nothing to increment. v4 has no monthly usage counter table; the
--   sibling method getMonthlyUsage() in that same service says so outright ("V2:
--   Calculate from actual tables instead of RPC") and derives both numbers from
--   focus_session and journal_entry. The counter is a projection of those rows, and
--   those rows are inserted by the caller's own flow before this is called.
--   So this function stores nothing and p_amount is accepted but ignored. What it
--   returns is the freshly recomputed month-to-date count for the requested field,
--   which is a truthful answer to "what is the counter now" and stays consistent with
--   getMonthlyUsage(). An unknown p_field raises rather than returning a wrong number.
-- =============================================
CREATE OR REPLACE FUNCTION increment_monthly_usage(
  p_user_id UUID,
  p_field TEXT,
  p_amount INTEGER DEFAULT 1
)
RETURNS INTEGER
LANGUAGE plpgsql
STABLE
SET search_path = public, pg_temp
AS $fn$
DECLARE
  v_month_start DATE := date_trunc('month', CURRENT_DATE)::DATE;
  v_count INTEGER;
BEGIN
  IF p_field = 'focus_sessions_count' THEN
    SELECT COUNT(*)::INTEGER INTO v_count
    FROM focus_session fs
    WHERE fs.user_id = p_user_id
      AND fs.started_at >= v_month_start;

  ELSIF p_field = 'journal_entries_created' THEN
    SELECT COUNT(*)::INTEGER INTO v_count
    FROM journal_entry je
    WHERE je.user_id = p_user_id
      AND je.entry_date >= v_month_start;

  ELSE
    RAISE EXCEPTION 'increment_monthly_usage: unknown field %', p_field
      USING HINT = 'Expected focus_sessions_count or journal_entries_created';
  END IF;

  RETURN COALESCE(v_count, 0);
END;
$fn$;

COMMENT ON FUNCTION increment_monthly_usage(UUID, TEXT, INTEGER) IS
'RECONSTRUCTED (DERIVED) from plan-service.ts incrementUsage(). v4 keeps no usage
counter table, so nothing is stored and p_amount is ignored; returns the recomputed
month-to-date count from focus_session / journal_entry, matching getMonthlyUsage().';


-- =============================================
-- 14. increment_coupon_usage  [RECONSTRUCTED]
--
-- PROVENANCE: src/app/api/billing/create-order/route.ts calls
--   rpc('increment_coupon_usage', { coupon_id }) - note the bare argument name, not
--   the p_ prefix used elsewhere - immediately after inserting the payment_order, and
--   ignores the return. The surrounding comment says "Increment global usage count",
--   distinguishing it from the per-user coupon_usage row the route inserts separately.
--
-- INFERRED BEHAVIOUR: bump coupon.uses_count, the only global counter on that table.
-- The UPDATE is atomic, so concurrent redemptions cannot lose a count.
-- SECURITY DEFINER because this is a global billing counter; the app should not need
-- direct UPDATE on coupon for it.
--
-- Deliberately does NOT enforce max_uses. The route checks coupon validity before
-- calling, and silently refusing to count a redemption here would make the counter
-- disagree with the coupon_usage rows.
-- =============================================
CREATE OR REPLACE FUNCTION increment_coupon_usage(coupon_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $fn$
BEGIN
  UPDATE coupon c
  SET uses_count = COALESCE(c.uses_count, 0) + 1,
      updated_at = now()
  WHERE c.id = increment_coupon_usage.coupon_id;
END;
$fn$;

COMMENT ON FUNCTION increment_coupon_usage(UUID) IS
'RECONSTRUCTED from api/billing/create-order. Atomically bumps coupon.uses_count.
Does not enforce max_uses - the route validates before calling.';


-- =============================================
-- 15. generate_share_code  [RECONSTRUCTED]
--
-- PROVENANCE: src/lib/services/profile-service.ts generateShareCard() calls
--   rpc('generate_share_code') with no arguments and does
--   `codeData || Math.random().toString(36).substring(2, 12)`.
--
-- INFERRED BEHAVIOUR: that fallback is the specification. It yields 10 characters of
-- base36, lowercase, so this returns exactly that - 10 chars from [0-9a-z].
--
-- Uniqueness is not checked here. The table that would hold these, profile_shares,
-- does not exist in the v4 schema, so there is nothing to check against; the caller's
-- insert into it fails regardless of this function. Flagged, not worked around.
-- =============================================
CREATE OR REPLACE FUNCTION generate_share_code()
RETURNS TEXT
LANGUAGE plpgsql
VOLATILE
SET search_path = public, pg_temp
AS $fn$
DECLARE
  v_alphabet CONSTANT TEXT := '0123456789abcdefghijklmnopqrstuvwxyz';
  v_code TEXT := '';
BEGIN
  FOR i IN 1..10 LOOP
    v_code := v_code || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::INTEGER, 1);
  END LOOP;
  RETURN v_code;
END;
$fn$;

COMMENT ON FUNCTION generate_share_code() IS
'RECONSTRUCTED from profile-service.ts generateShareCard(). 10 lowercase base36
characters, matching the JS fallback it replaces. No uniqueness check - the
profile_shares table it would check against does not exist in v4.';


-- =============================================
-- 16. activate_boost  [RECONSTRUCTED - see the caveat, this one does not persist]
--
-- PROVENANCE: src/lib/services/shop-service.ts activateBoost() calls
--   rpc('activate_boost', { p_user_id, p_boost_type, p_duration_hours, p_item_id })
--   and returns the result as ServiceResult<{ boost_id, expires_at }>, a single
--   object, so this returns jsonb. p_boost_type is the BoostType union
--   'xp_boost' | 'coin_boost' | 'perfect_day_shield'; p_duration_hours defaults to 24
--   at the call site; p_item_id is optional and arrives as NULL when omitted.
--
-- CAVEAT - this records nothing, and that is a gap worth knowing about.
--   v4 has no boost table. There is no user_boost, no expiry column on
--   user_inventory, and no CREATE TABLE for one anywhere in migrations-v3 or -v4.
--   Nothing in src/ ever reads active boost state back, so the value returned here
--   is never consulted again. Writing the activation into audit_log was considered
--   and rejected: the admin panel reads that table in five places and would show
--   user boost events as security audit entries.
--   Consequence: boosts confer no actual effect. That is already true independently
--   of this function - the only path that reaches it, useConsumable(), gates on
--   `item.type === 'boost'` and `item.config`, and v4's shop_item table has neither a
--   type nor a config column, so the branch is unreachable. This function exists so
--   the RPC resolves instead of throwing "function does not exist".
--   Making boosts real needs a user_boost table; that is a schema decision, not a
--   function fix, so it is not made here.
-- =============================================
CREATE OR REPLACE FUNCTION activate_boost(
  p_user_id UUID,
  p_boost_type TEXT,
  p_duration_hours INTEGER DEFAULT 24,
  p_item_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
VOLATILE
SET search_path = public, pg_temp
AS $fn$
DECLARE
  v_hours   INTEGER := LEAST(GREATEST(COALESCE(p_duration_hours, 24), 1), 24 * 365);
  v_expires TIMESTAMPTZ;
BEGIN
  IF p_boost_type IS NULL
     OR p_boost_type NOT IN ('xp_boost', 'coin_boost', 'perfect_day_shield') THEN
    RAISE EXCEPTION 'activate_boost: unknown boost type %', p_boost_type
      USING HINT = 'Expected xp_boost, coin_boost or perfect_day_shield';
  END IF;

  v_expires := now() + make_interval(hours => v_hours);

  RETURN jsonb_build_object(
    'boost_id',   gen_random_uuid(),
    'expires_at', v_expires,
    'boost_type', p_boost_type,
    'item_id',    p_item_id,
    'persisted',  false
  );
END;
$fn$;

COMMENT ON FUNCTION activate_boost(UUID, TEXT, INTEGER, UUID) IS
'RECONSTRUCTED (NON-PERSISTENT) from shop-service.ts activateBoost(). v4 has no boost
storage, so this validates the boost type and returns a boost_id plus computed
expires_at without recording anything - note persisted:false in the payload. Boosts
have no effect until a user_boost table exists.';


-- =============================================
-- GRANTS
--
-- The app connects as dhos_app. Without these every call above fails with
-- "permission denied for function". Full signatures, so a future overload cannot
-- pick up a grant by accident.
-- =============================================
GRANT EXECUTE ON FUNCTION get_user_badges(UUID)                                TO dhos_app;
GRANT EXECUTE ON FUNCTION has_two_factor_enabled(UUID)                         TO dhos_app;
GRANT EXECUTE ON FUNCTION log_two_factor_event(UUID, VARCHAR, INET, TEXT, BOOLEAN, JSONB) TO dhos_app;
GRANT EXECUTE ON FUNCTION sync_streak_from_completions(UUID, UUID)             TO dhos_app;
GRANT EXECUTE ON FUNCTION search_users(UUID, TEXT, INTEGER)                    TO dhos_app;
GRANT EXECUTE ON FUNCTION get_friend_streak(UUID, UUID)                        TO dhos_app;
GRANT EXECUTE ON FUNCTION get_friend_streaks_batch(UUID, UUID[])               TO dhos_app;
GRANT EXECUTE ON FUNCTION get_journal_stats(UUID)                              TO dhos_app;
GRANT EXECUTE ON FUNCTION get_leaderboard_by_time(TEXT, TEXT, INTEGER)         TO dhos_app;
GRANT EXECUTE ON FUNCTION search_leaderboard_user(TEXT, TEXT)                  TO dhos_app;
GRANT EXECUTE ON FUNCTION check_rank_milestone(UUID, INTEGER, TEXT)            TO dhos_app;
GRANT EXECUTE ON FUNCTION check_plan_limit(UUID, TEXT, INTEGER)                TO dhos_app;
GRANT EXECUTE ON FUNCTION increment_monthly_usage(UUID, TEXT, INTEGER)         TO dhos_app;
GRANT EXECUTE ON FUNCTION increment_coupon_usage(UUID)                         TO dhos_app;
GRANT EXECUTE ON FUNCTION generate_share_code()                                TO dhos_app;
GRANT EXECUTE ON FUNCTION activate_boost(UUID, TEXT, INTEGER, UUID)            TO dhos_app;

COMMIT;
