import { MetadataRoute } from 'next'
import { getArticles } from '@/lib/blog'
import { SITE_URL } from '@/lib/site'

// A new post is in it at once, and the database is not there while the site is being built.
export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const currentDate = new Date().toISOString()

  // Static marketing pages
  const staticPages = [
    { url: '', priority: 1.0, changeFrequency: 'daily' as const },
    { url: '/features', priority: 0.9, changeFrequency: 'weekly' as const },
    { url: '/features/habits', priority: 0.8, changeFrequency: 'weekly' as const },
    { url: '/about', priority: 0.7, changeFrequency: 'monthly' as const },
    { url: '/contact', priority: 0.6, changeFrequency: 'monthly' as const },
    { url: '/blog', priority: 0.8, changeFrequency: 'daily' as const },
    { url: '/changelog', priority: 0.6, changeFrequency: 'weekly' as const },
    { url: '/roadmap', priority: 0.6, changeFrequency: 'weekly' as const },
    { url: '/tools/habit-tracker-printable', priority: 0.8, changeFrequency: 'monthly' as const },
    { url: '/help', priority: 0.7, changeFrequency: 'weekly' as const },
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

  const staticSitemap = staticPages.map((page) => ({
    url: `${SITE_URL}${page.url}`,
    lastModified: currentDate,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }))

  const blogSitemap = (await getArticles()).map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: post.updated,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }))

  return [...staticSitemap, ...blogSitemap]
}
