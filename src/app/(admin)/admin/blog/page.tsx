import Link from 'next/link'
import { Newspaper, Plus } from 'lucide-react'
import { Empty, Filters, List, PageHead, Pages, Tag } from '@/components/admin/parts'
import { MAIN_BUTTON } from '@/components/features/settings/SettingBlock'
import { adminPage } from '@/lib/admin/page'
import { findPosts, STATES, type State } from '@/lib/admin/posts'
import { dateIn, momentIn } from '@/lib/admin/words'

export const metadata = { title: 'Blog' }

const LABELS: Record<State, string> = { all: 'All', drafts: 'Drafts', scheduled: 'Scheduled', published: 'Published' }

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ q?: string; show?: string; after?: string }> }) {
  const { user } = await adminPage('blog')
  const { q = '', show, after } = await searchParams
  const state = STATES.find((s) => s === show) ?? 'all'
  const { posts, next } = await findPosts({ q: String(q), state, after })

  return (
    <>
      <PageHead title="Blog" text="The two guides that are part of the website are not in this list.">
        <Link href="/admin/blog/new" className={MAIN_BUTTON}><Plus className="h-4 w-4" aria-hidden />New post</Link>
      </PageHead>
      <Filters path="/admin/blog" q={String(q)} name="show" current={state} options={STATES.map((value) => ({ value, label: LABELS[value] }))} placeholder="Title or words" />
      {posts.length ? (
        <List label="Posts">
          {posts.map((post) => {
            const scheduled = post.publishedAt !== null && new Date(post.publishedAt) > new Date()
            return (
              <li key={post.id}>
                <Link href={`/admin/blog/${post.id}`} className="flex items-center gap-3 p-4 transition-colors hover:bg-card-hover focus-visible:bg-card-hover focus-visible:outline-none">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">{post.title}</span>
                    <span className="block truncate text-sm text-foreground-muted">
                      {[post.author, post.category, `changed ${dateIn(post.updatedAt, user.timeZone)}`].filter(Boolean).join(', ')}
                    </span>
                  </span>
                  <Tag tone={!post.publishedAt ? 'plain' : scheduled ? 'amber' : 'green'}>
                    {!post.publishedAt ? 'Draft' : scheduled ? momentIn(post.publishedAt, user.timeZone) : 'Published'}
                  </Tag>
                </Link>
              </li>
            )
          })}
        </List>
      ) : (
        <Empty icon={Newspaper}>{q ? `Nothing found for “${q}”.` : 'No posts here yet.'}</Empty>
      )}
      <Pages path="/admin/blog" parts={{ q: String(q), show: state === 'all' ? null : state }} after={after} next={next} />
    </>
  )
}
