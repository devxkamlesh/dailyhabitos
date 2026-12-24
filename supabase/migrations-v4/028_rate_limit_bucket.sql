-- =============================================
-- 028_rate_limit_bucket.sql
--
-- v4 dropped this table because rate limiting was going to move to the edge. It
-- never did: src/lib/middleware/rate-limit.ts still stores its buckets here, and
-- without the table every request fell back to a per-process counter. On serverless
-- hosting each instance has its own, so login and signup limits barely applied.
--
-- Columns match what rate-limit.ts reads and writes, not the older v3 table.
-- =============================================

CREATE TABLE IF NOT EXISTS rate_limit_bucket (
  key TEXT PRIMARY KEY,
  tokens INTEGER NOT NULL,
  max_tokens INTEGER NOT NULL,
  refill_rate INTEGER NOT NULL,
  refill_interval_seconds INTEGER NOT NULL,
  last_refill TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_bucket_expires ON rate_limit_bucket(expires_at);

-- No policies: only the app's own role, which bypasses RLS, may touch it.
ALTER TABLE rate_limit_bucket ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE rate_limit_bucket IS 'Token buckets for src/lib/middleware/rate-limit.ts';
