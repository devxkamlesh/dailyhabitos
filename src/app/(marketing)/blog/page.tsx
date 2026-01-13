import Link from 'next/link'
import type { Metadata } from 'next'
import { Calendar, TrendingUp, ArrowRight, Clock } from 'lucide-react'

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

const blogPosts = [
  {
    slug: 'daily-habit-tracker-guide',
    title: 'How to Build a Daily Habit Tracker That Actually Works in 2026',
    description: 'Discover science-backed strategies for creating a daily habit tracker system. Learn why most habit tracker apps fail and how to build habits that stick.',
    category: 'Habit Building',
    readTime: '8 min read',
    date: 'January 2, 2026',
    icon: Calendar,
    featured: true,
  },
  {
    slug: 'monthly-habit-tracker-guide',
    title: 'The Ultimate Guide to Monthly Habit Tracking in 2026',
    description: 'Master monthly habit tracking with bullet journal methods, digital templates, and proven strategies for tracking 30 days of habits effectively.',
    category: 'Productivity',
    readTime: '10 min read',
    date: 'January 1, 2026',
    icon: TrendingUp,
    featured: false,
  },
]

export default function BlogPage() {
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

        <div className="flex flex-wrap justify-center gap-3 mb-12">
          {['All', 'Habit Building', 'Productivity', 'Goal Setting', 'Journaling'].map((cat) => (
            <button key={cat} className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${cat === 'All' ? 'bg-primary text-white' : 'bg-surface text-foreground hover:bg-surface-secondary'}`}>
              {cat}
            </button>
          ))}
        </div>

        {/* Featured Post */}
        <div className="mb-16">
          <Link href={`/blog/${blogPosts[0].slug}`} className="group block bg-surface rounded-3xl overflow-hidden hover:shadow-xl transition-shadow">
            <div className="grid md:grid-cols-2 gap-0">
              <div className="aspect-video md:aspect-auto bg-gradient-to-br from-primary/20 to-accent-purple/20 flex items-center justify-center p-12">
                <Calendar size={120} className="text-primary opacity-40" />
              </div>
              <div className="p-8 md:p-12 flex flex-col justify-center">
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-xs font-medium text-primary bg-primary/10 px-3 py-1 rounded-full">Featured</span>
                  <span className="text-xs font-medium text-foreground-muted bg-surface-secondary px-3 py-1 rounded-full">{blogPosts[0].category}</span>
                </div>
                <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4 group-hover:text-primary transition-colors">
                  {blogPosts[0].title}
                </h2>
                <p className="text-foreground-muted mb-6">{blogPosts[0].description}</p>
                <div className="flex items-center gap-4 text-sm text-foreground-muted">
                  <span className="flex items-center gap-1"><Clock size={14} /> {blogPosts[0].readTime}</span>
                  <span>{blogPosts[0].date}</span>
                </div>
              </div>
            </div>
          </Link>
        </div>

        {/* All Posts */}
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {blogPosts.map((post) => (
            <Link key={post.slug} href={`/blog/${post.slug}`} className="group block bg-surface rounded-2xl overflow-hidden hover:shadow-lg transition-shadow">
              <div className="aspect-video bg-gradient-to-br from-primary/20 to-accent-purple/20 flex items-center justify-center">
                <post.icon size={48} className="text-primary opacity-60" />
              </div>
              <div className="p-6">
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-1 rounded-full">{post.category}</span>
                  <span className="text-xs text-foreground-muted">{post.readTime}</span>
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2 group-hover:text-primary transition-colors line-clamp-2">{post.title}</h3>
                <p className="text-sm text-foreground-muted line-clamp-3 mb-4">{post.description}</p>
                <span className="text-xs text-foreground-muted">{post.date}</span>
              </div>
            </Link>
          ))}
        </div>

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
