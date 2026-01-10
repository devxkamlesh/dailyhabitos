'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Users, Settings, Flag, ShoppingBag, BarChart3, Shield, Bell,
  CreditCard, ChevronDown, ChevronRight, ArrowLeft, Database, FileText, Megaphone, Award,
  Target, Flame, Gift, MessageSquare, AlertTriangle, Activity, Server, Lock,
  Mail, Zap, TrendingUp, Clock, FileCode, Layers, Globe, Code,
  Book, Search, Home, PanelLeftClose, PanelLeft, Send, Tag
} from 'lucide-react'

interface NavItem {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
}

interface NavSection {
  id: string
  title: string
  icon: React.ComponentType<{ className?: string }>
  color: string
  items: NavItem[]
}

const adminNavSections: NavSection[] = [
  {
    id: 'overview',
    title: 'Overview',
    icon: LayoutDashboard,
    color: 'text-blue-400',
    items: [
      { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
      { href: '/admin/reports', label: 'Reports', icon: FileText },
    ],
  },
  {
    id: 'users',
    title: 'Users',
    icon: Users,
    color: 'text-green-400',
    items: [
      { href: '/admin/user-hub', label: 'User Hub', icon: Users },
      { href: '/admin/users', label: 'All Users', icon: Users },
      { href: '/admin/admins', label: 'Admin Roles', icon: Shield },
      { href: '/admin/subscriptions', label: 'Subscriptions', icon: CreditCard },
      { href: '/admin/user-rewards', label: 'User Rewards', icon: Gift },
    ],
  },
  {
    id: 'content',
    title: 'Content',
    icon: Target,
    color: 'text-purple-400',
    items: [
      { href: '/admin/blog', label: 'Blog Posts', icon: FileText },
      { href: '/admin/habits', label: 'Habit Templates', icon: Target },
      { href: '/admin/achievements', label: 'Achievements', icon: Award },
      { href: '/admin/badges', label: 'Badges', icon: Award },
      { href: '/admin/tags', label: 'Custom Tags', icon: Tag },
      { href: '/admin/shop', label: 'Shop Items', icon: ShoppingBag },
      { href: '/admin/streaks', label: 'Streak Config', icon: Flame },
      { href: '/admin/levels', label: 'Level Config', icon: TrendingUp },
    ],
  },
  {
    id: 'engagement',
    title: 'Engagement',
    icon: Zap,
    color: 'text-yellow-400',
    items: [
      { href: '/admin/announcements', label: 'Announcements', icon: Megaphone },
      { href: '/admin/notifications', label: 'Push Notifications', icon: Bell },
      { href: '/admin/send-notification', label: 'Send Notification', icon: Send },
      { href: '/admin/send-email', label: 'Send Email', icon: Mail },
      { href: '/admin/newsletter', label: 'Newsletter', icon: Mail },
      { href: '/admin/features', label: 'Feature Requests', icon: Flag },
      { href: '/admin/emails', label: 'Email Templates', icon: Mail },
      { href: '/admin/campaigns', label: 'Campaigns', icon: Zap },
    ],
  },
  {
    id: 'moderation',
    title: 'Moderation',
    icon: AlertTriangle,
    color: 'text-orange-400',
    items: [
      { href: '/admin/contacts', label: 'Contact Messages', icon: MessageSquare },
      { href: '/admin/reports-content', label: 'Content Reports', icon: AlertTriangle },
      { href: '/admin/feedback', label: 'User Feedback', icon: MessageSquare },
      { href: '/admin/banned', label: 'Banned Users', icon: Lock },
    ],
  },
  {
    id: 'billing',
    title: 'Billing',
    icon: CreditCard,
    color: 'text-emerald-400',
    items: [
      { href: '/admin/orders', label: 'Orders', icon: CreditCard },
      { href: '/admin/transactions', label: 'Transactions', icon: Activity },
      { href: '/admin/plans', label: 'Plan Config', icon: Layers },
      { href: '/admin/coupons', label: 'Coupons', icon: Gift },
    ],
  },
  {
    id: 'system',
    title: 'System',
    icon: Server,
    color: 'text-cyan-400',
    items: [
      { href: '/admin/apis', label: 'API Dashboard', icon: Activity },
      { href: '/admin/feature-flags', label: 'Feature Flags', icon: Flag },
      { href: '/admin/settings', label: 'System Config', icon: Settings },
      { href: '/admin/tracking', label: 'Tracking Codes', icon: Code },
      { href: '/admin/database', label: 'Database', icon: Database },
      { href: '/admin/api-logs', label: 'API Logs', icon: FileCode },
      { href: '/admin/cron-jobs', label: 'Cron Jobs', icon: Clock },
      { href: '/admin/health', label: 'System Health', icon: Server },
      { href: '/admin/docs', label: 'Documentation', icon: Book },
    ],
  },
  {
    id: 'audit',
    title: 'Audit',
    icon: FileText,
    color: 'text-pink-400',
    items: [
      { href: '/admin/audit-logs', label: 'Audit Logs', icon: FileText },
      { href: '/admin/sessions', label: 'Active Sessions', icon: Globe },
      { href: '/admin/user-analytics', label: 'User Analytics', icon: TrendingUp },
      { href: '/admin/security', label: 'Security Settings', icon: Lock },
    ],
  },
]

const quickAccessItems = [
  { href: '/admin', label: 'Dashboard', icon: Home },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/docs', label: 'Docs', icon: Book },
]

function NavSectionComponent({ 
  section, 
  isOpen, 
  onToggle,
  isCompact,
  onNavigate
}: { 
  section: NavSection
  isOpen: boolean
  onToggle: () => void
  isCompact: boolean
  onNavigate?: () => void
}) {
  const pathname = usePathname()
  const hasActiveItem = section.items.some(item => pathname === item.href)
  const SectionIcon = section.icon

  if (isCompact) {
    return (
      <div className="mb-1">
        {section.items.map(item => {
          const Icon = item.icon
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              title={item.label}
              onClick={onNavigate}
              className={`flex items-center justify-center p-2.5 rounded-xl mb-0.5 transition-all duration-200 ease-out ${
                isActive 
                  ? 'bg-primary text-white shadow-lg shadow-primary/25 scale-105' 
                  : 'text-foreground-muted hover:bg-surface hover:text-foreground hover:scale-105'
              }`}
            >
              <Icon className="h-[18px] w-[18px]" />
            </Link>
          )
        })}
      </div>
    )
  }

  return (
    <div className="mb-0.5">
      <button
        onClick={onToggle}
        className={`flex w-full items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-200 ease-out ${
          hasActiveItem 
            ? 'text-foreground bg-surface shadow-sm' 
            : 'text-foreground-muted hover:text-foreground hover:bg-surface/50'
        }`}
      >
        <SectionIcon className={`h-4 w-4 transition-colors duration-200 ${section.color}`} />
        <span className="flex-1 text-left">{section.title}</span>
        <span className="text-[10px] text-foreground-muted/70 bg-surface/80 px-1.5 py-0.5 rounded-md font-normal">{section.items.length}</span>
        <ChevronDown className={`h-3.5 w-3.5 text-foreground-muted transition-transform duration-300 ease-out ${isOpen ? 'rotate-0' : '-rotate-90'}`} />
      </button>
      
      <div 
        className={`overflow-hidden transition-all duration-300 ease-out ${
          isOpen ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="mt-1 ml-3 pl-3 border-l-2 border-border/50 space-y-0.5">
          {section.items.map((item, index) => {
            const Icon = item.icon
            const isActive = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                style={{ transitionDelay: isOpen ? `${index * 30}ms` : '0ms' }}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition-all duration-200 ease-out ${
                  isActive
                    ? 'bg-primary text-white font-medium shadow-md shadow-primary/20 translate-x-1'
                    : 'text-foreground-muted hover:bg-surface hover:text-foreground hover:translate-x-1'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}

interface AdminSidebarProps {
  isMobile?: boolean
  onNavigate?: () => void
}

export function AdminSidebar({ isMobile = false, onNavigate }: AdminSidebarProps) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [openSections, setOpenSections] = useState<Set<string>>(() => {
    const activeSection = adminNavSections.find(s => s.items.some(i => pathname === i.href))
    return new Set(activeSection ? [activeSection.id, 'overview'] : ['overview'])
  })

  useEffect(() => {
    const activeSection = adminNavSections.find(s => s.items.some(i => pathname === i.href))
    if (activeSection && !openSections.has(activeSection.id)) {
      setOpenSections(prev => new Set([...prev, activeSection.id]))
    }
  }, [pathname])

  const toggleSection = (id: string) => {
    setOpenSections(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const expandAll = () => setOpenSections(new Set(adminNavSections.map(s => s.id)))
  const collapseAll = () => setOpenSections(new Set())

  const filteredSections = searchQuery
    ? adminNavSections.map(section => ({
        ...section,
        items: section.items.filter(item => 
          item.label.toLowerCase().includes(searchQuery.toLowerCase())
        )
      })).filter(section => section.items.length > 0)
    : adminNavSections

  // Mobile view - simplified sidebar content
  if (isMobile) {
    return (
      <div className="flex flex-col h-[calc(100vh-56px)] overflow-y-auto bg-[#030303]">
        {/* Search */}
        <div className="p-3 border-b border-border bg-[#030303]">
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-foreground-muted" />
            <input
              type="text"
              placeholder="Search menu..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-border bg-[#000000] text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-0.5 bg-[#030303]">
          {filteredSections.map(section => (
            <NavSectionComponent
              key={section.id}
              section={section}
              isOpen={searchQuery ? true : openSections.has(section.id)}
              onToggle={() => toggleSection(section.id)}
              isCompact={false}
              onNavigate={onNavigate}
            />
          ))}
        </nav>

        {/* Footer */}
        <div className="border-t border-border p-3 bg-[#030303]">
          <Link
            href="/dashboard"
            onClick={onNavigate}
            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground-muted hover:bg-surface hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to App</span>
          </Link>
        </div>
      </div>
    )
  }

  // Collapsed view
  if (collapsed) {
    return (
      <aside className="hidden h-screen w-[72px] flex-shrink-0 border-r border-border bg-card lg:flex flex-col transition-all duration-300 ease-out">
        <div className="flex h-14 items-center justify-center border-b border-border">
          <Link href="/admin" className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary/70 shadow-lg shadow-primary/25 transition-transform duration-200 hover:scale-110">
            <Shield className="h-5 w-5 text-white" />
          </Link>
        </div>

        <div className="p-2 border-b border-border">
          {quickAccessItems.map(item => {
            const Icon = item.icon
            const isActive = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                className={`flex items-center justify-center p-2.5 rounded-xl mb-1 transition-all duration-200 ease-out ${
                  isActive 
                    ? 'bg-primary text-white shadow-lg shadow-primary/25 scale-105' 
                    : 'text-foreground-muted hover:bg-surface hover:text-foreground hover:scale-105'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
              </Link>
            )
          })}
        </div>

        <nav className="flex-1 overflow-y-auto p-2 scrollbar-thin">
          {adminNavSections.map(section => (
            <NavSectionComponent
              key={section.id}
              section={section}
              isOpen={false}
              onToggle={() => {}}
              isCompact={true}
            />
          ))}
        </nav>

        <div className="border-t border-border p-2">
          <button
            onClick={() => setCollapsed(false)}
            className="flex items-center justify-center w-full p-2.5 rounded-xl text-foreground-muted hover:bg-surface hover:text-foreground transition-all duration-200 ease-out hover:scale-105"
            title="Expand sidebar"
          >
            <PanelLeft className="h-[18px] w-[18px]" />
          </button>
        </div>
      </aside>
    )
  }

  return (
    <aside className="hidden h-screen w-64 flex-shrink-0 border-r border-border bg-card lg:flex flex-col transition-all duration-300 ease-out">
      {/* Header */}
      <div className="flex h-14 items-center justify-between border-b border-border px-3">
        <Link href="/admin" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-primary/70 shadow-lg shadow-primary/25 transition-transform duration-200 group-hover:scale-110">
            <Shield className="h-5 w-5 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold text-foreground leading-tight">Admin</span>
            <span className="text-[10px] text-foreground-muted">Control Panel</span>
          </div>
        </Link>
        <button
          onClick={() => setCollapsed(true)}
          className="p-1.5 rounded-lg text-foreground-muted hover:bg-surface hover:text-foreground transition-all duration-200 ease-out hover:scale-110"
          title="Collapse sidebar"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>

      {/* Search */}
      <div className="p-3 border-b border-border">
        <div className="relative group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-foreground-muted transition-colors duration-200 group-focus-within:text-primary" />
          <input
            type="text"
            placeholder="Search menu..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-border bg-surface text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/50 transition-all duration-200"
          />
        </div>
      </div>

      {/* Quick Access */}
      <div className="px-3 py-2 border-b border-border">
        <div className="flex items-center gap-1">
          {quickAccessItems.map(item => {
            const Icon = item.icon
            const isActive = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex-1 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ease-out ${
                  isActive 
                    ? 'bg-primary text-white shadow-md shadow-primary/20' 
                    : 'text-foreground-muted hover:bg-surface hover:text-foreground'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            )
          })}
        </div>
      </div>

      {/* Quick Actions */}
      {!searchQuery && (
        <div className="flex items-center gap-1 px-3 py-1.5 border-b border-border">
          <button
            onClick={expandAll}
            className="flex-1 px-2 py-1 text-[10px] text-foreground-muted hover:text-foreground hover:bg-surface rounded-lg transition-all duration-200"
          >
            Expand All
          </button>
          <div className="w-px h-3 bg-border" />
          <button
            onClick={collapseAll}
            className="flex-1 px-2 py-1 text-[10px] text-foreground-muted hover:text-foreground hover:bg-surface rounded-lg transition-all duration-200"
          >
            Collapse All
          </button>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-0.5 scrollbar-thin">
        {filteredSections.map(section => (
          <NavSectionComponent
            key={section.id}
            section={section}
            isOpen={searchQuery ? true : openSections.has(section.id)}
            onToggle={() => toggleSection(section.id)}
            isCompact={false}
          />
        ))}
        
        {searchQuery && filteredSections.length === 0 && (
          <div className="py-8 text-center text-foreground-muted text-sm animate-fade-in">
            No results for "{searchQuery}"
          </div>
        )}
      </nav>

      {/* Footer */}
      <div className="border-t border-border p-3">
        <Link
          href="/dashboard"
          className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground-muted hover:bg-surface hover:text-foreground transition-all duration-200 ease-out hover:translate-x-1"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to App</span>
        </Link>
      </div>
    </aside>
  )
}
