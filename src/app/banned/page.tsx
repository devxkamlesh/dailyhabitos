import type { Metadata } from 'next'
import Link from 'next/link'
import { Ban, Mail } from 'lucide-react'
import { CONTACT_EMAIL } from '@/lib/email'

export const metadata: Metadata = { title: 'Account closed', robots: { index: false } }

export default function BannedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 sm:p-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-error/10"><Ban className="h-6 w-6 text-accent-error" aria-hidden /></div>
        <h1 className="mt-5 text-2xl font-bold text-foreground">Your account is closed</h1>
        <p className="mt-2 text-foreground-muted">We closed it, so you cannot log in. Nothing in it was deleted. If you think this is a mistake, write to us from the address you log in with.</p>
        <div className="mt-6 grid gap-3">
          <a href={`mailto:${CONTACT_EMAIL}`} className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover">
            <Mail className="h-4 w-4" aria-hidden />{CONTACT_EMAIL}
          </a>
          <Link href="/" className="rounded-xl border border-border px-4 py-3 text-center text-sm font-medium text-foreground transition-colors hover:bg-surface">Back to the website</Link>
        </div>
      </div>
    </main>
  )
}
