/** Writing the blog. Server only. */

import { GUIDES } from '@/components/site/guides'
import { isUniqueViolation, query, queryOne, transaction } from '@/lib/db/pg'
import { slugOf } from '@/lib/markdown'
import type { Admin } from './access'
import { record } from './log'
import { contains, isId, PAGE } from './users'

export const STATES = ['all', 'drafts', 'scheduled', 'published'] as const
export type State = (typeof STATES)[number]

const WHERE: Record<State, string> = {
  all: 'true',
  drafts: 'b.published_at is null',
  scheduled: 'b.published_at > now()',
  published: 'b.published_at <= now()',
}

export interface PostRow { id: string; slug: string; title: string; category: string | null; author: string | null; publishedAt: string | null; updatedAt: string }

export async function findPosts({ q = '', state = 'all', after }: { q?: string; state?: State; after?: string }): Promise<{ posts: PostRow[]; next: string | null }> {
  const rows = await query<Omit<PostRow, 'publishedAt' | 'updatedAt'> & { publishedAt: Date | null; updatedAt: Date }>(
    `select b.id, b.slug, b.title, c.name as category, b.author_name as author, b.published_at as "publishedAt", b.updated_at as "updatedAt"
       from blog_post b left join blog_category c on c.id = b.category_id
      where ${WHERE[state]} and ($1 = '%%' or b.title ilike $1 or b.content ilike $1) and ($2::uuid is null or b.id < $2)
      order by b.id desc limit $3`,
    [contains(q), isId(after) ? after : null, PAGE + 1]
  )
  const posts = rows.slice(0, PAGE).map((row) => ({ ...row, publishedAt: row.publishedAt?.toISOString() ?? null, updatedAt: row.updatedAt.toISOString() }))
  return { posts, next: rows.length > PAGE ? posts[PAGE - 1].id : null }
}

export interface PostInput {
  title: string
  slug: string
  excerpt: string
  content: string
  category: string
  coverImage: string
  coverAlt: string
  metaTitle: string
  metaDescription: string
  /** Null for a draft. In the future for a scheduled post. */
  publishedAt: string | null
}
export interface Post extends PostInput {
  id: string
  /** Changes with every save, so nobody writes over somebody else's work without knowing. */
  version: string
  /** Out in the world, so its address stays. */
  live: boolean
}

const POST = `
  select b.id, b.updated_at::text as version, coalesce(b.published_at <= now(), false) as live, b.title, b.slug, coalesce(b.excerpt, '') as excerpt,
         b.content, coalesce(c.name, '') as category, coalesce(b.cover_image, '') as "coverImage", coalesce(b.cover_alt, '') as "coverAlt",
         coalesce(b.meta_title, '') as "metaTitle", coalesce(b.meta_description, '') as "metaDescription", b.published_at as "publishedAt"
    from blog_post b left join blog_category c on c.id = b.category_id where b.id = $1`

export async function getPost(id: string): Promise<Post | null> {
  if (!isId(id)) return null
  const row = await queryOne<Omit<Post, 'publishedAt'> & { publishedAt: Date | null }>(POST, [id])
  return row && { ...row, publishedAt: row.publishedAt?.toISOString() ?? null }
}

export const categories = async () => (await query<{ name: string }>('select name from blog_category order by position, name')).map((row) => row.name)

export type SaveResult = { ok: true; post: Post } | { ok: false; why: 'taken' | 'missing' | 'changed' | 'live-address' }

/** Makes a post, or changes the one with this id if it still is the `version` they were looking at. */
export async function savePost(admin: Admin, author: string, input: PostInput, old?: { id: string; version: string }): Promise<SaveResult> {
  // These pages come first, so a post with the same address would never be seen.
  if (GUIDES.some((guide) => guide.slug === input.slug)) return { ok: false, why: 'taken' }
  try {
    const result = await transaction(async (client): Promise<{ id: string } | { why: 'missing' | 'changed' | 'live-address' }> => {
      const name = input.category.trim()
      const categoryId = name
        ? (await client.query<{ id: string }>(
            'insert into blog_category (slug, name) values ($1, $2) on conflict (slug) do update set name = blog_category.name returning id',
            [slugOf(name) || 'other', name]
          )).rows[0].id
        : null
      const values = [
        input.title.trim(), input.slug, input.excerpt.trim() || null, input.content, categoryId, input.coverImage || null,
        input.coverAlt.trim() || null, input.metaTitle.trim() || null, input.metaDescription.trim() || null, input.publishedAt,
      ]
      const target = (id: string) => `post:${id}`
      if (!old) {
        const { rows: [row] } = await client.query<{ id: string }>(
          `insert into blog_post (title, slug, excerpt, content, category_id, cover_image, cover_alt, meta_title, meta_description, published_at, author_id, author_name)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) returning id`,
          [...values, admin.id, author]
        )
        await record(admin, input.publishedAt ? 'Published a post' : 'Wrote a draft', target(row.id), {}, client)
        return row
      }
      const { rows: [before] } = await client.query<{ slug: string; version: string; live: boolean; out: boolean }>(
        `select slug, updated_at::text as version, coalesce(published_at <= now(), false) as live, published_at is not null as out from blog_post where id = $1 for update`, [old.id]
      )
      if (!before) return { why: 'missing' }
      if (before.version !== old.version) return { why: 'changed' }
      // Links and search results point there.
      if (before.live && before.slug !== input.slug) return { why: 'live-address' }
      await client.query(
        `update blog_post set title = $1, slug = $2, excerpt = $3, content = $4, category_id = $5, cover_image = $6, cover_alt = $7,
                meta_title = $8, meta_description = $9, published_at = $10 where id = $11`,
        [...values, old.id]
      )
      await dropEmptyCategories(client)
      const action = before.out === Boolean(input.publishedAt) ? 'Changed a post' : input.publishedAt ? 'Published a post' : 'Took a post offline'
      await record(admin, action, target(old.id), {}, client)
      return { id: old.id }
    })
    return 'why' in result ? { ok: false, why: result.why } : { ok: true, post: (await getPost(result.id))! }
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false, why: 'taken' }
    throw error
  }
}

export async function deletePost(admin: Admin, id: string): Promise<void> {
  await transaction(async (client) => {
    const { rows: [post] } = await client.query<{ slug: string }>('delete from blog_post where id = $1 returning slug', [id])
    if (!post) return
    await dropEmptyCategories(client)
    await record(admin, 'Deleted a post', `post:${id}`, { address: post.slug }, client)
  })
}

const dropEmptyCategories = (client: { query: (text: string) => Promise<unknown> }) =>
  client.query('delete from blog_category c where not exists (select 1 from blog_post b where b.category_id = c.id)')
