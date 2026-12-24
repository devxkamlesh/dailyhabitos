import type { Metadata } from 'next'

export const SITE_URL = 'https://dailyhabitos.online'

/** Title, description, canonical address and share image for a public page, from one place. */
export function pageMeta({
  title,
  description,
  path,
  shareTitle = title,
  keywords,
  publishedTime,
}: {
  title: string
  description: string
  path: string
  /** Shown on the share image and in link previews. */
  shareTitle?: string
  keywords?: string[]
  publishedTime?: string
}): Metadata {
  const image = { url: `/og?title=${encodeURIComponent(shareTitle)}`, width: 1200, height: 630, alt: shareTitle }
  return {
    title,
    description,
    keywords,
    alternates: { canonical: `${SITE_URL}${path}` },
    openGraph: {
      title: shareTitle,
      description,
      url: `${SITE_URL}${path}`,
      siteName: 'Habitos',
      locale: 'en_US',
      images: [image],
      ...(publishedTime ? { type: 'article' as const, publishedTime } : { type: 'website' as const }),
    },
    twitter: { card: 'summary_large_image', title: shareTitle, description, images: [image.url] },
  }
}
