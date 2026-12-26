import { cache } from 'react'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { ArticleLayout } from '@/components/site/ArticleLayout'
import { getPublishedPost } from '@/lib/blog'
import { renderMarkdown } from '@/lib/markdown'
import { pageMeta } from '@/lib/site'

// Used for the page and for its metadata, but read once per request.
const getPost = cache(getPublishedPost)

/** They were pages of their own once, and Google still knows them. A post with the same address takes their place. */
const OLD_GUIDES = ['daily-habit-tracker-guide', 'monthly-habit-tracker-guide']

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post) return { title: 'Post not found', robots: { index: false } }

  const meta = pageMeta({
    title: post.metaTitle || post.title,
    description: post.metaDescription || post.excerpt || '',
    path: `/blog/${slug}`,
    shareTitle: post.title,
    publishedTime: post.published,
  })
  if (!post.coverImage) return meta
  return {
    ...meta,
    openGraph: { ...meta.openGraph, images: [{ url: post.coverImage, alt: post.coverAlt || post.title }] },
    twitter: { ...meta.twitter, images: [post.coverImage] },
  }
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params
  const post = await getPost(slug)
  if (!post && OLD_GUIDES.includes(slug)) redirect('/blog')
  if (!post) notFound()

  const { html, headings } = renderMarkdown(post.content)

  return (
    <ArticleLayout
      slug={slug} title={post.title} lead={post.excerpt} category={post.category} author={post.author}
      published={post.published} updated={post.updated} minutes={post.minutes}
      cover={post.coverImage ? { url: post.coverImage, alt: post.coverAlt ?? '' } : null}
      toc={headings.length > 1 ? headings : []}
      more={post.related}
    >
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </ArticleLayout>
  )
}
