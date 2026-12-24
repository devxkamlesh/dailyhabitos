import { getServiceClient } from '@/lib/db/server'

export interface BlogCategory { id: string; slug: string; name: string }

export interface BlogListItem {
  slug: string
  title: string
  excerpt: string | null
  published: string
  minutes: number | null
  category: string | null
}

interface PostRow {
  slug: string
  title: string
  excerpt: string | null
  published_at: string | null
  created_at: string
  read_time: number | null
  category_id: string | null
}

const LIST_COLUMNS = 'slug, title, excerpt, published_at, created_at, read_time, category_id'

/** The database adapter cannot join, so categories are read on their own and matched here. */
async function getCategories(): Promise<BlogCategory[]> {
  const { data } = await getServiceClient().from('blog_category').select('id, slug, name').order('sort_order')
  return (data || []) as BlogCategory[]
}

const toListItem = (row: PostRow, categories: BlogCategory[]): BlogListItem => ({
  slug: row.slug,
  title: row.title,
  excerpt: row.excerpt,
  published: row.published_at || row.created_at,
  minutes: row.read_time,
  category: categories.find((c) => c.id === row.category_id)?.name ?? null,
})

/** Published posts from the admin area, newest first. Empty when the database cannot be reached. */
export async function getPublishedPosts(): Promise<BlogListItem[]> {
  const [{ data, error }, categories] = await Promise.all([
    getServiceClient().from('blog_post').select(LIST_COLUMNS).eq('status', 'published').order('published_at', { ascending: false }).limit(60),
    getCategories(),
  ])
  if (error) console.error('Blog posts could not be read:', error)
  return ((data || []) as PostRow[]).map((row) => toListItem(row, categories))
}

export async function getPublishedPost(slug: string) {
  const db = getServiceClient()
  const { data: post, error } = await db.from('blog_post').select('*').eq('slug', slug).eq('status', 'published').single()
  if (error || !post) return null

  const categories = await getCategories()
  let related: BlogListItem[] = []
  if (post.category_id) {
    const { data } = await db
      .from('blog_post')
      .select(LIST_COLUMNS)
      .eq('status', 'published')
      .eq('category_id', post.category_id)
      .neq('id', post.id)
      .order('published_at', { ascending: false })
      .limit(3)
    related = ((data || []) as PostRow[]).map((row) => toListItem(row, categories))
  }
  return { ...post, category: categories.find((c) => c.id === post.category_id) ?? null, related }
}
