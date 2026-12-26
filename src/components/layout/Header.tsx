'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { useAuth } from '@/components/providers/AuthProvider'
import { Logo } from '@/components/shared/Logo'
import { RunningTimer } from '@/components/features/focus/RunningTimer'
import {
  Menu, X, User, LayoutDashboard, CheckSquare, Timer, BookOpen,
  MessageSquare,
  Settings, LogOut, TrendingUp, Search, Command, Shield,
} from 'lucide-react'
import { Drawer } from '@/components/ui/Drawer'

const mobileNavItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/analytics', label: 'Insights', icon: TrendingUp },
  { href: '/habits', label: 'Habits', icon: CheckSquare },
  { href: '/focus', label: 'Focus Timer', icon: Timer },
  { href: '/journal', label: 'Journal', icon: BookOpen },
  { href: '/profile', label: 'Profile', icon: User },
  { href: '/feedback', label: 'Feedback', icon: MessageSquare },
  { href: '/settings', label: 'Settings', icon: Settings },
]

export function Header() {
  const [showMobileNav, setShowMobileNav] = useState(false)
  const router = useRouter()
  const { user, signOut } = useAuth()

  const handleLogout = async () => {
    // Goes through the provider rather than the raw API call, so the shared auth
    // state clears too. Calling the endpoint directly left the sidebar still
    // showing the signed-out user's name until a hard reload.
    await signOut()
    router.push('/login')
    router.refresh()
  }

  const openCommandPalette = () => {
    const event = new KeyboardEvent('keydown', { key: 'k', metaKey: true, bubbles: true })
    document.dispatchEvent(event)
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-border bg-background/80 backdrop-blur-xl px-4 md:px-6">
      {/* Mobile Menu */}
      <button
        type="button" aria-label="Open the menu" aria-expanded={showMobileNav}
        onClick={() => setShowMobileNav(!showMobileNav)}
        className="w-10 h-10 rounded-xl flex items-center justify-center text-foreground hover:bg-surface transition-colors lg:hidden"
      >
        <Menu className="h-5 w-5" aria-hidden />
      </button>

      {/* Mobile Logo */}
      <div className="lg:hidden">
        <Logo href="/dashboard" size="sm" showText={false} />
      </div>

      {/* Search Button - Desktop */}
      <button
        onClick={openCommandPalette}
        className="hidden lg:flex items-center gap-3 px-3 py-1.5 rounded-xl border border-border bg-surface hover:bg-card text-foreground-muted text-sm transition-colors"
      >
        <Search size={16} />
        <span>Search pages...</span>
        <kbd className="ml-4 flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-card border border-border text-xs font-mono">
          <Command size={10} />K
        </kbd>
      </button>

      {/* Right Side */}
      <div className="flex items-center gap-2">
        <RunningTimer />
        <ThemeToggle />
      </div>

      {/* Mobile Nav */}
      {showMobileNav && (
        <Drawer onClose={() => setShowMobileNav(false)}>
          <div className="flex h-14 items-center justify-between border-b border-border bg-surface px-4">
            <span className="text-lg font-semibold text-foreground">Menu</span>
            <button type="button" aria-label="Close the menu" onClick={() => setShowMobileNav(false)} className="-mr-2 flex h-11 w-11 items-center justify-center rounded-xl text-foreground-muted transition-colors hover:bg-card">
              <X className="h-5 w-5" aria-hidden />
            </button>
          </div>
          <nav aria-label="Main" className="scrollbar-slim max-h-[calc(100dvh-56px)] space-y-0.5 overflow-y-auto p-3">
            {[...mobileNavItems, ...(user?.isAdmin ? [{ href: '/admin', label: 'Admin', icon: Shield }] : [])].map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} onClick={() => setShowMobileNav(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-foreground hover:bg-surface">
                <Icon className="h-[18px] w-[18px] text-foreground-muted" aria-hidden />
                <span className="flex-1 text-sm font-medium">{label}</span>
              </Link>
            ))}
            <div className="mt-2 border-t border-border pt-2">
              <button type="button" onClick={handleLogout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-accent-error hover:bg-red-500/10">
                <LogOut className="h-[18px] w-[18px]" aria-hidden />
                <span className="text-sm font-medium">Logout</span>
              </button>
            </div>
          </nav>
        </Drawer>
      )}
    </header>
  )
}
