-- =============================================
-- Daily Habit OS - DROP ALL TABLES
-- ⚠️ WARNING: This will DELETE ALL DATA!
-- Run this ONLY for fresh database setup
-- Version: 3.0.0
-- Date: January 10, 2026
-- =============================================

-- =============================================
-- DROP TRIGGER ON AUTH.USERS
-- =============================================
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- =============================================
-- DROP ALL FUNCTIONS
-- =============================================
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;
DROP FUNCTION IF EXISTS add_reward CASCADE;
DROP FUNCTION IF EXISTS update_habit_streak CASCADE;
DROP FUNCTION IF EXISTS complete_habit CASCADE;
DROP FUNCTION IF EXISTS award_achievement CASCADE;
DROP FUNCTION IF EXISTS is_admin CASCADE;
DROP FUNCTION IF EXISTS get_user_plan CASCADE;
DROP FUNCTION IF EXISTS calculate_level CASCADE;
DROP FUNCTION IF EXISTS update_user_level CASCADE;
DROP FUNCTION IF EXISTS handle_new_user CASCADE;
DROP FUNCTION IF EXISTS check_featured_badge_limit CASCADE;
DROP FUNCTION IF EXISTS set_featured_badges CASCADE;
DROP FUNCTION IF EXISTS get_user_badges CASCADE;
DROP FUNCTION IF EXISTS check_rate_limit CASCADE;
DROP FUNCTION IF EXISTS cleanup_rate_limits CASCADE;
DROP FUNCTION IF EXISTS cleanup_old_api_logs CASCADE;
DROP FUNCTION IF EXISTS get_all_tables CASCADE;
DROP FUNCTION IF EXISTS get_table_stats CASCADE;
DROP FUNCTION IF EXISTS update_habit_stats CASCADE;
DROP FUNCTION IF EXISTS increment_feature_votes CASCADE;
DROP FUNCTION IF EXISTS update_api_key_last_used CASCADE;
DROP FUNCTION IF EXISTS generate_unsubscribe_token CASCADE;

-- =============================================
-- DROP ALL VIEWS
-- =============================================
DROP VIEW IF EXISTS api_logs_summary CASCADE;

-- =============================================
-- DROP ALL TABLES (in dependency order)
-- =============================================

-- API Keys
DROP TABLE IF EXISTS api_key_usage_log CASCADE;
DROP TABLE IF EXISTS api_key CASCADE;

-- Support & Status
DROP TABLE IF EXISTS status_maintenance CASCADE;
DROP TABLE IF EXISTS status_incident_service CASCADE;
DROP TABLE IF EXISTS status_incident_update CASCADE;
DROP TABLE IF EXISTS status_incident CASCADE;
DROP TABLE IF EXISTS status_check CASCADE;
DROP TABLE IF EXISTS status_service CASCADE;
DROP TABLE IF EXISTS cron_job_log CASCADE;
DROP TABLE IF EXISTS cron_job CASCADE;
DROP TABLE IF EXISTS contact_submission CASCADE;
DROP TABLE IF EXISTS feature_vote CASCADE;
DROP TABLE IF EXISTS feature_request CASCADE;

-- Marketing
DROP TABLE IF EXISTS tracking_code CASCADE;
DROP TABLE IF EXISTS newsletter_send_log CASCADE;
DROP TABLE IF EXISTS newsletter_campaign CASCADE;
DROP TABLE IF EXISTS newsletter_subscriber CASCADE;
DROP TABLE IF EXISTS campaign CASCADE;
DROP TABLE IF EXISTS coupon_usage CASCADE;
DROP TABLE IF EXISTS coupon CASCADE;
DROP TABLE IF EXISTS announcement_dismissal CASCADE;
DROP TABLE IF EXISTS announcement CASCADE;

-- Audit
DROP TABLE IF EXISTS rate_limit_bucket CASCADE;
DROP TABLE IF EXISTS security_audit_log CASCADE;
DROP TABLE IF EXISTS api_logs CASCADE;
DROP TABLE IF EXISTS deletion_request CASCADE;
DROP TABLE IF EXISTS audit_log CASCADE;

-- Admin
DROP TABLE IF EXISTS admin_saved_segment CASCADE;
DROP TABLE IF EXISTS user_custom_tag CASCADE;
DROP TABLE IF EXISTS custom_tag CASCADE;
DROP TABLE IF EXISTS system_setting CASCADE;
DROP TABLE IF EXISTS system_config CASCADE;
DROP TABLE IF EXISTS feature_flag CASCADE;
DROP TABLE IF EXISTS user_admin_role CASCADE;
DROP TABLE IF EXISTS admin_role CASCADE;

-- Notifications
DROP TABLE IF EXISTS email_template CASCADE;
DROP TABLE IF EXISTS user_notification_setting CASCADE;
DROP TABLE IF EXISTS notification_log CASCADE;
DROP TABLE IF EXISTS notification_queue CASCADE;
DROP TABLE IF EXISTS notification_template CASCADE;
DROP TABLE IF EXISTS push_subscription CASCADE;
DROP TABLE IF EXISTS notification CASCADE;

-- Billing
DROP TABLE IF EXISTS payment_transaction CASCADE;
DROP TABLE IF EXISTS payment_order CASCADE;
DROP TABLE IF EXISTS subscription_history CASCADE;
DROP TABLE IF EXISTS user_subscription CASCADE;
DROP TABLE IF EXISTS subscription_plan CASCADE;

-- Social
DROP TABLE IF EXISTS leaderboard_snapshot CASCADE;
DROP TABLE IF EXISTS friendship CASCADE;

-- Shop
DROP TABLE IF EXISTS shop_transaction CASCADE;
DROP TABLE IF EXISTS user_inventory CASCADE;
DROP TABLE IF EXISTS shop_item CASCADE;

-- Journal
DROP TABLE IF EXISTS journal_entry CASCADE;

-- Focus
DROP TABLE IF EXISTS focus_session CASCADE;

-- Habits
DROP TABLE IF EXISTS habit_streak CASCADE;
DROP TABLE IF EXISTS habit_completion CASCADE;
DROP TABLE IF EXISTS habit CASCADE;

-- Rewards
DROP TABLE IF EXISTS user_achievement CASCADE;
DROP TABLE IF EXISTS achievement_definition CASCADE;
DROP TABLE IF EXISTS reward_transaction CASCADE;
DROP TABLE IF EXISTS reward_balance CASCADE;

-- Identity (must be last due to FK dependencies)
DROP TABLE IF EXISTS user_setting CASCADE;
DROP TABLE IF EXISTS user_profile CASCADE;
DROP TABLE IF EXISTS "user" CASCADE;

-- Legacy tables (from V1/V2 if any remain)
DROP TABLE IF EXISTS rate_limits CASCADE;
DROP TABLE IF EXISTS habit_template CASCADE;
DROP TABLE IF EXISTS streak_freeze CASCADE;
DROP TABLE IF EXISTS ad_placement CASCADE;
DROP TABLE IF EXISTS ad_impression CASCADE;
DROP TABLE IF EXISTS challenge CASCADE;
DROP TABLE IF EXISTS user_challenge CASCADE;
DROP TABLE IF EXISTS analytics_event CASCADE;

-- =============================================
-- VERIFY: Should return empty
-- =============================================
SELECT tablename FROM pg_tables WHERE schemaname = 'public';
