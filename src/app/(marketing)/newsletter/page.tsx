import type { Metadata } from 'next'
import { ConfirmNewsletter } from '@/components/site/ConfirmNewsletter'
import { NewsletterForm } from '@/components/site/NewsletterForm'
import { CARD } from '@/components/site/ui'

export const metadata: Metadata = { title: 'Newsletter', robots: { index: false }, referrer: 'no-referrer' }

/** Where the link in the first email goes. Without a token, a place to sign up. */
export default async function NewsletterPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg items-center px-4 py-12">
      <div className={`${CARD} w-full border-border-hover p-6 md:p-8`}>
        {typeof token === 'string' ? <ConfirmNewsletter token={token} /> : (
          <>
            <h1 className="text-2xl font-bold">Get new guides by email</h1>
            <p className="mb-6 mt-2 text-foreground/70">Only when there is something new. Every email has a link to stop.</p>
            <NewsletterForm source="newsletter" />
          </>
        )}
      </div>
    </div>
  )
}
