-- =============================================
-- 006: Journal Domain
-- journal_entry
-- =============================================

-- Journal Entry
CREATE TABLE journal_entry (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  entry_date DATE NOT NULL,
  
  -- Content
  title VARCHAR(200),
  content TEXT NOT NULL,
  
  -- Mood tracking
  mood VARCHAR(20) CHECK (mood IN ('great', 'good', 'okay', 'bad', 'terrible')),
  mood_score INTEGER CHECK (mood_score >= 1 AND mood_score <= 5),
  
  -- Tags
  tags TEXT[],
  
  -- Metadata
  is_private BOOLEAN DEFAULT true,
  word_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  
  -- Constraints
  CONSTRAINT unique_entry_per_day UNIQUE (user_id, entry_date)
);

-- Indexes
CREATE INDEX idx_journal_entry_user_id ON journal_entry(user_id);
CREATE INDEX idx_journal_entry_date ON journal_entry(user_id, entry_date DESC);
CREATE INDEX idx_journal_entry_mood ON journal_entry(user_id, mood);
CREATE INDEX idx_journal_entry_tags ON journal_entry USING GIN(tags);

-- RLS
ALTER TABLE journal_entry ENABLE ROW LEVEL SECURITY;

CREATE POLICY "journal_own" ON journal_entry FOR ALL USING (user_id = auth.uid());
