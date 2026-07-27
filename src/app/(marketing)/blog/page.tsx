import Link from 'next/link'
import type { Metadata } from 'next'
import { Calendar, TrendingUp, ArrowRight, Clock, FileText, Eye, Heart } from 'lucide-react'
import { getServiceClient } from '@/lib/db/server'

/**
 * Rendered per request, not at build time.
 *
 * This page used to prerender statically because reading Supabase over HTTPS worked
 * from any build machine. The self-hosted PostgreSQL is not reachable from CI, and
 * the adapter reports a failed query as `{ data: null, error }` rather than throwing
 * — so `posts || []` would quietly bake a permanent "No posts yet" page into the
 * build. Rendering on demand means a database problem shows up as a request that
 * failed, not as a blog that is silently empty until the next deploy.
 */
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Habit Tracking Blog 2026 | Tips, Guides & Best Practices',
  description: 'Learn how to build better habits in 2026 with expert guides on daily habit tracking, goal setting, journaling, focus techniques, and productivity tips.',
  keywords: ['habit tracker blog', 'habit building tips 2026', 'daily habit tracker guide', 'goal setting tips', 'productivity blog', 'habit tracker tips', 'how to build habits', 'habit tracking guide'],
  openGraph: {
    title: 'Habit Tracking Blog 2026 | Habitos',
    description: 'Expert guides on building better habits, setting goals, journaling, and staying focused in 2026.',
    type: 'website',
    images: [{ url: '/og-blog.png', width: 1200, height: 630, alt: 'Habitos Blog' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Habit Tracking Blog 2026 | Habitos',
    description: 'Expert guides on building better habits in 2026.',
    images: ['/twitter-blog.png'],
  },
  alternates: {
    canonical: 'https://dailyhabitos.online/blog',
    types: {
      'application/rss+xml': 'https://dailyhabitos.online/feed.xml',
      'application/atom+xml': 'https://dailyhabitos.online/atom.xml',
    },
  },
}

interface BlogPost {
  id: string
  slug: string
  title: string
  excerpt: string
  featured_image: string | null
  status: string
  published_at: string | null
  read_time: number
  view_count: number
  like_count: number
  is_featured: boolean
  created_at: string
  blog_category: {
    id: string
    slug: string
    name: string
    icon: string
    color: string
  } | null
}

interface Category {
  id: string
  slug: string
  name: string
  icon: string
  post_count: number
}

async function getBlogData() {
  // Public page, no session to resolve, so this skips the cookie lookup.
  const supabase = getServiceClient()

  // Fetch published posts
  const { data: posts } = await supabase
    .from('blog_post')
    .select(`
      id, slug, title, excerpt, featured_image,
      status, published_at, read_time, view_count, like_count,
      is_featured, created_at,
      blog_category (id, slug, name, icon, color)
    `)
    .eq('status', 'published')
    .order('is_featured', { ascending: false })
    .order('published_at', { ascending: false })
    .limit(20)

  // Fetch categories with post counts
  const { data: categories } = await supabase
    .from('blog_category')
    .select('id, slug, name, icon')
    .order('sort_order')

  // Transform the data to match our types
  const transformedPosts = (posts || []).map(post => ({
    ...post,
    blog_category: Array.isArray(post.blog_category) ? post.blog_category[0] || null : post.blog_category,
  })) as BlogPost[]

  return {
    posts: transformedPosts,
    categories: (categories || []) as Category[],
  }
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export default async function BlogPage() {
  const { posts, categories } = await getBlogData()
  const featuredPost = posts.find(p => p.is_featured) || posts[0]
  const otherPosts = posts.filter(p => p.id !== featuredPost?.id)

  return (
    <main className="min-h-screen bg-background py-24 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h1 className="text-4xl sm:text-5xl font-bold text-foreground tracking-tight mb-6">
            Habit Tracking Blog
          </h1>
          <p className="text-xl text-foreground-muted max-w-2xl mx-auto">
            Expert guides, tips, and insights to help you build better habits, achieve your goals, and stay focused in 2026.
          </p>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap justify-center gap-3 mb-12">
          <Link 
            href="/blog" 
            className="px-4 py-2 rounded-full text-sm font-medium bg-primary text-white"
          >
            All
          </Link>
          {categories.map((cat) => (
            <Link 
              key={cat.id} 
              href={`/blog?category=${cat.slug}`}
              className="px-4 py-2 rounded-full text-sm font-medium bg-surface text-foreground hover:bg-surface-secondary transition-colors"
            >
              {cat.icon} {cat.name}
            </Link>
          ))}
        </div>

        {posts.length === 0 ? (
          <div className="text-center py-20">
            <FileText className="h-16 w-16 text-foreground-muted mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-foreground mb-2">No posts yet</h2>
            <p className="text-foreground-muted">Check back soon for new content!</p>
          </div>
        ) : (
          <>
            {/* Featured Post */}
            {featuredPost && (
              <div className="mb-16">
                <Link href={`/blog/${featuredPost.slug}`} className="group block bg-surface rounded-3xl overflow-hidden hover:shadow-xl transition-shadow">
                  <div className="grid md:grid-cols-2 gap-0">
                    <div className="aspect-video md:aspect-auto bg-gradient-to-br from-primary/20 to-accent-purple/20 flex items-center justify-center p-12">
                      {featuredPost.featured_image ? (
                        <img 
                          src={featuredPost.featured_image} 
                          alt={featuredPost.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Calendar size={120} className="text-primary opacity-40" />
                      )}
                    </div>
                    <div className="p-8 md:p-12 flex flex-col justify-center">
                      <div className="flex items-center gap-3 mb-4">
                        <span className="text-xs font-medium text-primary bg-primary/10 px-3 py-1 rounded-full">Featured</span>
                        {featuredPost.blog_category && (
                          <span className="text-xs font-medium text-foreground-muted bg-surface-secondary px-3 py-1 rounded-full">
                            {featuredPost.blog_category.icon} {featuredPost.blog_category.name}
                          </span>
                        )}
                      </div>
                      <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4 group-hover:text-primary transition-colors">
                        {featuredPost.title}
                      </h2>
                      <p className="text-foreground-muted mb-6 line-clamp-3">{featuredPost.excerpt}</p>
                      <div className="flex items-center gap-4 text-sm text-foreground-muted">
                        <span className="flex items-center gap-1"><Clock size={14} /> {featuredPost.read_time} min read</span>
                        <span className="flex items-center gap-1"><Eye size={14} /> {featuredPost.view_count}</span>
                        <span>{formatDate(featuredPost.published_at)}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              </div>
            )}

            {/* All Posts Grid */}
            {otherPosts.length > 0 && (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                {otherPosts.map((post) => (
                  <Link key={post.id} href={`/blog/${post.slug}`} className="group block bg-surface rounded-2xl overflow-hidden hover:shadow-lg transition-shadow">
                    <div className="aspect-video bg-gradient-to-br from-primary/20 to-accent-purple/20 flex items-center justify-center">
                      {post.featured_image ? (
                        <img 
                          src={post.featured_image} 
                          alt={post.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <FileText size={48} className="text-primary opacity-60" />
                      )}
                    </div>
                    <div className="p-6">
                      <div className="flex items-center gap-3 mb-3">
                        {post.blog_category && (
                          <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-1 rounded-full">
                            {post.blog_category.icon} {post.blog_category.name}
                          </span>
                        )}
                        <span className="text-xs text-foreground-muted">{post.read_time} min</span>
                      </div>
                      <h3 className="text-lg font-semibold text-foreground mb-2 group-hover:text-primary transition-colors line-clamp-2">
                        {post.title}
                      </h3>
                      <p className="text-sm text-foreground-muted line-clamp-3 mb-4">{post.excerpt}</p>
                      <div className="flex items-center justify-between text-xs text-foreground-muted">
                        <span>{formatDate(post.published_at)}</span>
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1"><Eye size={12} /> {post.view_count}</span>
                          <span className="flex items-center gap-1"><Heart size={12} /> {post.like_count}</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}

        {/* Newsletter CTA */}
        <div className="mt-24 bg-surface rounded-3xl p-8 md:p-12 text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
            Get Habit Building Tips in Your Inbox
          </h2>
          <p className="text-foreground-muted mb-8 max-w-xl mx-auto">
            Join our newsletter for weekly tips on habits, goals, journaling, and productivity.
          </p>
          <Link href="/#newsletter" className="inline-flex items-center gap-2 px-8 py-4 bg-primary text-white font-semibold rounded-full hover:bg-primary-hover transition-colors">
            Subscribe to Newsletter <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    </main>
  )
}
