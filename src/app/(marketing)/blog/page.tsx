import Link from 'next/link'
import { getPublishedPosts, type BlogListItem } from '@/lib/blog'
import { pageMeta, SITE_URL } from '@/lib/site'
import { GuideCard } from '@/components/site/GuideCard'
import { GUIDES } from '@/components/site/guides'
import { NewsletterForm } from '@/components/site/NewsletterForm'
import { FOCUS, Page, PageHero } from '@/components/site/ui'

// Rendered per request: the database cannot be reached while the site is being built, and an
// empty list would otherwise be saved into the page until the next deploy.
export const dynamic = 'force-dynamic'

const base = pageMeta({
  title: 'Blog: Guides on Building Habits',
  description: 'Short, practical guides on daily and monthly habit tracking, with nothing to sign up for.',
  path: '/blog',
  shareTitle: 'Guides on building habits',
  keywords: ['habit tracker blog', 'daily habit tracker guide', 'how to build habits', 'monthly habit tracking'],
})
export const metadata = {
  ...base,
  alternates: { ...base.alternates, types: { 'application/rss+xml': `${SITE_URL}/feed.xml`, 'application/atom+xml': `${SITE_URL}/atom.xml` } },
}

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams
  const guides: BlogListItem[] = GUIDES.map((g) => ({ ...g }))
  const posts = (await getPublishedPosts()).filter((p) => !guides.some((g) => g.slug === p.slug))
  const all = [...posts, ...guides].sort((a, b) => new Date(b.published).getTime() - new Date(a.published).getTime())

  const key = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  const categories = [...new Set(all.flatMap((p) => p.category ?? []))]
  const current = categories.find((c) => key(c) === category)
  const shown = current ? all.filter((p) => p.category === current) : all

  const chip = (active: boolean) =>
    `rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${FOCUS} ${
      active ? 'border-primary bg-primary/10' : 'border-border-hover text-foreground/70 hover:border-primary/40 hover:text-foreground'
    }`

  return (
    <Page>
      <PageHero title="Guides on building habits">
        <p>Short and practical, with something to try the same day.</p>
      </PageHero>

      <section aria-label="Guides">
        {categories.length > 1 && (
          <nav aria-label="Topics" className="mb-6 flex flex-wrap gap-2">
            <Link href="/blog" aria-current={current ? undefined : 'page'} className={chip(!current)}>All</Link>
            {categories.map((c) => (
              <Link key={c} href={`/blog?category=${key(c)}`} aria-current={current === c ? 'page' : undefined} className={chip(current === c)}>{c}</Link>
            ))}
          </nav>
        )}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((p) => <GuideCard key={p.slug} {...p} level="h2" />)}
        </div>
      </section>

      <section aria-labelledby="mail" className="gap-10 rounded-2xl border border-border bg-surface p-6 md:flex md:items-center md:justify-between md:p-8">
        <div>
          <h2 id="mail" className="text-xl font-bold">Get the next one by email</h2>
          <p className="mt-1 text-foreground/70">Only when there is something new. Every email has a link to stop.</p>
        </div>
        <div className="mt-5 w-full max-w-md md:mt-0"><NewsletterForm source="blog" /></div>
      </section>
    </Page>
  )
}
