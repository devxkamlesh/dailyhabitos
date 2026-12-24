import { cache } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ArticleLayout } from '@/components/site/ArticleLayout'
import { getPublishedPost } from '@/lib/blog'
import { renderMarkdown } from '@/lib/markdown'
import { pageMeta } from '@/lib/site'

// Used for the page and for its metadata, but read once per request.
const getPost = cache(getPublishedPost)

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) return { title: 'Post not found', robots: { index: false } }

  const meta = pageMeta({
    title: post.meta_title || post.title,
    description: post.meta_description || post.excerpt || '',
    path: `/blog/${slug}`,
    shareTitle: post.og_title || post.title,
    keywords: post.meta_keywords || post.tags || undefined,
    publishedTime: post.published_at || undefined,
  })
  const image = post.og_image || post.featured_image
  return {
    ...meta,
    robots: { index: !post.noindex, follow: !post.nofollow },
    ...(post.canonical_url && { alternates: { canonical: post.canonical_url } }),
    ...(image && {
      openGraph: { ...meta.openGraph, images: [{ url: image, alt: post.featured_image_alt || post.title }] },
      twitter: { ...meta.twitter, images: [post.twitter_image || image] },
    }),
  }
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) notFound()

  const { html, headings } = renderMarkdown(post.content)

  return (
    <ArticleLayout
      slug={slug}
      title={post.title}
      lead={post.excerpt}
      category={post.category?.name}
      published={post.published_at || post.created_at}
      updated={post.updated_at}
      minutes={post.read_time}
      author={post.author_name}
      toc={post.show_toc ? headings : []}
      more={post.related}
    >
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </ArticleLayout>
  )
}
