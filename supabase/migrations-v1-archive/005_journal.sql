-- =============================================
-- 005: Journal System
-- Daily journal entries with mood tracking
-- =============================================

CREATE TABLE daily_journal (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  
  -- Mood tracking
  mood VARCHAR(20) CHECK (mood IN ('great', 'good', 'okay', 'bad', 'terrible')),
  energy_level INTEGER CHECK (energy_level BETWEEN 1 AND 5),
  
  -- Journal content
  reflection TEXT,
  gratitude TEXT,
  wins TEXT,
  challenges TEXT,
  tomorrow_goals TEXT,
  
  -- Metadata
  word_count INTEGER DEFAULT 0,
  is_private BOOLEAN DEFAULT true,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(user_id, date)
);

-- Indexes
CREATE INDEX idx_journal_user_date ON daily_journal(user_id, date DESC);
CREATE INDEX idx_journal_mood ON daily_journal(user_id, mood);
CREATE INDEX idx_journal_created ON daily_journal(created_at DESC);

-- Auto-update word count trigger
CREATE OR REPLACE FUNCTION update_journal_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  NEW.word_count = (
    COALESCE(array_length(regexp_split_to_array(COALESCE(NEW.reflection, ''), '\s+'), 1), 0) +
    COALESCE(array_length(regexp_split_to_array(COALESCE(NEW.gratitude, ''), '\s+'), 1), 0) +
    COALESCE(array_length(regexp_split_to_array(COALESCE(NEW.wins, ''), '\s+'), 1), 0) +
    COALESCE(array_length(regexp_split_to_array(COALESCE(NEW.challenges, ''), '\s+'), 1), 0) +
    COALESCE(array_length(regexp_split_to_array(COALESCE(NEW.tomorrow_goals, ''), '\s+'), 1), 0)
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_journal_updated_at
  BEFORE UPDATE ON daily_journal FOR EACH ROW EXECUTE FUNCTION update_journal_updated_at();

CREATE TRIGGER trigger_journal_word_count
  BEFORE INSERT ON daily_journal FOR EACH ROW EXECUTE FUNCTION update_journal_updated_at();

-- RLS
ALTER TABLE daily_journal ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own journal" ON daily_journal FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own journal" ON daily_journal FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own journal" ON daily_journal FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own journal" ON daily_journal FOR DELETE USING (auth.uid() = user_id);

-- Get journal stats function
CREATE OR REPLACE FUNCTION get_journal_stats(p_user_id UUID)
RETURNS JSON AS $$
DECLARE result JSON;
BEGIN
  SELECT json_build_object(
    'total_entries', COUNT(*),
    'total_words', COALESCE(SUM(word_count), 0),
    'mood_distribution', (
      SELECT json_object_agg(mood, count)
      FROM (SELECT mood, COUNT(*) as count FROM daily_journal WHERE user_id = p_user_id AND mood IS NOT NULL GROUP BY mood) AS moods
    ),
    'entries_this_month', (
      SELECT COUNT(*) FROM daily_journal WHERE user_id = p_user_id AND date >= DATE_TRUNC('month', CURRENT_DATE)
    )
  ) INTO result FROM daily_journal WHERE user_id = p_user_id;
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
