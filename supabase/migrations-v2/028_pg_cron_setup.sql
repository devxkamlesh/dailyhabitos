-- Enable pg_net extension for HTTP requests
CREATE EXTENSION IF NOT EXISTS pg_net;

-- ============================================
-- IMPORTANT: Update URLs to your domain
-- Production: https://dailyhabitos.online
-- ============================================

-- ============================================
-- CRON JOB 1: Reset Daily Streaks (Daily at midnight UTC)
-- ============================================
SELECT cron.schedule(
  'reset-daily-streaks',
  '0 0 * * *',
  $$
  SELECT net.http_post(
    url := 'https://dailyhabitos.online/api/cron/reset-streaks',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer dhOS_cr0n_s3cr3t_X7kM9pL2qR4tV6wY8zA1bC3dE5fG"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);

-- ============================================
-- CRON JOB 2: Send Reminder Notifications (8am UTC)
-- ============================================
SELECT cron.schedule(
  'send-reminders-morning',
  '0 8 * * *',
  $$
  SELECT net.http_post(
    url := 'https://dailyhabitos.online/api/cron/send-reminders',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer dhOS_cr0n_s3cr3t_X7kM9pL2qR4tV6wY8zA1bC3dE5fG"}'::jsonb,
    body := '{"time": "morning"}'::jsonb
  );
  $$
);

-- ============================================
-- CRON JOB 3: Send Reminder Notifications (12pm UTC)
-- ============================================
SELECT cron.schedule(
  'send-reminders-noon',
  '0 12 * * *',
  $$
  SELECT net.http_post(
    url := 'https://dailyhabitos.online/api/cron/send-reminders',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer dhOS_cr0n_s3cr3t_X7kM9pL2qR4tV6wY8zA1bC3dE5fG"}'::jsonb,
    body := '{"time": "noon"}'::jsonb
  );
  $$
);

-- ============================================
-- CRON JOB 4: Send Reminder Notifications (6pm UTC)
-- ============================================
SELECT cron.schedule(
  'send-reminders-evening',
  '0 18 * * *',
  $$
  SELECT net.http_post(
    url := 'https://dailyhabitos.online/api/cron/send-reminders',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer dhOS_cr0n_s3cr3t_X7kM9pL2qR4tV6wY8zA1bC3dE5fG"}'::jsonb,
    body := '{"time": "evening"}'::jsonb
  );
  $$
);

-- ============================================
-- CRON JOB 5: Process Subscriptions (Daily at 1am UTC)
-- ============================================
SELECT cron.schedule(
  'process-subscriptions',
  '0 1 * * *',
  $$
  SELECT net.http_post(
    url := 'https://dailyhabitos.online/api/cron/process-subscriptions',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer dhOS_cr0n_s3cr3t_X7kM9pL2qR4tV6wY8zA1bC3dE5fG"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);

-- ============================================
-- CRON JOB 6: Clean Old API Logs (Weekly on Sunday at 3am UTC)
-- ============================================
SELECT cron.schedule(
  'clean-old-logs',
  '0 3 * * 0',
  $$
  DELETE FROM api_logs WHERE created_at < NOW() - INTERVAL '30 days';
  $$
);

-- ============================================
-- CRON JOB 7: Calculate Weekly Stats (Monday at midnight UTC)
-- ============================================
SELECT cron.schedule(
  'weekly-stats',
  '0 0 * * 1',
  $$
  SELECT net.http_post(
    url := 'https://dailyhabitos.online/api/cron/weekly-stats',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer dhOS_cr0n_s3cr3t_X7kM9pL2qR4tV6wY8zA1bC3dE5fG"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);

-- ============================================
-- CRON JOB 8: Award Daily Login Bonus (Daily at 11:59pm UTC)
-- ============================================
SELECT cron.schedule(
  'daily-login-bonus',
  '59 23 * * *',
  $$
  SELECT net.http_post(
    url := 'https://dailyhabitos.online/api/cron/daily-bonus',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer dhOS_cr0n_s3cr3t_X7kM9pL2qR4tV6wY8zA1bC3dE5fG"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);

-- ============================================
-- HELPFUL QUERIES
-- ============================================

-- View all scheduled jobs:
-- SELECT jobid, jobname, schedule, command FROM cron.job;

-- View job execution history:
-- SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 20;

-- Unschedule a job:
-- SELECT cron.unschedule('job-name');

-- ============================================
-- NOTES
-- ============================================
-- 1. All times are in UTC
-- 2. pg_cron only runs when Supabase project is active
-- 3. Add CRON_SECRET to Vercel environment variables
-- 4. After domain setup, update existing cron jobs in Supabase SQL Editor:
--    SELECT cron.unschedule('job-name');
--    Then re-run the schedule commands above
