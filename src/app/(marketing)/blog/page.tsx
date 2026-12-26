import { Newspaper } from 'lucide-react'
import Link from 'next/link'
import { getPublishedPosts } from '@/lib/blog'
import { pageMeta, SITE_URL } from '@/lib/site'
import { GuideCard } from '@/components/site/GuideCard'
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
  const all = await getPublishedPosts()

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
        {shown.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((p) => <GuideCard key={p.slug} {...p} level="h2" />)}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-foreground/20 px-6 py-14 text-center">
            <Newspaper className="h-8 w-8 text-foreground/65" aria-hidden />
            <h2 className="text-lg font-semibold">The first post is on its way</h2>
            <p className="max-w-sm text-foreground/70">Leave your email below and you will get it as soon as it is here.</p>
          </div>
        )}
      </section>

      <section aria-labelledby="mail" className="gap-10 rounded-2xl border border-border bg-surface p-6 md:flex md:items-center md:justify-between md:p-8">
        <div>
          <h2 id="mail" className="text-xl font-bold">New posts by email</h2>
          <p className="mt-1 text-foreground/70">Only when there is something new. Every email has a link to stop.</p>
        </div>
        <div className="mt-5 w-full max-w-md md:mt-0"><NewsletterForm source="blog" /></div>
      </section>
    </Page>
  )
}
