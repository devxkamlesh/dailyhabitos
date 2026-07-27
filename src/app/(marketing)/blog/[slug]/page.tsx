import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Calendar, Clock, Eye, ArrowLeft, Tag, Share2, Heart, ChevronRight } from 'lucide-react'
import { getServiceClient } from '@/lib/db/server'

// Markdown to HTML (simple implementation)
function markdownToHtml(markdown: string): string {
  let html = markdown
    // Headers
    .replace(/^### (.*$)/gim, '<h3 class="text-xl font-bold text-foreground mt-8 mb-4">$1</h3>')
    .replace(/^## (.*$)/gim, '<h2 class="text-2xl font-bold text-foreground mt-10 mb-4">$1</h2>')
    .replace(/^# (.*$)/gim, '<h1 class="text-3xl font-bold text-foreground mt-12 mb-6">$1</h1>')
    // Bold and italic
    .replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold">$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    // Links
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-primary hover:underline">$1</a>')
    // Code blocks
    .replace(/```(\w+)?\n([\s\S]*?)```/g, '<pre class="bg-surface rounded-lg p-4 overflow-x-auto my-6"><code class="text-sm">$2</code></pre>')
    // Inline code
    .replace(/`([^`]+)`/g, '<code class="bg-surface px-1.5 py-0.5 rounded text-sm">$1</code>')
    // Blockquotes
    .replace(/^> (.*$)/gim, '<blockquote class="border-l-4 border-primary pl-4 italic text-foreground-muted my-4">$1</blockquote>')
    // Unordered lists
    .replace(/^\- (.*$)/gim, '<li class="ml-4">$1</li>')
    // Ordered lists
    .replace(/^\d+\. (.*$)/gim, '<li class="ml-4">$1</li>')
    // Horizontal rule
    .replace(/^---$/gim, '<hr class="border-border my-8" />')
    // Paragraphs
    .replace(/\n\n/g, '</p><p class="text-foreground-muted leading-relaxed mb-4">')
    // Line breaks
    .replace(/\n/g, '<br />')

  // Wrap in paragraph
  html = `<p class="text-foreground-muted leading-relaxed mb-4">${html}</p>`
  
  // Fix list wrapping
  html = html.replace(/(<li.*<\/li>)+/g, '<ul class="list-disc list-inside space-y-2 my-4">$&</ul>')

  return html
}

// Generate table of contents
function generateTOC(content: string): { id: string; text: string; level: number }[] {
  const headings: { id: string; text: string; level: number }[] = []
  const regex = /^(#{1,3}) (.+)$/gm
  let match

  while ((match = regex.exec(content)) !== null) {
    const level = match[1].length
    const text = match[2]
    const id = text.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    headings.push({ id, text, level })
  }

  return headings
}

async function getPost(slug: string) {
  // Public page, no session to resolve. The old service-role/anon-key fallback is
  // gone with the two-client split: there is only one client now.
  const supabase = getServiceClient()

  const { data: post, error } = await supabase
    .from('blog_post')
    .select(`
      *,
      blog_category (id, slug, name, icon, color)
    `)
    .eq('slug', slug)
    .eq('status', 'published')
    .single()

  if (error || !post) return null

  // Get related posts
  const { data: relatedPosts } = await supabase
    .from('blog_post')
    .select('id, slug, title, excerpt, featured_image, read_time, published_at')
    .eq('status', 'published')
    .eq('category_id', post.category_id)
    .neq('id', post.id)
    .order('published_at', { ascending: false })
    .limit(3)

  return { ...post, related_posts: relatedPosts || [] }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const post = await getPost(slug)

  if (!post) {
    return { title: 'Post Not Found' }
  }

  const title = post.meta_title || post.title
  const description = post.meta_description || post.excerpt
  const ogImage = post.og_image || post.featured_image
  const twitterImage = post.twitter_image || post.og_image || post.featured_image
  const canonicalUrl = post.canonical_url || `https://dailyhabitos.online/blog/${slug}`

  // Build robots directive
  const robotsDirectives: string[] = []
  if (post.noindex) robotsDirectives.push('noindex')
  if (post.nofollow) robotsDirectives.push('nofollow')
  const robots = robotsDirectives.length > 0 ? robotsDirectives.join(', ') : 'index, follow'

  return {
    title,
    description,
    keywords: post.meta_keywords || post.tags,
    authors: [{ name: post.author_name || 'Habitos Team' }],
    robots,
    openGraph: {
      title: post.og_title || title,
      description: post.og_description || description,
      type: 'article',
      publishedTime: post.published_at,
      modifiedTime: post.updated_at,
      authors: [post.author_name || 'Habitos Team'],
      tags: post.tags,
      images: ogImage ? [{ 
        url: ogImage, 
        width: 1200, 
        height: 630,
        alt: post.featured_image_alt || post.title 
      }] : [],
      siteName: 'Habitos',
      locale: 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
      title: post.twitter_title || post.og_title || title,
      description: post.twitter_description || post.og_description || description,
      images: twitterImage ? [twitterImage] : [],
      creator: '@habitos_app',
    },
    alternates: {
      canonical: canonicalUrl,
    },
  }
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = await getPost(slug)

  if (!post) {
    notFound()
  }

  const toc = post.show_toc ? generateTOC(post.content) : []
  const contentHtml = markdownToHtml(post.content)

  // JSON-LD for SEO (enhanced)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.meta_description || post.excerpt,
    image: post.featured_image ? {
      '@type': 'ImageObject',
      url: post.featured_image,
      caption: post.featured_image_alt || post.title,
    } : undefined,
    datePublished: post.published_at,
    dateModified: post.updated_at || post.published_at,
    author: {
      '@type': 'Person',
      name: post.author_name || 'Habitos Team',
      image: post.author_avatar,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Habitos',
      logo: {
        '@type': 'ImageObject',
        url: 'https://dailyhabitos.online/logo.png',
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `https://dailyhabitos.online/blog/${slug}`,
    },
    keywords: post.tags?.join(', ') || post.meta_keywords?.join(', '),
    wordCount: post.content.split(/\s+/).length,
    timeRequired: `PT${post.read_time}M`,
    articleSection: post.blog_category?.name,
    inLanguage: 'en-US',
  }

  // Breadcrumb JSON-LD
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://dailyhabitos.online',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Blog',
        item: 'https://dailyhabitos.online/blog',
      },
      ...(post.blog_category ? [{
        '@type': 'ListItem',
        position: 3,
        name: post.blog_category.name,
        item: `https://dailyhabitos.online/blog?category=${post.blog_category.slug}`,
      }] : []),
      {
        '@type': 'ListItem',
        position: post.blog_category ? 4 : 3,
        name: post.title,
        item: `https://dailyhabitos.online/blog/${slug}`,
      },
    ],
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <main className="min-h-screen bg-background">
        {/* Hero */}
        <div className="bg-gradient-to-b from-surface to-background pt-24 pb-12 px-6">
          <div className="max-w-4xl mx-auto">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 text-sm text-foreground-muted mb-8">
              <Link href="/blog" className="hover:text-foreground transition-colors">
                Blog
              </Link>
              <ChevronRight size={14} />
              {post.blog_category && (
                <>
                  <Link
                    href={`/blog?category=${post.blog_category.slug}`}
                    className="hover:text-foreground transition-colors"
                  >
                    {post.blog_category.icon} {post.blog_category.name}
                  </Link>
                  <ChevronRight size={14} />
                </>
              )}
              <span className="text-foreground truncate max-w-[200px]">{post.title}</span>
            </nav>

            {/* Category & Tags */}
            <div className="flex flex-wrap items-center gap-3 mb-6">
              {post.blog_category && (
                <Link
                  href={`/blog?category=${post.blog_category.slug}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium hover:bg-primary/20 transition-colors"
                >
                  {post.blog_category.icon} {post.blog_category.name}
                </Link>
              )}
              {post.tags?.slice(0, 3).map((tag: string) => (
                <Link
                  key={tag}
                  href={`/blog?tag=${tag}`}
                  className="inline-flex items-center gap-1 px-2 py-1 bg-surface text-foreground-muted rounded-full text-xs hover:text-foreground transition-colors"
                >
                  <Tag size={12} />
                  {tag}
                </Link>
              ))}
            </div>

            {/* Title */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground leading-tight mb-6">
              {post.title}
            </h1>

            {/* Excerpt */}
            {post.excerpt && (
              <p className="text-xl text-foreground-muted mb-8 leading-relaxed">
                {post.excerpt}
              </p>
            )}

            {/* Meta */}
            <div className="flex flex-wrap items-center gap-6 text-sm text-foreground-muted">
              {/* Author */}
              <div className="flex items-center gap-3">
                {post.author_avatar ? (
                  <img
                    src={post.author_avatar}
                    alt={post.author_name}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold">
                    {(post.author_name || 'H')[0]}
                  </div>
                )}
                <div>
                  <p className="font-medium text-foreground">{post.author_name || 'Habitos Team'}</p>
                  <p className="text-xs">Author</p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <Calendar size={16} />
                  {new Date(post.published_at).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock size={16} />
                  {post.read_time} min read
                </span>
                <span className="flex items-center gap-1.5">
                  <Eye size={16} />
                  {post.view_count.toLocaleString()} views
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Featured Image */}
        {post.featured_image && (
          <div className="max-w-5xl mx-auto px-6 -mt-4 mb-12">
            <img
              src={post.featured_image}
              alt={post.featured_image_alt || post.title}
              className="w-full aspect-video object-cover rounded-2xl shadow-xl"
            />
          </div>
        )}

        {/* Content */}
        <div className="max-w-4xl mx-auto px-6 pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-12">
            {/* Table of Contents */}
            {toc.length > 0 && (
              <aside className="hidden lg:block">
                <div className="sticky top-24">
                  <h4 className="text-sm font-semibold text-foreground mb-4">Table of Contents</h4>
                  <nav className="space-y-2">
                    {toc.map((item) => (
                      <a
                        key={item.id}
                        href={`#${item.id}`}
                        className={`block text-sm text-foreground-muted hover:text-foreground transition-colors ${
                          item.level === 2 ? 'pl-0' : item.level === 3 ? 'pl-4' : ''
                        }`}
                      >
                        {item.text}
                      </a>
                    ))}
                  </nav>
                </div>
              </aside>
            )}

            {/* Article */}
            <article className={`${toc.length > 0 ? 'lg:col-span-3' : 'lg:col-span-4'}`}>
              <div
                className="prose prose-lg max-w-none"
                dangerouslySetInnerHTML={{ __html: contentHtml }}
              />

              {/* Share */}
              <div className="mt-12 pt-8 border-t border-border">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-foreground-muted">Share this article:</span>
                    <div className="flex gap-2">
                      <a
                        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(`https://dailyhabitos.online/blog/${slug}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 bg-surface rounded-lg hover:bg-surface-secondary transition-colors"
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                        </svg>
                      </a>
                      <a
                        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(`https://dailyhabitos.online/blog/${slug}`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 bg-surface rounded-lg hover:bg-surface-secondary transition-colors"
                      >
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                        </svg>
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {/* Author Bio */}
              <div className="mt-8 p-6 bg-surface rounded-2xl">
                <div className="flex items-start gap-4">
                  {post.author_avatar ? (
                    <img
                      src={post.author_avatar}
                      alt={post.author_name}
                      className="w-16 h-16 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center text-primary text-2xl font-semibold">
                      {(post.author_name || 'H')[0]}
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-foreground text-lg">{post.author_name || 'Habitos Team'}</p>
                    <p className="text-foreground-muted mt-1">
                      Helping you build better habits, one day at a time. Follow our blog for tips on productivity, goal-setting, and personal growth.
                    </p>
                  </div>
                </div>
              </div>
            </article>
          </div>

          {/* Related Posts */}
          {post.related_posts && post.related_posts.length > 0 && (
            <div className="mt-16">
              <h3 className="text-2xl font-bold text-foreground mb-8">Related Articles</h3>
              <div className="grid md:grid-cols-3 gap-6">
                {post.related_posts.map((related: any) => (
                  <Link
                    key={related.id}
                    href={`/blog/${related.slug}`}
                    className="group block bg-surface rounded-xl overflow-hidden hover:shadow-lg transition-shadow"
                  >
                    {related.featured_image ? (
                      <img
                        src={related.featured_image}
                        alt={related.title}
                        className="w-full aspect-video object-cover"
                      />
                    ) : (
                      <div className="w-full aspect-video bg-gradient-to-br from-primary/20 to-accent-purple/20" />
                    )}
                    <div className="p-4">
                      <h4 className="font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-2">
                        {related.title}
                      </h4>
                      <p className="text-sm text-foreground-muted mt-2 line-clamp-2">{related.excerpt}</p>
                      <p className="text-xs text-foreground-muted mt-3">
                        {related.read_time} min read
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Back to Blog */}
          <div className="mt-12 text-center">
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 px-6 py-3 bg-surface text-foreground rounded-full hover:bg-surface-secondary transition-colors"
            >
              <ArrowLeft size={18} />
              Back to Blog
            </Link>
          </div>
        </div>
      </main>
    </>
  )
}
