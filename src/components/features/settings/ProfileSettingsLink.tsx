'use client'

import Link from 'next/link'
import { User, ChevronRight } from 'lucide-react'

export function ProfileSettingsLink() {
  return (
    <Link
      href="/profile"
      className="flex items-center justify-between rounded-xl border border-border bg-card p-6 transition-colors hover:bg-card-hover"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/20">
          <User className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h3 className="font-semibold text-foreground">Profile Settings</h3>
          <p className="text-sm text-foreground-muted">Edit your profile, avatar, and bio</p>
        </div>
      </div>
      <ChevronRight className="h-5 w-5 text-foreground-muted" />
    </Link>
  )
}
