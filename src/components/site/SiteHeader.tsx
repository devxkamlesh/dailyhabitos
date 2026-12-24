'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import * as Nav from '@radix-ui/react-navigation-menu'
import { ChevronDown, Menu, X } from 'lucide-react'
import { useAuth } from '@/components/providers/AuthProvider'
import { Logo } from '@/components/shared/Logo'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { FEATURE_LINKS, LEARN_LINKS, type NavLink } from './nav'
import { FOCUS, IconTile, PRIMARY } from './ui'

const TOP = `flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-medium transition-colors hover:bg-surface hover:text-foreground ${FOCUS}`

export function SiteHeader() {
  const pathname = usePathname()
  const { user } = useAuth()
  const [open, setOpen] = useState(false)

  const top = (active: boolean) => `${TOP} ${active ? 'text-foreground' : 'text-foreground/70'}`

  return (
    <header
      className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur-xl"
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false)
      }}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to content
      </a>
      <div className="flex h-16 items-center gap-6 px-4 md:px-6">
        <Logo href="/" size="md" className="[&_span]:max-[359px]:hidden" />

        <Nav.Root aria-label="Main" delayDuration={80} className="hidden lg:block">
          <Nav.List className="flex items-center gap-1">
            <MenuItem label="Features" active={pathname.startsWith('/features')} links={FEATURE_LINKS} all={{ label: 'See all features', href: '/features' }} wide />
            <MenuItem label="Learn" active={LEARN_LINKS.some((l) => pathname.startsWith(l.href))} links={LEARN_LINKS} />
            {[{ label: 'About', href: '/about' }, { label: 'Contact', href: '/contact' }].map((l) => (
              <Nav.Item key={l.href}>
                <Nav.Link asChild active={pathname === l.href}>
                  <Link href={l.href} className={top(pathname === l.href)}>{l.label}</Link>
                </Nav.Link>
              </Nav.Item>
            ))}
          </Nav.List>
        </Nav.Root>

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <Link href="/dashboard" className={`${PRIMARY} px-4 py-2 text-sm`}>Open app</Link>
          ) : (
            <>
              <Link href="/login" className={`hidden rounded-xl px-3 py-2 text-sm font-medium hover:bg-surface sm:block ${FOCUS}`}>
                Sign in
              </Link>
              <Link href="/signup" className={`${PRIMARY} px-4 py-2 text-sm`}>Start free</Link>
            </>
          )}
          <button
            type="button"
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen(!open)}
            className={`flex h-10 w-10 items-center justify-center rounded-xl hover:bg-surface lg:hidden ${FOCUS}`}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="site-menu"
          aria-label="Menu"
          // The header stays mounted between pages, so a followed link has to close it.
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('a')) setOpen(false)
          }}
          className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-y border-border bg-background p-4 pb-24 shadow-xl lg:hidden"
        >
          <div className="grid gap-6 sm:grid-cols-2">
            <MobileGroup title="Features" links={[...FEATURE_LINKS, { label: 'All features', href: '/features' }]} />
            <MobileGroup
              title="Learn"
              links={[
                ...LEARN_LINKS,
                { label: 'About', href: '/about' },
                { label: 'Contact', href: '/contact' },
                ...(user ? [] : [{ label: 'Sign in', href: '/login' }]),
              ]}
            />
          </div>
        </nav>
      )}
    </header>
  )
}

function MenuItem({ label, active, links, all, wide }: {
  label: string
  active: boolean
  links: NavLink[]
  all?: NavLink
  wide?: boolean
}) {
  return (
    <Nav.Item className="relative">
      <Nav.Trigger className={`${TOP} group data-[state=open]:bg-surface data-[state=open]:text-foreground ${active ? 'text-foreground' : 'text-foreground/70'}`}>
        {label}
        <ChevronDown className="h-4 w-4 opacity-60 transition-transform group-data-[state=open]:rotate-180" aria-hidden />
      </Nav.Trigger>
      <Nav.Content className="absolute left-0 top-full pt-2">
        <div className={`animate-slide-up rounded-2xl border border-border-hover bg-background p-2 shadow-2xl shadow-black/10 ${wide ? 'w-[35rem]' : 'w-80'}`}>
          <ul className={wide ? 'grid grid-cols-2 gap-1' : 'space-y-1'}>
            {links.map((l) => (
              <li key={l.href}>
                <Nav.Link asChild>
                  <Link href={l.href} className={`flex items-center gap-3 rounded-xl p-2.5 transition-colors hover:bg-surface ${FOCUS}`}>
                    {l.icon && <IconTile icon={l.icon} tone={l.tone} size="sm" />}
                    <span>
                      <span className="block text-sm font-medium">{l.label}</span>
                      <span className="block text-xs text-foreground/65">{l.note}</span>
                    </span>
                  </Link>
                </Nav.Link>
              </li>
            ))}
          </ul>
          {all && (
            <Nav.Link asChild>
              <Link href={all.href} className={`mt-2 block rounded-xl bg-surface px-3 py-2.5 text-sm font-medium transition-colors hover:text-primary ${FOCUS}`}>
                {all.label}
              </Link>
            </Nav.Link>
          )}
        </div>
      </Nav.Content>
    </Nav.Item>
  )
}

function MobileGroup({ title, links }: { title: string; links: NavLink[] }) {
  return (
    <div>
      <p className="px-3 pb-2 text-xs font-semibold text-foreground/65">{title}</p>
      <ul>
        {links.map((l) => (
          <li key={l.label}>
            <Link href={l.href} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-1.5 text-[15px] font-medium hover:bg-surface ${FOCUS}`}>
              {l.icon && <IconTile icon={l.icon} tone={l.tone} size="sm" />}
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
