import Link from 'next/link'
import { Lock, ArrowLeft, Home } from 'lucide-react'

export default function ProfileNotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="text-center">
        <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-surface border border-border">
          <Lock size={48} className="text-foreground-muted" />
        </div>
        <h1 className="mb-2 text-3xl font-bold">Profile Not Found</h1>
        <p className="mb-8 text-foreground-muted max-w-md">
          This profile doesn&apos;t exist or is set to private.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-8 py-3 font-medium text-white transition hover:bg-primary-hover"
          >
            <Home size={18} />
            Go to Dashboard
          </Link>
          <Link
            href="/leaderboard"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-8 py-3 font-medium text-foreground transition hover:bg-card-hover"
          >
            <ArrowLeft size={18} />
            View Leaderboard
          </Link>
        </div>
      </div>
    </div>
  )
}
