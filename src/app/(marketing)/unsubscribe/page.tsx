import type { Metadata } from 'next'
import { UnsubscribeForm } from '@/components/site/UnsubscribeForm'
import { CARD } from '@/components/site/ui'

export const metadata: Metadata = { title: 'Unsubscribe', robots: { index: false } }

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ success?: string; error?: string }> }) {
  const { success, error } = await searchParams
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg items-center px-4 py-12">
      <div className={`${CARD} w-full border-border-hover p-6 md:p-8`}>
        <UnsubscribeForm outcome={success === 'true' ? 'done' : error ? 'invalid' : undefined} />
      </div>
    </div>
  )
}
