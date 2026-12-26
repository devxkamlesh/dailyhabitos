'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowLeft, HeartPulse, LayoutDashboard, Mail, Menu, MessageSquare, Newspaper, Shield, Users, type LucideIcon } from 'lucide-react'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { may, ROLE_WORDS, type Area, type Role } from '@/lib/admin/roles'
import { useDialog } from '@/lib/hooks/use-dialog'

const PAGES: { href: string; label: string; icon: LucideIcon; area: Area }[] = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard, area: 'overview' },
  { href: '/admin/users', label: 'Users', icon: Users, area: 'users' },
  { href: '/admin/blog', label: 'Blog', icon: Newspaper, area: 'blog' },
  { href: '/admin/messages', label: 'Messages', icon: MessageSquare, area: 'messages' },
  { href: '/admin/newsletter', label: 'Newsletter', icon: Mail, area: 'newsletter' },
  { href: '/admin/health', label: 'System health', icon: HeartPulse, area: 'health' },
]
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary'

interface Props { role: Role; name: string; open: number; children: React.ReactNode }

/** `open` is how many messages wait for an answer. */
export function AdminShell({ role, name, open, children }: Props) {
  const [menu, setMenu] = useState(false)
  const inside = <Side role={role} name={name} open={open} onNavigate={() => setMenu(false)} />

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <aside aria-label="Sidebar" className="hidden w-64 shrink-0 border-r border-border bg-background lg:block">{inside}</aside>
      {menu && <Drawer onClose={() => setMenu(false)}>{inside}</Drawer>}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-background px-4 md:px-6">
          <button type="button" onClick={() => setMenu(true)} aria-label="Open the menu" className={`-ml-2 flex h-11 w-11 items-center justify-center rounded-xl text-foreground hover:bg-surface lg:hidden ${FOCUS}`}>
            <Menu className="h-5 w-5" aria-hidden />
          </button>
          <span className="text-sm font-semibold text-foreground lg:hidden">Admin</span>
          <span className="hidden text-sm text-foreground-muted lg:block">Everything you change here is written down.</span>
          <ThemeToggle />
        </header>
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <div className="mx-auto max-w-6xl space-y-6 pb-8">{children}</div>
        </main>
      </div>
    </div>
  )
}

function Drawer({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  const ref = useDialog(onClose)
  return (
    <div className="fixed inset-0 z-50 bg-black/60 lg:hidden" onClick={onClose}>
      <div
        ref={ref} role="dialog" aria-modal="true" aria-label="Menu" tabIndex={-1} onClick={(event) => event.stopPropagation()}
        className="h-full w-72 border-r border-border bg-background shadow-2xl focus:outline-none"
      >
        {children}
      </div>
    </div>
  )
}

function Side({ role, name, open, onNavigate }: Omit<Props, 'children'> & { onNavigate: () => void }) {
  const pathname = usePathname()
  return (
    <div className="flex h-full flex-col">
      <Link href="/admin" onClick={onNavigate} className={`flex h-14 items-center gap-2.5 border-b border-border px-4 ${FOCUS}`}>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary"><Shield className="h-5 w-5 text-white" aria-hidden /></span>
        <span className="font-bold text-foreground">Habitos admin</span>
      </Link>
      <nav aria-label="Admin" className="flex-1 space-y-0.5 overflow-y-auto p-3">
        {PAGES.filter((page) => may(role, page.area)).map(({ href, label, icon: Icon }) => {
          const active = href === '/admin' ? pathname === href : pathname.startsWith(href)
          return (
            <Link
              key={href} href={href} onClick={onNavigate} aria-current={active ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${FOCUS} ${active ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-foreground hover:bg-surface'}`}
            >
              <Icon className="h-[18px] w-[18px]" aria-hidden />
              <span className="flex-1">{label}</span>
              {href === '/admin/messages' && open > 0 && (
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${active ? 'bg-white/20' : 'bg-primary/10 text-primary'}`}>
                  {open}<span className="sr-only"> waiting</span>
                </span>
              )}
            </Link>
          )
        })}
      </nav>
      <div className="border-t border-border p-3">
        <p className="px-3 py-2 text-sm">
          <span className="block truncate font-medium text-foreground">{name}</span>
          <span className="text-foreground-muted">{ROLE_WORDS[role].name}</span>
        </p>
        <Link href="/dashboard" onClick={onNavigate} className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground-muted transition-colors hover:bg-surface hover:text-foreground ${FOCUS}`}>
          <ArrowLeft className="h-4 w-4" aria-hidden />Back to the app
        </Link>
      </div>
    </div>
  )
}
