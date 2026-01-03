'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Menu, X, Sparkles, ArrowRight, CheckCircle2, BookOpen, Timer, Zap, Calendar, BarChart3, Sun, Moon, Monitor, Target } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTheme } from '@/components/providers/ThemeProvider'
import { Logo } from '@/components/shared/Logo'
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from '@/components/ui/navigation-menu'
import { cn } from '@/lib/utils/cn'

const productFeatures = [
  {
    title: 'Habit Tracking',
    href: '/habits',
    description: 'Build daily routines that stick with smart reminders.',
    icon: CheckCircle2,
    color: 'text-blue-500',
  },
  {
    title: 'Goal Setting',
    href: '/goals',
    description: 'Set SMART goals and track progress with milestones.',
    icon: Target,
    color: 'text-purple-500',
  },
  {
    title: 'Daily Journal',
    href: '/journal',
    description: 'Reflect daily with guided prompts and mood tracking.',
    icon: BookOpen,
    color: 'text-amber-500',
  },
  {
    title: 'Focus Timer',
    href: '/focus',
    description: 'Deep work sessions with pomodoro-style timer.',
    icon: Timer,
    color: 'text-emerald-500',
  },
  {
    title: 'Analytics',
    href: '/analytics',
    description: 'Insights and trends to optimize your habits.',
    icon: BarChart3,
    color: 'text-cyan-500',
  },
  {
    title: 'Calendar Sync',
    href: '/calendar',
    description: 'Sync with Google Calendar for seamless planning.',
    icon: Calendar,
    color: 'text-pink-500',
  },
]

const companyLinks = [
  { title: 'About Us', href: '/about', description: 'Our mission and story' },
  { title: 'Blog', href: '/blog', description: 'Tips and insights' },
  { title: 'Careers', href: '/careers', description: 'Join our team' },
  { title: 'Contact', href: '/contact', description: 'Get in touch' },
]

export function MarketingHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [bannerVisible, setBannerVisible] = useState(true)
  const { theme, setTheme, resolvedTheme } = useTheme()

  const cycleTheme = () => {
    if (theme === 'dark') setTheme('light')
    else if (theme === 'light') setTheme('system')
    else setTheme('dark')
  }

  useEffect(() => {
    // Check initial scroll position on mount
    setScrolled(window.scrollY > 10)
    
    const handleScroll = () => {
      setScrolled(window.scrollY > 10)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <header 
      className="sticky top-0 z-50 bg-background"
      style={{
        borderBottom: scrolled ? '1px solid var(--border)' : '1px solid transparent',
        boxShadow: scrolled ? '0 4px 6px -1px rgba(0, 0, 0, 0.1)' : 'none',
      }}
    >
      {/* Announcement Bar */}
      <AnimatePresence>
        {bannerVisible && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden bg-gradient-to-r from-primary via-purple-500 to-pink-500"
          >
            <div className="py-2 px-4">
              <div className="mx-auto max-w-6xl flex items-center justify-center gap-3 text-sm text-white">
                <div className="flex items-center gap-2">
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                    className="flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm"
                  >
                    <Sparkles className="h-3 w-3" />
                    New
                  </motion.span>
                  <span className="font-medium">Google Calendar Integration is here!</span>
                </div>
                <Link 
                  href="/calendar" 
                  className="group flex items-center gap-1 font-semibold underline underline-offset-2 decoration-white/50 hover:decoration-white transition-colors"
                >
                  Try it now 
                  <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                </Link>
                <button
                  onClick={() => setBannerVisible(false)}
                  className="ml-2 p-1 rounded-full hover:bg-white/20 transition-colors"
                  aria-label="Close announcement"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        {/* Logo */}
        <Logo href="/" size="md" />

        {/* Desktop Nav */}
        <NavigationMenu className="hidden md:flex">
          <NavigationMenuList>
            <NavigationMenuItem>
              <NavigationMenuLink asChild>
                <Link href="/" className={navigationMenuTriggerStyle()}>
                  Home
                </Link>
              </NavigationMenuLink>
            </NavigationMenuItem>

            <NavigationMenuItem>
              <NavigationMenuTrigger>Product</NavigationMenuTrigger>
              <NavigationMenuContent>
                <div className="w-[550px] p-4">
                  <div className="grid grid-cols-2 gap-3">
                    {productFeatures.map((feature) => {
                      const Icon = feature.icon
                      return (
                        <Link
                          key={feature.title}
                          href={feature.href}
                          className="group flex items-start gap-3 rounded-lg p-3 hover:bg-surface transition-colors"
                        >
                          <div className={cn('mt-0.5 p-2 rounded-lg bg-surface', feature.color)}>
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                              {feature.title}
                            </div>
                            <p className="text-xs text-foreground-muted mt-0.5 line-clamp-1">
                              {feature.description}
                            </p>
                          </div>
                        </Link>
                      )
                    })}
                  </div>
                  <div className="mt-4 pt-4 border-t border-border">
                    <Link
                      href="/dashboard"
                      className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-primary/10 to-purple-500/10 hover:from-primary/20 hover:to-purple-500/20 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-primary/20">
                          <Zap className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-foreground">View Dashboard</div>
                          <p className="text-xs text-foreground-muted">See all features in one place</p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-foreground-muted" />
                    </Link>
                  </div>
                </div>
              </NavigationMenuContent>
            </NavigationMenuItem>

            <NavigationMenuItem>
              <NavigationMenuTrigger>Company</NavigationMenuTrigger>
              <NavigationMenuContent>
                <div className="w-[400px] p-4">
                  <div className="grid gap-2">
                    {companyLinks.map((link) => (
                      <Link
                        key={link.title}
                        href={link.href}
                        className="flex items-center justify-between rounded-lg p-3 hover:bg-surface transition-colors group"
                      >
                        <div>
                          <div className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                            {link.title}
                          </div>
                          <p className="text-xs text-foreground-muted">{link.description}</p>
                        </div>
                        <ArrowRight className="h-4 w-4 text-foreground-muted opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                      </Link>
                    ))}
                  </div>
                </div>
              </NavigationMenuContent>
            </NavigationMenuItem>

            <NavigationMenuItem>
              <NavigationMenuLink asChild>
                <Link href="/pricing" className={navigationMenuTriggerStyle()}>
                  Pricing
                </Link>
              </NavigationMenuLink>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {/* Theme Toggle */}
          <button
            onClick={cycleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-foreground-muted transition-colors hover:bg-surface hover:text-foreground border border-border"
            title={`Theme: ${theme}`}
          >
            {theme === 'system' ? (
              <Monitor className="h-4 w-4" />
            ) : resolvedTheme === 'dark' ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </button>
          <Link 
            href="/login" 
            className="px-4 py-2 text-sm font-medium text-foreground-muted hover:text-foreground transition-colors rounded-lg border border-border hover:border-border-hover hover:bg-surface"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="px-5 py-2.5 text-sm font-semibold text-background bg-foreground hover:bg-foreground/90 rounded-lg transition-all"
          >
            Get started
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <div className="flex items-center gap-2 md:hidden">
          {/* Mobile Theme Toggle */}
          <button
            onClick={cycleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-foreground-muted transition-colors hover:bg-surface hover:text-foreground"
            title={`Theme: ${theme}`}
          >
            {theme === 'system' ? (
              <Monitor className="h-4 w-4" />
            ) : resolvedTheme === 'dark' ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="relative p-2 rounded-xl text-foreground-muted hover:text-foreground hover:bg-surface transition-colors"
          >
            <div className={`transition-all duration-300 ${mobileMenuOpen ? 'rotate-90 opacity-0' : 'rotate-0 opacity-100'}`}>
              <Menu className="h-6 w-6 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
            </div>
            <div className={`transition-all duration-300 ${mobileMenuOpen ? 'rotate-0 opacity-100' : '-rotate-90 opacity-0'}`}>
              <X className="h-6 w-6" />
            </div>
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden overflow-hidden"
          >
            <nav className="border-t border-border bg-background p-4">
              <div className="flex flex-col gap-1">
                <MobileNavLink href="/" onClick={() => setMobileMenuOpen(false)}>
                  Home
                </MobileNavLink>
                <MobileNavLink href="/dashboard" onClick={() => setMobileMenuOpen(false)}>
                  Features
                </MobileNavLink>
                <MobileNavLink href="/pricing" onClick={() => setMobileMenuOpen(false)}>
                  Pricing
                </MobileNavLink>
                <MobileNavLink href="/about" onClick={() => setMobileMenuOpen(false)}>
                  About
                </MobileNavLink>
                <MobileNavLink href="/blog" onClick={() => setMobileMenuOpen(false)}>
                  Blog
                </MobileNavLink>
                
                <div className="h-px bg-border my-3" />
                
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-4 py-3 text-center font-medium text-foreground-muted hover:text-foreground hover:bg-surface transition-colors border border-border"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl bg-foreground px-4 py-3 text-center font-semibold text-background"
                >
                  Get started
                </Link>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}

function MobileNavLink({ href, onClick, children }: { href: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="rounded-xl px-4 py-3 text-foreground-muted hover:text-foreground hover:bg-surface transition-colors font-medium"
    >
      {children}
    </Link>
  )
}
