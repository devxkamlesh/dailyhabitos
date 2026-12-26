/** Published posts, for everybody. Writing them is in ./admin/posts. Server only. */

import { GUIDES } from '@/components/site/guides'
import { query, queryOne } from '@/lib/db/pg'

export interface BlogListItem {
  slug: string
  title: string
  excerpt: string | null
  published: string
  updated: string
  minutes: number
  category: string | null
}

/** A post with a time in the future is scheduled, and appears by itself. */
const PUBLISHED = 'b.published_at <= now()'
const LIST = `
  select b.slug, b.title, b.excerpt, b.published_at, b.updated_at, c.name as category,
         greatest(1, round(array_length(regexp_split_to_array(btrim(b.content), '\\s+'), 1) / 200.0))::int as minutes
    from blog_post b left join blog_category c on c.id = b.category_id`

interface Row { slug: string; title: string; excerpt: string | null; published_at: Date; updated_at: Date; category: string | null; minutes: number }

const toItem = ({ published_at, updated_at, ...row }: Row): BlogListItem => ({
  ...row,
  published: published_at.toISOString(),
  // Written before it was published is not an update.
  updated: new Date(Math.max(published_at.getTime(), updated_at.getTime())).toISOString(),
})

/** Newest first. Empty when the database cannot be reached, because the guides written as pages still work then. */
export async function getPublishedPosts(): Promise<BlogListItem[]> {
  try {
    return (await query<Row>(`${LIST} where ${PUBLISHED} order by b.published_at desc limit 200`)).map(toItem)
  } catch (error) {
    console.error('Blog posts could not be read:', error instanceof Error ? error.message : error)
    return []
  }
}

/** Posts and the guides written as pages, newest first. */
export async function getArticles(): Promise<BlogListItem[]> {
  const guides = GUIDES.map((guide) => ({ ...guide, updated: guide.published }))
  return [...(await getPublishedPosts()), ...guides].sort((a, b) => new Date(b.published).getTime() - new Date(a.published).getTime())
}

export interface BlogPost extends BlogListItem {
  content: string
  coverImage: string | null
  coverAlt: string | null
  metaTitle: string | null
  metaDescription: string | null
  author: string | null
  related: BlogListItem[]
}

export async function getPublishedPost(slug: string): Promise<BlogPost | null> {
  const row = await queryOne<Row & Omit<BlogPost, keyof BlogListItem | 'related'>>(
    `select l.*, b.content, b.cover_image as "coverImage", b.cover_alt as "coverAlt", b.meta_title as "metaTitle",
            b.meta_description as "metaDescription", b.author_name as author
       from (${LIST} where b.slug = $1 and ${PUBLISHED}) l join blog_post b on b.slug = l.slug`,
    [slug]
  )
  if (!row) return null
  const { content, coverImage, coverAlt, metaTitle, metaDescription, author, ...item } = row
  const related = await query<Row>(`${LIST} where ${PUBLISHED} and c.name = $1 and b.slug <> $2 order by b.published_at desc limit 3`, [row.category, slug])
  return { ...toItem(item), content, coverImage, coverAlt, metaTitle, metaDescription, author, related: related.map(toItem) }
}
