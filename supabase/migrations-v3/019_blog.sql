-- ============================================
-- 019: Blog System
-- Complete blog management with categories, tags, SEO
-- ============================================

-- Blog Categories
CREATE TABLE IF NOT EXISTS blog_category (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(100) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  icon VARCHAR(50),
  color VARCHAR(20),
  sort_order INTEGER DEFAULT 0,
  post_count INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Blog Posts
CREATE TABLE IF NOT EXISTS blog_post (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(255) UNIQUE NOT NULL,
  title VARCHAR(255) NOT NULL,
  excerpt TEXT,
  content TEXT NOT NULL,
  content_html TEXT,
  
  -- Media
  featured_image TEXT,
  featured_image_alt VARCHAR(255),
  
  -- SEO - Open Graph
  og_image TEXT,
  og_title VARCHAR(100),
  og_description VARCHAR(300),
  
  -- SEO - Twitter Card
  twitter_image TEXT,
  twitter_title VARCHAR(100),
  twitter_description VARCHAR(300),
  
  -- SEO - Meta
  meta_title VARCHAR(70),
  meta_description VARCHAR(160),
  meta_keywords TEXT[],
  canonical_url TEXT,
  focus_keyword VARCHAR(100),
  noindex BOOLEAN DEFAULT false,
  nofollow BOOLEAN DEFAULT false,

  -- Categorization
  category_id UUID REFERENCES blog_category(id) ON DELETE SET NULL,
  tags TEXT[] DEFAULT '{}',
  
  -- Author
  author_id UUID REFERENCES "user"(id) ON DELETE SET NULL,
  author_name VARCHAR(100),
  author_avatar TEXT,
  
  -- Status
  status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'scheduled', 'archived')),
  published_at TIMESTAMPTZ,
  scheduled_at TIMESTAMPTZ,
  
  -- Engagement
  view_count INTEGER DEFAULT 0,
  read_time INTEGER DEFAULT 5,
  like_count INTEGER DEFAULT 0,
  comment_count INTEGER DEFAULT 0,
  share_count INTEGER DEFAULT 0,
  
  -- Settings
  is_featured BOOLEAN DEFAULT false,
  allow_comments BOOLEAN DEFAULT true,
  show_toc BOOLEAN DEFAULT true,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Blog Post Revisions
CREATE TABLE IF NOT EXISTS blog_post_revision (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES blog_post(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  revision_number INTEGER NOT NULL,
  editor_id UUID REFERENCES "user"(id) ON DELETE SET NULL,
  change_summary TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Blog Comments
CREATE TABLE IF NOT EXISTS blog_comment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES blog_post(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES blog_comment(id) ON DELETE CASCADE,
  user_id UUID REFERENCES "user"(id) ON DELETE SET NULL,
  guest_name VARCHAR(100),
  guest_email VARCHAR(255),
  content TEXT NOT NULL,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'spam', 'deleted')),
  is_pinned BOOLEAN DEFAULT false,
  like_count INTEGER DEFAULT 0,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Blog Post Views
CREATE TABLE IF NOT EXISTS blog_post_view (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES blog_post(id) ON DELETE CASCADE,
  user_id UUID REFERENCES "user"(id) ON DELETE SET NULL,
  session_id VARCHAR(100),
  ip_address INET,
  user_agent TEXT,
  referrer TEXT,
  country VARCHAR(2),
  viewed_at TIMESTAMPTZ DEFAULT NOW()
);

-- Blog Post Likes
CREATE TABLE IF NOT EXISTS blog_post_like (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES blog_post(id) ON DELETE CASCADE,
  user_id UUID REFERENCES "user"(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(post_id, user_id)
);

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX IF NOT EXISTS idx_blog_category_slug ON blog_category(slug);
CREATE INDEX IF NOT EXISTS idx_blog_category_active ON blog_category(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_blog_post_slug ON blog_post(slug);
CREATE INDEX IF NOT EXISTS idx_blog_post_status ON blog_post(status);
CREATE INDEX IF NOT EXISTS idx_blog_post_published ON blog_post(published_at DESC) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_blog_post_category ON blog_post(category_id);
CREATE INDEX IF NOT EXISTS idx_blog_post_author ON blog_post(author_id);
CREATE INDEX IF NOT EXISTS idx_blog_post_featured ON blog_post(is_featured) WHERE is_featured = true AND status = 'published';
CREATE INDEX IF NOT EXISTS idx_blog_post_tags ON blog_post USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_blog_post_scheduled ON blog_post(scheduled_at) WHERE status = 'scheduled' AND scheduled_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_blog_comment_post ON blog_comment(post_id);
CREATE INDEX IF NOT EXISTS idx_blog_comment_parent ON blog_comment(parent_id);
CREATE INDEX IF NOT EXISTS idx_blog_comment_status ON blog_comment(status);
CREATE INDEX IF NOT EXISTS idx_blog_view_post ON blog_post_view(post_id);
CREATE INDEX IF NOT EXISTS idx_blog_view_date ON blog_post_view(viewed_at DESC);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================
ALTER TABLE blog_category ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_post ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_post_revision ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_comment ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_post_view ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_post_like ENABLE ROW LEVEL SECURITY;

CREATE POLICY "blog_category_public_read" ON blog_category FOR SELECT USING (is_active = true);
CREATE POLICY "blog_post_public_read" ON blog_post FOR SELECT USING (status = 'published');
CREATE POLICY "blog_comment_public_read" ON blog_comment FOR SELECT USING (status = 'approved');
CREATE POLICY "blog_comment_user_insert" ON blog_comment FOR INSERT WITH CHECK (user_id = auth.uid() OR user_id IS NULL);
CREATE POLICY "blog_like_user_all" ON blog_post_like FOR ALL USING (user_id = auth.uid());
CREATE POLICY "blog_view_insert" ON blog_post_view FOR INSERT WITH CHECK (true);

-- ============================================
-- FUNCTIONS
-- ============================================

-- Function to increment view count
CREATE OR REPLACE FUNCTION increment_blog_view(p_post_id UUID, p_session_id VARCHAR DEFAULT NULL)
RETURNS void AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM blog_post_view 
    WHERE post_id = p_post_id 
    AND session_id = p_session_id 
    AND viewed_at > NOW() - INTERVAL '1 day'
  ) THEN
    INSERT INTO blog_post_view (post_id, session_id) VALUES (p_post_id, p_session_id);
    UPDATE blog_post SET view_count = view_count + 1 WHERE id = p_post_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update category post count
CREATE OR REPLACE FUNCTION update_category_post_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    UPDATE blog_category SET post_count = (
      SELECT COUNT(*) FROM blog_post WHERE category_id = NEW.category_id AND status = 'published'
    ) WHERE id = NEW.category_id;
  END IF;
  
  IF TG_OP = 'DELETE' OR TG_OP = 'UPDATE' THEN
    UPDATE blog_category SET post_count = (
      SELECT COUNT(*) FROM blog_post WHERE category_id = OLD.category_id AND status = 'published'
    ) WHERE id = OLD.category_id;
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_category_post_count
  AFTER INSERT OR UPDATE OR DELETE ON blog_post
  FOR EACH ROW EXECUTE FUNCTION update_category_post_count();

-- Function to calculate read time
CREATE OR REPLACE FUNCTION calculate_read_time(content TEXT)
RETURNS INTEGER AS $$
DECLARE
  word_count INTEGER;
  words_per_minute INTEGER := 200;
BEGIN
  word_count := array_length(regexp_split_to_array(content, '\s+'), 1);
  RETURN GREATEST(1, CEIL(word_count::FLOAT / words_per_minute));
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-calculate read time
CREATE OR REPLACE FUNCTION auto_calculate_read_time()
RETURNS TRIGGER AS $$
BEGIN
  NEW.read_time := calculate_read_time(NEW.content);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_auto_read_time
  BEFORE INSERT OR UPDATE OF content ON blog_post
  FOR EACH ROW EXECUTE FUNCTION auto_calculate_read_time();

-- Function to publish scheduled posts (call via cron)
CREATE OR REPLACE FUNCTION publish_scheduled_posts()
RETURNS INTEGER AS $$
DECLARE
  published_count INTEGER := 0;
BEGIN
  UPDATE blog_post
  SET 
    status = 'published',
    published_at = NOW(),
    updated_at = NOW()
  WHERE 
    status = 'scheduled' 
    AND scheduled_at <= NOW()
    AND scheduled_at IS NOT NULL;
  
  GET DIAGNOSTICS published_count = ROW_COUNT;
  RETURN published_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get sitemap data
CREATE OR REPLACE FUNCTION get_blog_sitemap()
RETURNS TABLE (
  slug VARCHAR,
  updated_at TIMESTAMPTZ,
  priority NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    bp.slug,
    bp.updated_at,
    CASE WHEN bp.is_featured THEN 0.9 ELSE 0.7 END as priority
  FROM blog_post bp
  WHERE bp.status = 'published'
  ORDER BY bp.published_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- SEED DATA
-- ============================================
INSERT INTO blog_category (slug, name, description, icon, color, sort_order) VALUES
  ('habit-building', 'Habit Building', 'Tips and strategies for building lasting habits', '🎯', 'primary', 1),
  ('productivity', 'Productivity', 'Boost your productivity and get more done', '⚡', 'amber', 2),
  ('goal-setting', 'Goal Setting', 'Set and achieve meaningful goals', '🏆', 'emerald', 3),
  ('mindfulness', 'Mindfulness', 'Meditation, journaling, and mental wellness', '🧘', 'cyan', 4),
  ('health-fitness', 'Health & Fitness', 'Physical health and exercise habits', '💪', 'rose', 5),
  ('tutorials', 'Tutorials', 'How to use Habitos effectively', '📚', 'purple', 6),
  ('success-stories', 'Success Stories', 'Real stories from our community', '⭐', 'yellow', 7),
  ('news', 'News & Updates', 'Product updates and announcements', '📢', 'blue', 8)
ON CONFLICT (slug) DO NOTHING;


-- ============================================
-- OPTIONAL: SUPABASE PG_CRON SETUP
-- ============================================
-- If using Supabase pg_cron instead of Vercel cron,
-- run this AFTER enabling pg_cron extension in Supabase Dashboard:
-- Dashboard > Database > Extensions > Search "pg_cron" > Enable
--
-- Then run this command:
-- SELECT cron.schedule('publish-scheduled-posts', '* * * * *', 'SELECT publish_scheduled_posts()');
--
-- To check scheduled jobs:
-- SELECT * FROM cron.job;
--
-- To remove the job:
-- SELECT cron.unschedule('publish-scheduled-posts');
-- ============================================
