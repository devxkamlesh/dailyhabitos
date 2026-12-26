import type { ReactNode } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { SITE_URL } from '@/lib/site'
import { GuideCard, SquaresCover } from './GuideCard'
import { formatDate, GUIDES } from './guides'
import { PageShell } from './PageShell'
import { ARTICLE, CtaBand, FOCUS } from './ui'

export interface ArticleHeading { id: string; label: string }

export function ArticleLayout({ slug, title, lead, category, published, updated, minutes, author, cover, toc, more, children }: {
  slug: string
  title: string
  lead?: string | null
  category?: string | null
  published: string
  updated?: string | null
  minutes?: number | null
  author?: string | null
  /** Its own picture. Without one, a drawing. */
  cover?: { url: string; alt: string } | null
  toc: ArticleHeading[]
  /** Cards under the article. Defaults to the other guides. */
  more?: Parameters<typeof GuideCard>[0][]
  children: ReactNode
}) {
  const others = more?.length ? more : GUIDES.filter((g) => g.slug !== slug)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: title,
    description: lead ?? undefined,
    datePublished: published,
    dateModified: updated ?? published,
    author: { '@type': author ? 'Person' : 'Organization', name: author || 'Habitos' },
    publisher: { '@type': 'Organization', name: 'Habitos', logo: { '@type': 'ImageObject', url: `${SITE_URL}/logo.png` } },
    image: cover?.url ?? `${SITE_URL}/og?title=${encodeURIComponent(title)}`,
    mainEntityOfPage: `${SITE_URL}/blog/${slug}`,
  }

  const body = (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <article className="mx-auto max-w-2xl">
        <Link href="/blog" className={`inline-flex items-center gap-2 rounded text-sm font-medium text-foreground/70 hover:text-primary ${FOCUS}`}>
          <ArrowLeft className="h-4 w-4" aria-hidden />All guides
        </Link>
        <h1 className="mt-6 text-balance text-4xl font-bold leading-[1.1] tracking-tight md:text-5xl">{title}</h1>
        {lead && <p className="mt-5 text-lg leading-relaxed text-foreground/75 md:text-xl">{lead}</p>}
        <p className="mt-5 text-sm text-foreground/65">
          {[author, category, formatDate(published), minutes ? `${minutes} min read` : null].filter(Boolean).join(', ')}
        </p>
        {cover
          // From any address an editor types, so not through the image service of the site.
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={cover.url} alt={cover.alt} referrerPolicy="no-referrer" className="mt-8 aspect-[2/1] w-full rounded-2xl bg-surface object-cover" />
          : <SquaresCover seed={slug} className="mt-8 rounded-2xl" />}
        <div className={`${ARTICLE} mt-10 md:!text-[17px]`}>
          {children}
        </div>
      </article>
      <section aria-labelledby="more-title">
        <h2 id="more-title" className="text-2xl font-bold tracking-tight">Read next</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {others.map((g) => <GuideCard key={g.slug} {...g} />)}
        </div>
      </section>
      <CtaBand title="Put it into practice">Habitos is a free habit tracker that counts every day you show up.</CtaBand>
    </>
  )

  if (toc.length === 0) return <div className="mx-auto w-full max-w-6xl space-y-16 px-4 py-8 md:px-6">{body}</div>
  return <PageShell sections={[{ title: 'In this guide', items: toc }]}>{body}</PageShell>
}
