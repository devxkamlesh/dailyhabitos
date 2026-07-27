-- =============================================
-- Daily Habit OS - Database Schema V4
-- Migration: 023_interview_prep.sql
-- Domain: Interview Prep (spaced-repetition study tracker)
--
-- Runs AFTER 022_grants.sql, so this file repeats the grants for its own tables
-- rather than relying on 022 having set ALTER DEFAULT PRIVILEGES. Belt and
-- braces: on a database where 022 ran under a different owner role, the default
-- privileges would not apply and every query here would fail with 42501.
--
-- Roadmap content (22 modules, 300+ topics) is static and lives in
-- src/content/, not in the database. Only per-user state is stored here, keyed
-- by the content topic id ("javascript/closure"), which is treated as stable
-- forever: renaming a content slug is a data migration, not a content edit.
-- =============================================

-- ---------------------------------------------
-- Self-assessed confidence per topic
-- ---------------------------------------------
CREATE TABLE interview_topic_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  topic_id VARCHAR(120) NOT NULL,
  module_slug VARCHAR(60) NOT NULL,
  status VARCHAR(12) NOT NULL DEFAULT 'not_started'
    CHECK (status IN ('not_started','learning','confident','mastered')),
  is_deleted BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  -- One row per topic per user, so the API can upsert on this pair instead of
  -- doing a read-then-write that races against a second device.
  CONSTRAINT interview_topic_progress_user_topic_key UNIQUE (user_id, topic_id)
);

CREATE INDEX idx_interview_topic_progress_user_id ON interview_topic_progress(user_id);
CREATE INDEX idx_interview_topic_progress_user_module
  ON interview_topic_progress(user_id, module_slug) WHERE is_deleted = false;

ALTER TABLE interview_topic_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "interview_topic_progress_own" ON interview_topic_progress
  FOR ALL USING (user_id = auth.uid());

CREATE TRIGGER trigger_interview_topic_progress_updated_at
  BEFORE UPDATE ON interview_topic_progress
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE interview_topic_progress IS 'Self-assessed confidence per interview topic (not_started -> mastered)';
COMMENT ON COLUMN interview_topic_progress.topic_id IS 'Content id from src/content, format "<module_slug>/<topic_slug>"';

-- ---------------------------------------------
-- FSRS scheduling state (one card per topic)
-- ---------------------------------------------
-- Columns are named after the ts-fsrs Card fields on purpose, so the scheduler
-- converts only Date <-> timestamptz and never renames a field. Renaming is
-- where scheduling bugs hide.
CREATE TABLE interview_card (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  topic_id VARCHAR(120) NOT NULL,
  module_slug VARCHAR(60) NOT NULL,
  due TIMESTAMPTZ NOT NULL,
  stability DOUBLE PRECISION NOT NULL DEFAULT 0,
  difficulty DOUBLE PRECISION NOT NULL DEFAULT 0,
  elapsed_days DOUBLE PRECISION NOT NULL DEFAULT 0,
  scheduled_days DOUBLE PRECISION NOT NULL DEFAULT 0,
  learning_steps INTEGER NOT NULL DEFAULT 0,
  reps INTEGER NOT NULL DEFAULT 0 CHECK (reps >= 0),
  lapses INTEGER NOT NULL DEFAULT 0 CHECK (lapses >= 0),
  -- ts-fsrs State: 0 New, 1 Learning, 2 Review, 3 Relearning
  state SMALLINT NOT NULL DEFAULT 0 CHECK (state BETWEEN 0 AND 3),
  last_review TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  CONSTRAINT interview_card_user_topic_key UNIQUE (user_id, topic_id)
);

CREATE INDEX idx_interview_card_user_id ON interview_card(user_id);
-- The hot path: "what is due for this user right now", ordered most overdue first.
CREATE INDEX idx_interview_card_user_due ON interview_card(user_id, due);

ALTER TABLE interview_card ENABLE ROW LEVEL SECURITY;
CREATE POLICY "interview_card_own" ON interview_card
  FOR ALL USING (user_id = auth.uid());

CREATE TRIGGER trigger_interview_card_updated_at
  BEFORE UPDATE ON interview_card
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE interview_card IS 'FSRS scheduling state per interview topic; column names mirror ts-fsrs Card fields';

-- ---------------------------------------------
-- Review history (append-only)
-- ---------------------------------------------
-- Stores the card as it was BEFORE each review, which makes the history
-- replayable: given these rows alone every card can be rebuilt, so a lost or
-- corrupted interview_card row is recoverable rather than a silent loss of
-- learning history. Nothing here is ever updated, hence no updated_at trigger.
CREATE TABLE interview_review_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  topic_id VARCHAR(120) NOT NULL,
  module_slug VARCHAR(60) NOT NULL,
  -- ts-fsrs Rating: 1 Again, 2 Hard, 3 Good, 4 Easy (0 Manual is not used)
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 4),
  reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  state SMALLINT NOT NULL CHECK (state BETWEEN 0 AND 3),
  due TIMESTAMPTZ NOT NULL,
  stability DOUBLE PRECISION NOT NULL DEFAULT 0,
  difficulty DOUBLE PRECISION NOT NULL DEFAULT 0,
  elapsed_days DOUBLE PRECISION NOT NULL DEFAULT 0,
  scheduled_days DOUBLE PRECISION NOT NULL DEFAULT 0,
  duration_ms INTEGER NOT NULL DEFAULT 0 CHECK (duration_ms >= 0 AND duration_ms <= 600000),
  source VARCHAR(10) NOT NULL DEFAULT 'review'
    CHECK (source IN ('review','mock','manual')),
  xp_earned INTEGER NOT NULL DEFAULT 0 CHECK (xp_earned >= 0),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX idx_interview_review_log_user_reviewed
  ON interview_review_log(user_id, reviewed_at DESC);
CREATE INDEX idx_interview_review_log_user_topic
  ON interview_review_log(user_id, topic_id);

ALTER TABLE interview_review_log ENABLE ROW LEVEL SECURITY;
-- Deliberately narrower than the usual "<table>_own FOR ALL" policy: an
-- append-only log should not be rewritable by the client that produced it.
-- Server code uses the service role and bypasses RLS, so this protects the
-- direct-from-browser path.
CREATE POLICY "interview_review_log_select_own" ON interview_review_log
  FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "interview_review_log_insert_own" ON interview_review_log
  FOR INSERT WITH CHECK (user_id = auth.uid());

COMMENT ON TABLE interview_review_log IS 'Append-only FSRS review history; records card state before each review';

-- ---------------------------------------------
-- Mock interview rounds
-- ---------------------------------------------
CREATE TABLE interview_mock_run (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  -- Empty array means the round drew from the whole roadmap.
  module_slugs TEXT[] NOT NULL DEFAULT '{}',
  question_count INTEGER NOT NULL DEFAULT 0 CHECK (question_count >= 0 AND question_count <= 200),
  budget_ms INTEGER NOT NULL DEFAULT 0 CHECK (budget_ms >= 0),
  -- [{ topic_id, score (0-3 or null when unanswered), duration_ms }]
  questions JSONB NOT NULL DEFAULT '[]',
  score_percent SMALLINT CHECK (score_percent BETWEEN 0 AND 100),
  abandoned BOOLEAN NOT NULL DEFAULT false,
  is_deleted BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX idx_interview_mock_run_user_started
  ON interview_mock_run(user_id, started_at DESC) WHERE is_deleted = false;

ALTER TABLE interview_mock_run ENABLE ROW LEVEL SECURITY;
CREATE POLICY "interview_mock_run_own" ON interview_mock_run
  FOR ALL USING (user_id = auth.uid());

CREATE TRIGGER trigger_interview_mock_run_updated_at
  BEFORE UPDATE ON interview_mock_run
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE interview_mock_run IS 'Timed mock interview rounds with per-question self-scores';

-- ---------------------------------------------
-- Grants (see header)
-- ---------------------------------------------
GRANT ALL ON interview_topic_progress TO anon, authenticated, service_role;
GRANT ALL ON interview_card           TO anon, authenticated, service_role;
GRANT ALL ON interview_review_log     TO anon, authenticated, service_role;
GRANT ALL ON interview_mock_run       TO anon, authenticated, service_role;
