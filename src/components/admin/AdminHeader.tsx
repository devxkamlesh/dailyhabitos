'use client'

import { useState, useEffect, useRef } from 'react'
import { Menu, LogOut, Search, X, Command, Book, ExternalLink } from 'lucide-react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import {
  LayoutDashboard, Users, Settings, Flag, ShoppingBag, BarChart3, Shield, CreditCard,
  Database, FileText, Megaphone, Award, Target, Flame, Gift, Activity, Server, Layers,
  Globe, Lock, TrendingUp, Clock, Bell, Mail, Zap, AlertTriangle, MessageSquare,
} from 'lucide-react'

interface SearchItem {
  href: string
  label: string
  category: string
  icon: React.ComponentType<{ className?: string }>
  keywords: string[]
}

const searchItems: SearchItem[] = [
  // Overview
  { href: '/admin', label: 'Dashboard', category: 'Overview', icon: LayoutDashboard, keywords: ['home', 'main', 'overview'] },
  { href: '/admin/analytics', label: 'Analytics', category: 'Overview', icon: BarChart3, keywords: ['stats', 'metrics', 'charts'] },
  { href: '/admin/reports', label: 'Reports', category: 'Overview', icon: FileText, keywords: ['export', 'data'] },
  // Users
  { href: '/admin/users', label: 'All Users', category: 'Users', icon: Users, keywords: ['members', 'accounts', 'profiles'] },
  { href: '/admin/admins', label: 'Admin Roles', category: 'Users', icon: Shield, keywords: ['permissions', 'access'] },
  { href: '/admin/subscriptions', label: 'Subscriptions', category: 'Users', icon: CreditCard, keywords: ['plans', 'billing', 'premium'] },
  { href: '/admin/user-rewards', label: 'User Rewards', category: 'Users', icon: Gift, keywords: ['coins', 'xp', 'points'] },
  // Content
  { href: '/admin/habits', label: 'Habit Templates', category: 'Content', icon: Target, keywords: ['templates', 'presets'] },
  { href: '/admin/achievements', label: 'Achievements', category: 'Content', icon: Award, keywords: ['trophies', 'milestones'] },
  { href: '/admin/badges', label: 'Badges', category: 'Content', icon: Award, keywords: ['icons', 'rewards'] },
  { href: '/admin/shop', label: 'Shop Items', category: 'Content', icon: ShoppingBag, keywords: ['store', 'products', 'inventory'] },
  { href: '/admin/streaks', label: 'Streak Config', category: 'Content', icon: Flame, keywords: ['consecutive', 'daily'] },
  { href: '/admin/levels', label: 'Level Config', category: 'Content', icon: TrendingUp, keywords: ['xp', 'progression', 'ranks'] },
  // Engagement
  { href: '/admin/announcements', label: 'Announcements', category: 'Engagement', icon: Megaphone, keywords: ['news', 'updates', 'alerts'] },
  { href: '/admin/notifications', label: 'Push Notifications', category: 'Engagement', icon: Bell, keywords: ['push', 'alerts', 'mobile'] },
  { href: '/admin/emails', label: 'Email Templates', category: 'Engagement', icon: Mail, keywords: ['templates', 'marketing'] },
  { href: '/admin/campaigns', label: 'Campaigns', category: 'Engagement', icon: Zap, keywords: ['marketing', 'outreach', 'automation'] },
  // Moderation
  { href: '/admin/reports-content', label: 'Content Reports', category: 'Moderation', icon: AlertTriangle, keywords: ['flagged', 'abuse', 'spam'] },
  { href: '/admin/feedback', label: 'User Feedback', category: 'Moderation', icon: MessageSquare, keywords: ['reviews', 'suggestions', 'bugs'] },
  { href: '/admin/banned', label: 'Banned Users', category: 'Moderation', icon: Lock, keywords: ['blocked', 'suspended'] },
  // Billing
  { href: '/admin/orders', label: 'Orders', category: 'Billing', icon: CreditCard, keywords: ['purchases', 'payments'] },
  { href: '/admin/transactions', label: 'Transactions', category: 'Billing', icon: Activity, keywords: ['payments', 'history'] },
  { href: '/admin/plans', label: 'Plan Config', category: 'Billing', icon: Layers, keywords: ['pricing', 'tiers', 'subscription'] },
  { href: '/admin/coupons', label: 'Coupons', category: 'Billing', icon: Gift, keywords: ['discounts', 'promo', 'codes'] },
  // System
  { href: '/admin/feature-flags', label: 'Feature Flags', category: 'System', icon: Flag, keywords: ['toggles', 'features', 'rollout'] },
  { href: '/admin/settings', label: 'System Config', category: 'System', icon: Settings, keywords: ['configuration', 'preferences'] },
  { href: '/admin/database', label: 'Database', category: 'System', icon: Database, keywords: ['tables', 'sql', 'data'] },
  { href: '/admin/api-logs', label: 'API Logs', category: 'System', icon: FileText, keywords: ['requests', 'errors', 'debug'] },
  { href: '/admin/cron-jobs', label: 'Cron Jobs', category: 'System', icon: Clock, keywords: ['scheduled', 'tasks', 'automation'] },
  { href: '/admin/health', label: 'System Health', category: 'System', icon: Server, keywords: ['status', 'uptime', 'monitoring'] },
  { href: '/admin/docs', label: 'Documentation', category: 'System', icon: Book, keywords: ['docs', 'help', 'guide', 'api', 'reference'] },
  // Audit
  { href: '/admin/audit-logs', label: 'Audit Logs', category: 'Audit', icon: FileText, keywords: ['history', 'changes', 'tracking'] },
  { href: '/admin/sessions', label: 'Active Sessions', category: 'Audit', icon: Globe, keywords: ['online', 'users', 'activity', 'live'] },
  { href: '/admin/user-analytics', label: 'User Analytics', category: 'Audit', icon: TrendingUp, keywords: ['tracking', 'events', 'heartbeat'] },
  { href: '/admin/security', label: 'Security Settings', category: 'Audit', icon: Lock, keywords: ['auth', 'password', 'protection'] },
]

export function AdminHeader({ onMenuClick }: { onMenuClick?: () => void }) {
  const router = useRouter()
  const pathname = usePathname()
  const supabase = createClient()
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const isDocsPage = pathname === '/admin/docs'

  const filteredItems = searchQuery
    ? searchItems.filter(item =>
        item.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.keywords.some(k => k.includes(searchQuery.toLowerCase()))
      )
    : searchItems

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
      if (e.key === 'Escape') {
        setSearchOpen(false)
        setSearchQuery('')
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    if (searchOpen && inputRef.current) {
      inputRef.current.focus()
    }
  }, [searchOpen])

  useEffect(() => {
    setSelectedIndex(0)
  }, [searchQuery])

  const handleKeyNavigation = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex(i => Math.min(i + 1, filteredItems.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex(i => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && filteredItems[selectedIndex]) {
      router.push(filteredItems[selectedIndex].href)
      setSearchOpen(false)
      setSearchQuery('')
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <>
      <header className="flex h-16 items-center justify-between border-b border-border bg-background px-6">
        <div className="flex items-center gap-4">
          <button 
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg hover:bg-card-hover"
          >
            <Menu className="h-5 w-5 text-foreground" />
          </button>
          <h1 className="text-lg font-semibold text-foreground hidden sm:block">Admin Panel</h1>
        </div>

        {/* Search Bar */}
        <button
          onClick={() => setSearchOpen(true)}
          className="flex items-center gap-3 px-4 py-2 rounded-lg border border-border bg-card hover:bg-card-hover text-foreground-muted text-sm w-64 lg:w-80"
        >
          <Search className="h-4 w-4" />
          <span className="flex-1 text-left">Search pages...</span>
          <kbd className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded bg-background border border-border text-xs">
            <Command className="h-3 w-3" />K
          </kbd>
        </button>

        <div className="flex items-center gap-2">
          {/* Documentation Quick Link */}
          <Link
            href="/admin/docs"
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
              isDocsPage
                ? 'bg-gradient-to-r from-indigo-500/10 to-purple-500/10 text-indigo-400 border border-indigo-500/20'
                : 'text-foreground-muted hover:bg-card-hover hover:text-foreground'
            }`}
          >
            <Book className="h-4 w-4" />
            <span className="hidden sm:inline">Docs</span>
          </Link>
          
          <div className="w-px h-6 bg-border mx-1" />
          
          <button className="p-2 rounded-lg hover:bg-card-hover relative">
            <Bell className="h-5 w-5 text-foreground-muted" />
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-foreground-muted hover:bg-card-hover hover:text-foreground"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {/* Search Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]" onClick={() => setSearchOpen(false)}>
          <div className="absolute inset-0 bg-black/50" />
          <div
            className="relative w-full max-w-xl bg-card border border-border rounded-xl shadow-2xl overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
              <Search className="h-5 w-5 text-foreground-muted" />
              <input
                ref={inputRef}
                type="text"
                placeholder="Search pages, settings, users..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={handleKeyNavigation}
                className="flex-1 bg-transparent text-foreground placeholder:text-foreground-muted outline-none"
              />
              <button onClick={() => setSearchOpen(false)} className="p-1 rounded hover:bg-card-hover">
                <X className="h-4 w-4 text-foreground-muted" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {filteredItems.length === 0 ? (
                <div className="py-8 text-center text-foreground-muted">No results found</div>
              ) : (
                Object.entries(
                  filteredItems.reduce((acc, item) => {
                    if (!acc[item.category]) acc[item.category] = []
                    acc[item.category].push(item)
                    return acc
                  }, {} as Record<string, SearchItem[]>)
                ).map(([category, items]) => (
                  <div key={category} className="mb-2">
                    <div className="px-3 py-1 text-xs font-semibold text-foreground-muted uppercase">{category}</div>
                    {items.map((item, idx) => {
                      const globalIdx = filteredItems.indexOf(item)
                      const Icon = item.icon
                      return (
                        <button
                          key={item.href}
                          onClick={() => {
                            router.push(item.href)
                            setSearchOpen(false)
                            setSearchQuery('')
                          }}
                          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left ${
                            globalIdx === selectedIndex ? 'bg-primary text-white' : 'text-foreground hover:bg-card-hover'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                          <span className="text-sm">{item.label}</span>
                        </button>
                      )
                    })}
                  </div>
                ))
              )}
            </div>
            <div className="flex items-center justify-between px-4 py-2 border-t border-border text-xs text-foreground-muted">
              <div className="flex items-center gap-4">
                <span>↑↓ Navigate</span>
                <span>↵ Select</span>
                <span>Esc Close</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
