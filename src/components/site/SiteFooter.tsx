import Link from 'next/link'
import { Logo } from '@/components/shared/Logo'
import { NewsletterForm } from './NewsletterForm'
import { FOOTER_GROUPS } from './nav'
import { FOCUS } from './ui'
import { YearStrip } from './YearStrip'

export function SiteFooter({ className = '' }: { className?: string }) {
  return (
    <footer className={`border-t border-border bg-surface/60 ${className}`}>
      <div className="mx-auto max-w-6xl px-4 pb-8 pt-12 md:px-6 md:pt-16">
        <YearStrip />

        <div className="mt-12 grid gap-10 border-t border-border-hover pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
          <div>
            <Logo href="/" size="md" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-foreground/70">
              A free habit tracker that counts every day you show up.
            </p>
            <div id="newsletter" className="mt-6 max-w-sm scroll-mt-24">
              <p className="mb-3 text-sm font-medium">New guides, by email</p>
              <NewsletterForm source="footer" />
            </div>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {FOOTER_GROUPS.map((group) => (
              <div key={group.title}>
                <p className="mb-2 text-sm font-semibold">{group.title}</p>
                <ul>
                  {group.links.map((l) => (
                    <li key={l.label}>
                      <Link href={l.href} className={`inline-block rounded py-1.5 text-sm text-foreground/70 transition-colors hover:text-primary ${FOCUS}`}>
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-border-hover pt-6 text-sm text-foreground/65 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} Habitos</p>
          <p>Made by one person in India</p>
        </div>
      </div>
    </footer>
  )
}
