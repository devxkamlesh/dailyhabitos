'use client'

import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

/** Shared page header for auth screens, so spacing and type scale match. */
export function AuthHeading({
  title,
  subtitle,
  backTo,
  backLabel,
}: {
  title: string
  subtitle?: React.ReactNode
  backTo?: string
  backLabel?: string
}) {
  return (
    <div className="space-y-5">
      {backTo && (
        <Link
          href={backTo}
          className="inline-flex items-center gap-1.5 text-sm text-foreground-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {backLabel ?? 'Back'}
        </Link>
      )}

      <div className="space-y-1.5">
        <h1 className="text-[26px] font-semibold leading-tight tracking-tight text-foreground">
          {title}
        </h1>
        {subtitle && <p className="text-[15px] leading-relaxed text-foreground-muted">{subtitle}</p>}
      </div>
    </div>
  )
}
