'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { api } from '@/lib/api/client'
import { useSidebarFeatures } from '@/lib/hooks/use-sidebar-features'
import { Logo } from '@/components/shared/Logo'
import {
  Menu, X, User, LayoutDashboard, Calendar, CheckSquare, Timer, BookOpen,
  Flame, Award, ShoppingCart, Trophy, Users, Medal, Bell, MessageSquare,
  Settings, LogOut, TrendingUp, Crown, BarChart3, Search, Command,
} from 'lucide-react'

const mobileNavItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/analytics', label: 'Analytics', icon: TrendingUp },
  { href: '/calendar', label: 'Calendar', icon: Calendar },
  { href: '/habits', label: 'Habits', icon: CheckSquare },
  { href: '/focus', label: 'Focus Timer', icon: Timer },
  { href: '/journal', label: 'Journal', icon: BookOpen },
  { href: '/streak', label: 'Streak', icon: Flame },
  { href: '/progress', label: 'Progress', icon: BarChart3 },
  { href: '/achievements', label: 'Badges', icon: Award },
  { href: '/shop', label: 'Shop', icon: ShoppingCart },
  { href: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { href: '/friends', label: 'Friends', icon: Users },
  { href: '/social-leaderboard', label: 'Friends Board', icon: Medal },
  { href: '/profile', label: 'Profile', icon: User },
  { href: '/subscription', label: 'Subscription', icon: Crown },
  { href: '/notifications', label: 'Notifications', icon: Bell },
  { href: '/feedback', label: 'Feedback', icon: MessageSquare },
  { href: '/settings', label: 'Settings', icon: Settings },
]

export function Header() {
  const [showMobileNav, setShowMobileNav] = useState(false)
  const { proRoutes, premiumRoutes, enabledRoutes, managedRoutes } = useSidebarFeatures()
  const router = useRouter()

  const handleLogout = async () => {
    await api.auth.logout()
    router.push('/login')
    router.refresh()
  }

  const openCommandPalette = () => {
    const event = new KeyboardEvent('keydown', { key: 'k', metaKey: true, bubbles: true })
    document.dispatchEvent(event)
  }

  const visibleNavItems = mobileNavItems.filter((item) => {
    if (!managedRoutes.has(item.href)) return true
    return enabledRoutes.has(item.href)
  })

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-border bg-background/80 backdrop-blur-xl px-4 md:px-6">
      {/* Mobile Menu */}
      <button
        onClick={() => setShowMobileNav(!showMobileNav)}
        className="w-10 h-10 rounded-xl flex items-center justify-center text-foreground hover:bg-surface transition-colors lg:hidden"
      >
        <Menu className="h-5 w-5" />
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

      {/* Right Side - Only Theme Toggle */}
      <div className="flex items-center">
        <ThemeToggle />
      </div>

      {/* Mobile Nav */}
      {showMobileNav && (
        <>
          <div className="fixed inset-0 z-40 bg-black/60 dark:bg-black/60" onClick={() => setShowMobileNav(false)} />
          <nav className="fixed inset-y-0 left-0 z-50 w-72 border-r border-border shadow-2xl bg-background">
            <div className="flex h-14 items-center justify-between border-b border-border px-4 bg-surface">
              <span className="text-lg font-semibold text-foreground">Menu</span>
              <button onClick={() => setShowMobileNav(false)} className="w-9 h-9 rounded-xl flex items-center justify-center text-foreground-muted hover:bg-card transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="scrollbar-slim max-h-[calc(100vh-56px)] overflow-y-auto p-3 space-y-0.5 bg-background">
              {visibleNavItems.map((item) => {
                const Icon = item.icon
                return (
                  <Link key={item.href} href={item.href} onClick={() => setShowMobileNav(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-foreground hover:bg-surface">
                    <Icon className="h-[18px] w-[18px] text-foreground-muted" />
                    <span className="flex-1 text-sm font-medium">{item.label}</span>
                    {proRoutes.has(item.href) && <span className="px-1.5 py-0.5 bg-accent-purple/15 text-accent-purple text-[10px] font-semibold rounded-md">PRO</span>}
                    {premiumRoutes.has(item.href) && <span className="px-1.5 py-0.5 bg-accent-warning/15 text-accent-warning text-[10px] font-semibold rounded-md">MAX</span>}
                  </Link>
                )
              })}
              {/* Logout in mobile nav */}
              <div className="border-t border-border mt-2 pt-2">
                <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-red-500 hover:bg-red-500/10">
                  <LogOut className="h-[18px] w-[18px]" />
                  <span className="text-sm font-medium">Logout</span>
                </button>
              </div>
            </div>
          </nav>
        </>
      )}
    </header>
  )
}
