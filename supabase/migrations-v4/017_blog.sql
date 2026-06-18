-- =============================================
-- Daily Habit OS - Database Schema V4
-- Migration: 017_blog.sql
-- Domain: Blog (category, post, revision, comment, view, like)
-- =============================================

CREATE TABLE blog_category (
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

CREATE TABLE blog_post (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(255) UNIQUE NOT NULL,
  title VARCHAR(255) NOT NULL,
  excerpt TEXT,
  content TEXT NOT NULL,
  content_html TEXT,
  featured_image TEXT,
  featured_image_alt VARCHAR(255),
  og_image TEXT, og_title VARCHAR(100), og_description VARCHAR(300),
  twitter_image TEXT, twitter_title VARCHAR(100), twitter_description VARCHAR(300),
  meta_title VARCHAR(70), meta_description VARCHAR(160), meta_keywords TEXT[],
  canonical_url TEXT, focus_keyword VARCHAR(100),
  noindex BOOLEAN DEFAULT false, nofollow BOOLEAN DEFAULT false,
  category_id UUID REFERENCES blog_category(id) ON DELETE SET NULL,
  tags TEXT[] DEFAULT '{}',
  author_id UUID REFERENCES "user"(id) ON DELETE SET NULL,
  author_name VARCHAR(100),
  author_avatar TEXT,
  status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft','published','scheduled','archived')),
  published_at TIMESTAMPTZ,
  scheduled_at TIMESTAMPTZ,
  view_count INTEGER DEFAULT 0,
  read_time INTEGER DEFAULT 5,
  like_count INTEGER DEFAULT 0,
  comment_count INTEGER DEFAULT 0,
  share_count INTEGER DEFAULT 0,
  is_featured BOOLEAN DEFAULT false,
  allow_comments BOOLEAN DEFAULT true,
  show_toc BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE blog_post_revision (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES blog_post(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  revision_number INTEGER NOT NULL,
  editor_id UUID REFERENCES "user"(id) ON DELETE SET NULL,
  change_summary TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE blog_comment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES blog_post(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES blog_comment(id) ON DELETE CASCADE,
  user_id UUID REFERENCES "user"(id) ON DELETE SET NULL,
  guest_name VARCHAR(100),
  guest_email VARCHAR(255),
  content TEXT NOT NULL,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending','approved','spam','deleted')),
  is_pinned BOOLEAN DEFAULT false,
  like_count INTEGER DEFAULT 0,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE blog_post_view (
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

CREATE TABLE blog_post_like (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES blog_post(id) ON DELETE CASCADE,
  user_id UUID REFERENCES "user"(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(post_id, user_id)
);

-- Indexes
CREATE INDEX idx_blog_category_slug ON blog_category(slug);
CREATE INDEX idx_blog_post_slug ON blog_post(slug);
CREATE INDEX idx_blog_post_published ON blog_post(published_at DESC) WHERE status = 'published';
CREATE INDEX idx_blog_post_category ON blog_post(category_id);
CREATE INDEX idx_blog_post_featured ON blog_post(is_featured) WHERE is_featured = true AND status = 'published';
CREATE INDEX idx_blog_post_tags ON blog_post USING GIN(tags);
CREATE INDEX idx_blog_post_scheduled ON blog_post(scheduled_at) WHERE status = 'scheduled' AND scheduled_at IS NOT NULL;
CREATE INDEX idx_blog_comment_post ON blog_comment(post_id);
CREATE INDEX idx_blog_view_post ON blog_post_view(post_id);

-- RLS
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

-- Functions
CREATE OR REPLACE FUNCTION increment_blog_view(p_post_id UUID, p_session_id VARCHAR DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM blog_post_view WHERE post_id = p_post_id AND session_id = p_session_id
      AND viewed_at > NOW() - INTERVAL '1 day'
  ) THEN
    INSERT INTO blog_post_view (post_id, session_id) VALUES (p_post_id, p_session_id);
    UPDATE blog_post SET view_count = view_count + 1 WHERE id = p_post_id;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION update_category_post_count()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP IN ('INSERT','UPDATE') THEN
    UPDATE blog_category SET post_count = (SELECT COUNT(*) FROM blog_post WHERE category_id = NEW.category_id AND status = 'published') WHERE id = NEW.category_id;
  END IF;
  IF TG_OP IN ('DELETE','UPDATE') THEN
    UPDATE blog_category SET post_count = (SELECT COUNT(*) FROM blog_post WHERE category_id = OLD.category_id AND status = 'published') WHERE id = OLD.category_id;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER trigger_update_category_post_count
  AFTER INSERT OR UPDATE OR DELETE ON blog_post
  FOR EACH ROW EXECUTE FUNCTION update_category_post_count();

CREATE OR REPLACE FUNCTION publish_scheduled_posts()
RETURNS INTEGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE published_count INTEGER := 0;
BEGIN
  UPDATE blog_post SET status = 'published', published_at = NOW(), updated_at = NOW()
  WHERE status = 'scheduled' AND scheduled_at <= NOW() AND scheduled_at IS NOT NULL;
  GET DIAGNOSTICS published_count = ROW_COUNT;
  RETURN published_count;
END;
$$;

CREATE TRIGGER trigger_blog_post_updated_at BEFORE UPDATE ON blog_post
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE blog_post IS 'Blog posts with SEO + scheduling';
