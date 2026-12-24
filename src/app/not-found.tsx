import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteHeader } from '@/components/site/SiteHeader'
import { PRIMARY, SECONDARY } from '@/components/site/ui'

export const metadata: Metadata = { title: 'Page not found' }

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main" className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-16">
        <div aria-hidden className="grid max-w-xs grid-cols-7 gap-2">
          {Array.from({ length: 21 }, (_, i) => (
            <i key={i} className={`aspect-square rounded-lg ${i === 11 ? 'border-2 border-dashed border-foreground/30' : 'bg-accent-success'}`} />
          ))}
        </div>
        <h1 className="mt-10 text-4xl font-bold tracking-tight sm:text-5xl">This page is a missed day</h1>
        <p className="mt-4 text-lg text-foreground/75">There is nothing at this address. Everything else is still where you left it.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className={`${PRIMARY} px-6 py-3`}>Go to the home page</Link>
          <Link href="/help" className={`${SECONDARY} px-6 py-3`}>Get help</Link>
        </div>
      </main>
    </div>
  )
}
