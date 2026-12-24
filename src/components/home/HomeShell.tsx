'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { Award, BookOpen, CalendarDays, CheckSquare, HelpCircle, Menu, Timer, User, X } from 'lucide-react'
import { Logo } from '@/components/shared/Logo'
import { ThemeToggle } from '@/components/ui/ThemeToggle'

const SECTIONS = [
  { title: 'Overview', items: [
    { id: 'today', label: 'Today', icon: CheckSquare },
    { id: 'year', label: 'Year', icon: CalendarDays },
  ]},
  { title: 'Tools', items: [
    { id: 'focus', label: 'Focus Timer', icon: Timer },
    { id: 'journal', label: 'Journal', icon: BookOpen },
  ]},
  { title: 'Achievements', items: [{ id: 'badges', label: 'Badges', icon: Award }] },
  { title: 'Help', items: [{ id: 'faq', label: 'Questions', icon: HelpCircle }] },
]
const ITEMS = SECTIONS.flatMap((s) => s.items)

const LINKS = [
  { label: 'Features', href: '/features' },
  { label: 'Blog', href: '/blog' },
  { label: 'About', href: '/about' },
  { label: 'Help', href: '/help' },
]

const FOCUS_RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'

/** The section crossing the upper middle of the screen. */
function useActiveSection() {
  const [active, setActive] = useState('today')
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id)
      },
      { rootMargin: '-35% 0px -60% 0px' }
    )
    for (const { id } of ITEMS) {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [])
  return active
}

/** The signed-in layout (sidebar, top bar, bottom bar), with links to the sections of this page. */
export function HomeShell({ children }: { children: ReactNode }) {
  const active = useActiveSection()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to content
      </a>

      <aside
        aria-label="On this page"
        className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-border bg-background lg:flex"
      >
        <div className="flex h-14 items-center border-b border-border px-3">
          <Logo href="/" size="md" />
        </div>
        <nav aria-label="Sections" className="scrollbar-slim flex-1 overflow-y-auto p-3">
          {SECTIONS.map((section) => (
            <div key={section.title} className="mb-1">
              <p
                className={`px-3 py-2 text-xs font-semibold tracking-wide ${
                  section.items.some((i) => i.id === active) ? 'text-primary' : 'text-foreground-muted'
                }`}
              >
                {section.title}
              </p>
              <div className="space-y-0.5">
                {section.items.map(({ id, label, icon: Icon }) => (
                  <a
                    key={id}
                    href={`#${id}`}
                    aria-current={active === id ? 'true' : undefined}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${FOCUS_RING} focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                      active === id ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-foreground hover:bg-surface'
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" aria-hidden />
                    {label}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="flex items-center gap-3 border-t border-border p-5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <User className="h-[18px] w-[18px]" aria-hidden />
          </span>
          <p className="text-sm font-medium leading-tight">
            Sample account
            <span className="block text-xs font-normal text-foreground/65">Try anything. Nothing is saved.</span>
          </p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-xl"
          onKeyDown={(e) => {
            if (e.key === 'Escape') setMenuOpen(false)
          }}
        >
          <div className="flex h-14 items-center justify-between gap-3 px-4 md:px-6">
            <div className="lg:hidden">
              <Logo href="/" size="sm" />
            </div>
            <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
              {LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`rounded-xl px-3 py-1.5 text-sm font-medium text-foreground/70 transition-colors hover:bg-surface hover:text-foreground ${FOCUS_RING}`}
                >
                  {l.label}
                </Link>
              ))}
            </nav>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Link
                href="/login"
                className={`hidden rounded-xl px-3 py-2 text-sm font-medium hover:bg-surface sm:block ${FOCUS_RING}`}
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className={`rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 ${FOCUS_RING} focus-visible:ring-offset-2 focus-visible:ring-offset-background`}
              >
                Start free
              </Link>
              <button
                type="button"
                aria-expanded={menuOpen}
                aria-controls="home-menu"
                aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                onClick={() => setMenuOpen(!menuOpen)}
                className={`flex h-10 w-10 items-center justify-center rounded-xl hover:bg-surface lg:hidden ${FOCUS_RING}`}
              >
                {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
          {menuOpen && (
            <nav id="home-menu" aria-label="Menu" className="space-y-0.5 border-t border-border bg-background p-3 lg:hidden">
              {[...LINKS, { label: 'Sign in', href: '/login' }].map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`block rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-surface ${l.href === '/login' ? 'sm:hidden' : ''} ${FOCUS_RING}`}
                >
                  {l.label}
                </Link>
              ))}
            </nav>
          )}
        </header>

        {children}
      </div>

      <nav
        aria-label="Sections"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur-xl lg:hidden"
      >
        <div className="flex h-16 items-center justify-around px-2">
          {ITEMS.filter((i) => i.id !== 'faq').map(({ id, label, icon: Icon }) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={active === id ? 'true' : undefined}
              className={`relative flex h-full flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${FOCUS_RING} ${
                active === id ? 'text-primary' : 'text-foreground/65'
              }`}
            >
              {active === id && <span className="absolute top-0 h-0.5 w-12 rounded-full bg-primary" aria-hidden />}
              <Icon className="h-5 w-5" aria-hidden />
              {label.replace(' Timer', '')}
            </a>
          ))}
        </div>
      </nav>
    </div>
  )
}
