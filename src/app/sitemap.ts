import { MetadataRoute } from 'next'

const SITE_URL = 'https://dailyhabitos.online'

export default function sitemap(): MetadataRoute.Sitemap {
  const currentDate = new Date().toISOString()

  // Static marketing pages
  const staticPages = [
    { url: '', priority: 1.0, changeFrequency: 'daily' as const },
    { url: '/features', priority: 0.9, changeFrequency: 'weekly' as const },
    { url: '/features/habits', priority: 0.8, changeFrequency: 'weekly' as const },
    { url: '/features/goals', priority: 0.8, changeFrequency: 'weekly' as const },
    { url: '/pricing', priority: 0.9, changeFrequency: 'weekly' as const },
    { url: '/about', priority: 0.7, changeFrequency: 'monthly' as const },
    { url: '/contact', priority: 0.6, changeFrequency: 'monthly' as const },
    { url: '/community', priority: 0.7, changeFrequency: 'weekly' as const },
    { url: '/blog', priority: 0.8, changeFrequency: 'daily' as const },
    { url: '/changelog', priority: 0.6, changeFrequency: 'weekly' as const },
    { url: '/roadmap', priority: 0.6, changeFrequency: 'weekly' as const },
    { url: '/docs', priority: 0.7, changeFrequency: 'weekly' as const },
    { url: '/help', priority: 0.7, changeFrequency: 'weekly' as const },
    { url: '/status', priority: 0.5, changeFrequency: 'hourly' as const },
    { url: '/careers', priority: 0.5, changeFrequency: 'weekly' as const },
    { url: '/press', priority: 0.6, changeFrequency: 'monthly' as const },
    // Legal pages
    { url: '/privacy', priority: 0.4, changeFrequency: 'monthly' as const },
    { url: '/terms', priority: 0.4, changeFrequency: 'monthly' as const },
    { url: '/cookies', priority: 0.3, changeFrequency: 'monthly' as const },
    { url: '/gdpr', priority: 0.3, changeFrequency: 'monthly' as const },
    { url: '/licenses', priority: 0.2, changeFrequency: 'yearly' as const },
    // Auth pages (lower priority)
    { url: '/login', priority: 0.5, changeFrequency: 'monthly' as const },
    { url: '/signup', priority: 0.6, changeFrequency: 'monthly' as const },
  ]

  // Blog posts
  const blogPosts = [
    { slug: 'daily-habit-tracker-guide', date: '2026-01-02' },
    { slug: 'monthly-habit-tracker-guide', date: '2026-01-01' },
  ]

  const staticSitemap = staticPages.map((page) => ({
    url: `${SITE_URL}${page.url}`,
    lastModified: currentDate,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }))

  const blogSitemap = blogPosts.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: post.date,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }))

  return [...staticSitemap, ...blogSitemap]
}
