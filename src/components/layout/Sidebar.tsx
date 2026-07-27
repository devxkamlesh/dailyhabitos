'use client'

import { useState, useEffect, memo } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard, CheckSquare, Timer, BookOpen, TrendingUp,
  Award, ShoppingCart, Trophy, Users, Bell,
  MessageSquare, Settings, ChevronDown, User, Crown, Package,
  LogOut, ListTodo, ChevronLeft, ChevronRight, BrainCircuit,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useSidebarFeatures } from '@/lib/hooks/use-sidebar-features'
import { useAuth } from '@/components/providers/AuthProvider'
import { useRewards } from '@/lib/hooks/use-rewards'
import { calculateLevelFromXP } from '@/lib/utils/level-calculator'
import { api } from '@/lib/api/client'
import { UserAvatar } from '@/components/shared/UserAvatar'
import { Logo } from '@/components/shared/Logo'
import type { AvatarStyle } from '@/components/features/shop/assets/DiceBearAvatars'

/**
 * The icon slot accepts the svg props lucide actually takes, so decorative icons can
 * be marked `aria-hidden` without a cast. Every icon here is decorative: the label
 * next to it, or the link's aria-label when collapsed, carries the meaning.
 */
interface NavItem {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string; strokeWidth?: number; 'aria-hidden'?: boolean }>
}
interface NavSection { title: string; items: NavItem[] }

const navSections: NavSection[] = [
  { title: 'Overview', items: [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/progress', label: 'Insights', icon: TrendingUp },
  ]},
  { title: 'Habits & Goals', items: [
    { href: '/habits', label: 'Habits', icon: CheckSquare },
    { href: '/tasks', label: 'Tasks', icon: ListTodo },
    { href: '/focus', label: 'Focus Timer', icon: Timer },
    { href: '/journal', label: 'Journal', icon: BookOpen },
    { href: '/my-roadmap', label: 'My Roadmap', icon: BrainCircuit },
  ]},
  { title: 'Achievements', items: [
    { href: '/achievements', label: 'Badges', icon: Award },
    { href: '/inventory', label: 'Inventory', icon: Package },
    { href: '/shop', label: 'Shop', icon: ShoppingCart },
  ]},
  { title: 'Social', items: [
    { href: '/friends', label: 'Friends', icon: Users },
    { href: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  ]},
  { title: 'Account', items: [
    { href: '/profile', label: 'Profile', icon: User },
    { href: '/subscription', label: 'Subscription', icon: Crown },
    { href: '/notifications', label: 'Notifications', icon: Bell },
    { href: '/feedback', label: 'Feedback', icon: MessageSquare },
    { href: '/settings', label: 'Settings', icon: Settings },
  ]},
]

const NavSectionComponent = memo(function NavSectionComponent({
  section, enabledRoutes, managedRoutes, planTags, isOpen, onToggle, pathname, index, isCollapsed
}: {
  section: NavSection
  enabledRoutes: Set<string>
  managedRoutes: Set<string>
  planTags: Map<string, 'pro' | 'premium' | null>
  isOpen: boolean
  onToggle: () => void
  pathname: string
  index: number
  isCollapsed: boolean
}) {
  const visibleItems = section.items.filter((item) => {
    if (managedRoutes.has(item.href)) return enabledRoutes.has(item.href)
    return true
  })

  if (visibleItems.length === 0) return null
  const hasActiveItem = visibleItems.some((item) => pathname === item.href)

  // Collapsed view - show only icons
  if (isCollapsed) {
    return (
      <div className="mb-2 space-y-1">
        {visibleItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href
          const planTag = planTags.get(item.href)

          return (
            <div key={item.href} className="relative group">
              {/*
                Collapsed, the visible label is a hover-only tooltip, which a screen
                reader and a keyboard user never see. aria-label is the only name this
                link has.
              */}
              <Link
                href={item.href}
                aria-label={planTag ? `${item.label} (${planTag === 'pro' ? 'Pro' : 'Premium'} plan)` : item.label}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center justify-center rounded-xl p-3 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                  isActive 
                    ? 'bg-primary text-white shadow-lg shadow-primary/20' 
                    : 'text-foreground hover:bg-surface'
                }`}
              >
                <Icon className="h-7 w-7" strokeWidth={1.5} aria-hidden />
              </Link>
              {/* Tooltip. Decorative duplicate of the aria-label above. */}
              <div aria-hidden className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2 py-1 bg-card border border-border rounded-lg shadow-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                <span className="text-xs font-medium text-foreground">{item.label}</span>
                {planTag && (
                  <span className={`ml-1.5 px-1 py-0.5 text-[9px] font-semibold rounded ${
                    planTag === 'pro' ? 'bg-accent-purple/15 text-accent-purple' : 'bg-accent-warning/15 text-accent-warning'
                  }`}>
                    {planTag === 'pro' ? 'PRO' : 'MAX'}
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  // Expanded view - show full navigation
  return (
    <div className="mb-1">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className={`flex w-full items-center justify-between px-3 py-2 text-xs font-semibold tracking-wide rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
          hasActiveItem ? 'text-primary' : 'text-foreground-muted hover:text-foreground'
        }`}
      >
        <span>{section.title}</span>
        <motion.div
          aria-hidden
          animate={{ rotate: isOpen ? 0 : -90 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </motion.div>
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="mt-0.5 space-y-0.5">
              {visibleItems.map((item) => {
                const Icon = item.icon
                const isActive = pathname === item.href
                const planTag = planTags.get(item.href)

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                      isActive 
                        ? 'bg-primary text-white shadow-lg shadow-primary/20' 
                        : 'text-foreground hover:bg-surface hover:scale-[1.02]'
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" aria-hidden />
                    <span className="flex-1">{item.label}</span>
                    {planTag === 'pro' && !isActive && (
                      <span className="px-1.5 py-0.5 bg-accent-purple/15 text-accent-purple text-[10px] font-semibold rounded-md">PRO</span>
                    )}
                    {planTag === 'premium' && !isActive && (
                      <span className="px-1.5 py-0.5 bg-accent-warning/15 text-accent-warning text-[10px] font-semibold rounded-md">MAX</span>
                    )}
                  </Link>
                )
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
})


export function Sidebar() {
  const { enabledRoutes, managedRoutes, planTags } = useSidebarFeatures()
  const { user, signOut } = useAuth()
  const { rewards } = useRewards()
  const [openSections, setOpenSections] = useState<string[]>(['Overview', 'Habits & Goals'])
  const [mounted, setMounted] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [avatarConfig, setAvatarConfig] = useState<{ style: AvatarStyle; seed: string } | null>(null)
  const [displayName, setDisplayName] = useState<string | null>(null)
  const pathname = usePathname()
  const router = useRouter()

  // Handle client-side mounting and load collapse preference
  useEffect(() => {
    setMounted(true)
    const savedCollapsed = localStorage.getItem('sidebar_collapsed')
    if (savedCollapsed === 'true') {
      setIsCollapsed(true)
    }
    
    // Auto-collapse on tablets
    const handleResize = () => {
      if (window.innerWidth < 1024 && window.innerWidth >= 768) {
        setIsCollapsed(true)
      }
    }
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Keyboard shortcut (Cmd/Ctrl + B)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'b') {
        e.preventDefault()
        toggleCollapse()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isCollapsed])

  const toggleCollapse = () => {
    const newCollapsed = !isCollapsed
    setIsCollapsed(newCollapsed)
    localStorage.setItem('sidebar_collapsed', String(newCollapsed))
  }

  // Avatar config and display name live on user_profile, which the browser cannot
  // read directly any more. GET /api/profile returns both, resolved from the session
  // cookie server-side, so there is no user id to pass.
  useEffect(() => {
    if (!user?.id) return

    let cancelled = false

    const fetchProfileData = async () => {
      const response = await api.profile.get()
      if (cancelled || !response.success || !response.data) return

      const profile = response.data
      if (profile.avatar_config) {
        setAvatarConfig(profile.avatar_config as { style: AvatarStyle; seed: string })
      }
      // Priority: display_name → username → fullName from auth → email
      setDisplayName(
        profile.display_name || profile.username || user.fullName || user.email?.split('@')[0] || 'User'
      )
    }

    void fetchProfileData()

    return () => {
      cancelled = true
    }
  }, [user?.id, user?.fullName, user?.email])

  useEffect(() => {
    if (!mounted) return
    const activeSection = navSections.find(s => s.items.some(i => pathname === i.href))
    if (activeSection && !openSections.includes(activeSection.title)) {
      setOpenSections(prev => [...prev, activeSection.title])
    }
  }, [pathname, mounted, openSections])

  const toggleSection = (title: string) => {
    setOpenSections(prev => prev.includes(title) ? prev.filter(t => t !== title) : [...prev, title])
  }

  const handleLogout = async () => {
    // Deletes the session row server-side, not just a local cookie, so the token
    // is dead even if a copy of it was captured.
    await signOut()
    router.push('/login')
    router.refresh()
  }

  // Get user initials for avatar
  const getInitials = () => {
    if (user?.fullName) {
      return user.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    }
    if (user?.email) {
      return user.email[0].toUpperCase()
    }
    return 'U'
  }

  // Get display name - use fetched displayName from user_profile, fallback to auth data
  const getDisplayName = () => {
    if (displayName) return displayName
    if (user?.fullName) return user.fullName
    if (user?.email) return user.email.split('@')[0]
    return 'User'
  }

  // Prevent hydration mismatch by not rendering until mounted
  if (!mounted) {
    return (
      <aside aria-label="Sidebar" aria-busy="true" className="hidden h-screen w-64 flex-shrink-0 border-r border-border bg-background lg:block">
        <div className="flex h-full flex-col">
          {/* Logo Skeleton */}
          <div className="flex h-14 items-center border-b border-border px-5">
            <Logo href="/dashboard" size="md" animated={false} />
          </div>
          
          {/* Navigation Skeleton */}
          <div className="flex-1 overflow-y-auto p-3 space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="space-y-2">
                <div className="h-6 w-24 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                <div className="space-y-1">
                  {[1, 2, 3].map((j) => (
                    <div key={j} className="h-9 rounded-xl bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* User Skeleton */}
          <div className="border-t border-border p-4">
            <div className="flex items-center gap-3 px-2 py-2">
              <div className="h-9 w-9 rounded-full bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-24 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
                <div className="h-3 w-32 rounded bg-gradient-to-r from-background via-background/50 to-background bg-[length:200%_100%] animate-shimmer" />
              </div>
            </div>
          </div>
        </div>
        <style jsx global>{`
          @keyframes shimmer {
            0% { background-position: -200% 0; }
            100% { background-position: 200% 0; }
          }
          .animate-shimmer {
            animation: shimmer 2s infinite linear;
          }
        `}</style>
      </aside>
    )
  }

  return (
    <aside aria-label="Sidebar" className={`hidden h-screen flex-shrink-0 border-r border-border bg-background lg:block transition-[width] duration-200 ease-in-out ${
      isCollapsed ? 'w-20' : 'w-64'
    }`}>
      <div className="flex h-full flex-col">
        {/* Logo with Collapse Button */}
        <div className="flex h-14 items-center border-b border-border px-3 justify-between">
          {!isCollapsed && <Logo href="/dashboard" size="md" />}
          <button
            type="button"
            onClick={toggleCollapse}
            aria-label={isCollapsed ? 'Expand sidebar (Ctrl+B)' : 'Collapse sidebar (Ctrl+B)'}
            aria-expanded={!isCollapsed}
            className={`p-2 rounded-lg hover:bg-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${isCollapsed ? 'mx-auto' : ''}`}
            title={isCollapsed ? 'Expand sidebar (Ctrl+B)' : 'Collapse sidebar (Ctrl+B)'}
          >
            {isCollapsed ? (
              <ChevronRight className="h-5 w-5 text-foreground-muted" aria-hidden />
            ) : (
              <ChevronLeft className="h-5 w-5 text-foreground-muted" aria-hidden />
            )}
          </button>
        </div>

        {/* Navigation */}
        <nav aria-label="Main" className="flex-1 overflow-y-auto scrollbar-slim p-3">
          {navSections.map((section, index) => (
            <NavSectionComponent 
              key={section.title} 
              section={section}
              enabledRoutes={enabledRoutes}
              managedRoutes={managedRoutes}
              planTags={planTags}
              isOpen={openSections.includes(section.title)}
              onToggle={() => toggleSection(section.title)}
              pathname={pathname}
              index={index}
              isCollapsed={isCollapsed}
            />
          ))}
        </nav>

        {/* User */}
        <div className="border-t border-border p-3 space-y-2">
          {isCollapsed ? (
            // Collapsed user section - avatar only with tooltip
            <div className="relative group">
              <div className="flex items-center justify-center p-2 rounded-xl hover:bg-surface transition-colors cursor-pointer">
                <UserAvatar
                  userId={user?.id}
                  email={user?.email}
                  displayName={user?.fullName}
                  avatarConfig={avatarConfig}
                  size={44}
                />
              </div>
              {/* Tooltip */}
              <div className="absolute left-full ml-2 bottom-0 px-2 py-1.5 bg-card border border-border rounded-lg shadow-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                <p className="text-xs font-medium text-foreground">{getDisplayName()}</p>
                <p className="text-[10px] text-foreground-muted">
                  Level {calculateLevelFromXP(rewards?.totalXp ?? rewards?.xp ?? 0).level} • {rewards?.totalXp ?? rewards?.xp ?? 0} XP
                </p>
              </div>
            </div>
          ) : (
            // Expanded user section
            <div className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-surface transition-colors cursor-pointer">
              <UserAvatar
                userId={user?.id}
                email={user?.email}
                displayName={user?.fullName}
                avatarConfig={avatarConfig}
                size={36}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{getDisplayName()}</p>
                <p className="text-xs text-foreground-muted truncate">
                  Level {calculateLevelFromXP(rewards?.totalXp ?? rewards?.xp ?? 0).level} • {rewards?.totalXp ?? rewards?.xp ?? 0} XP
                </p>
              </div>
            </div>
          )}
          
          {/* Logout */}
          {isCollapsed ? (
            <div className="relative group">
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Logout"
                className="w-full flex items-center justify-center rounded-xl p-3 text-accent-error hover:bg-accent-error/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-error"
              >
                <LogOut className="h-7 w-7" strokeWidth={1.5} aria-hidden />
              </button>
              {/* Tooltip. Decorative duplicate of the aria-label above. */}
              <div aria-hidden className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2 py-1 bg-card border border-border rounded-lg shadow-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                <span className="text-xs font-medium text-accent-error">Logout</span>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm text-accent-error hover:bg-accent-error/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-error"
            >
              <LogOut className="h-4 w-4" aria-hidden />
              <span>Logout</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  )
}
