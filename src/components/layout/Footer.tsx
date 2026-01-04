'use client'

import Link from 'next/link'
import { useState } from 'react'
import { X, Linkedin, Github, Instagram, Mail, ArrowRight, Loader2 } from 'lucide-react'
import { Logo } from '@/components/shared/Logo'

const productLinks = [
  { label: 'Habit Tracking', href: '/features/habits' },
  { label: 'Goal Setting', href: '/features/goals' },
  { label: 'Daily Journal', href: '/features/journal' },
  { label: 'Focus Timer', href: '/features/focus' },
  { label: 'Analytics', href: '/features/analytics' },
  { label: 'Calendar Sync', href: '/features/calendar' },
]

const companyLinks = [
  { label: 'About Us', href: '/about' },
  { label: 'Blog', href: '/blog' },
  { label: 'Careers', href: '/careers' },
  { label: 'Press Kit', href: '/press' },
  { label: 'Contact', href: '/contact' },
]

const resourceLinks = [
  { label: 'Help Center', href: '/help' },
  { label: 'Community', href: '/community' },
  { label: 'API Docs', href: '/docs/api' },
  { label: 'Status', href: '/status' },
  { label: 'Changelog', href: '/changelog' },
]

const legalLinks = [
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Terms of Service', href: '/terms' },
  { label: 'Cookie Policy', href: '/cookies' },
  { label: 'GDPR', href: '/gdpr' },
]

const socialLinks = [
  { icon: X, href: 'https://twitter.com/habitosapp', label: 'Twitter' },
  { icon: Instagram, href: 'https://instagram.com/habitosapp', label: 'Instagram' },
  { icon: Github, href: 'https://github.com/habitosapp', label: 'GitHub' },
  { icon: Linkedin, href: 'https://linkedin.com/company/habitos', label: 'LinkedIn' },
]

export function Footer() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || status === 'loading') return

    setStatus('loading')
    setMessage('')

    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, source: 'footer' }),
      })

      const data = await res.json()

      if (!res.ok) {
        setStatus('error')
        setMessage(data.error || 'Something went wrong')
        return
      }

      setStatus('success')
      setMessage(data.message || 'Successfully subscribed!')
      setEmail('')
    } catch {
      setStatus('error')
      setMessage('Something went wrong. Please try again.')
    }
  }

  return (
    <footer className="relative w-full border-t border-border bg-background overflow-hidden">
      {/* Main Footer Content */}
      <div className="max-w-6xl mx-auto px-4 pt-16 pb-8">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-8 lg:gap-12">
          {/* Brand & Newsletter Column */}
          <div className="col-span-2">
            <div className="mb-4">
              <Logo href="/" size="md" />
            </div>
            <p className="text-foreground-muted text-sm mb-6 max-w-xs">
              Build habits that stick. Track your progress, achieve your goals, and become the best version of yourself.
            </p>
            
            {/* Newsletter - with id for anchor link */}
            <div id="newsletter" className="mb-6 scroll-mt-24">
              <h4 className="text-foreground font-semibold text-sm mb-3 flex items-center gap-2">
                <Mail className="w-4 h-4 text-accent-primary" />
                Stay in the loop
              </h4>
              {status === 'success' ? (
                <div className="flex items-center gap-2 text-accent-success text-sm font-medium py-2">
                  <span className="w-2 h-2 rounded-full bg-accent-success" />
                  {message}
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="space-y-2">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email"
                      className="flex-1 min-w-0 bg-surface border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                      required
                      disabled={status === 'loading'}
                    />
                    <button
                      type="submit"
                      disabled={status === 'loading'}
                      className="bg-primary hover:bg-primary/90 text-white px-4 py-2.5 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors shrink-0 disabled:opacity-50"
                    >
                      {status === 'loading' ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Subscribing...</span>
                        </>
                      ) : (
                        <>
                          <span>Subscribe</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>
                  {status === 'error' && message && (
                    <p className="text-red-500 text-xs">{message}</p>
                  )}
                </form>
              )}
            </div>

            {/* Social Links */}
            <div className="flex gap-3">
              {socialLinks.map((link, index) => {
                const Icon = link.icon
                return (
                  <Link
                    key={index}
                    href={link.href}
                    className="text-foreground-muted hover:text-foreground transition-colors p-2 rounded-lg hover:bg-surface border border-transparent hover:border-border"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Icon className="w-4 h-4" />
                    <span className="sr-only">{link.label}</span>
                  </Link>
                )
              })}
            </div>
          </div>

          {/* Product Links */}
          <div>
            <h4 className="text-foreground font-semibold text-sm mb-4">Product</h4>
            <ul className="space-y-3">
              {productLinks.map((link, index) => (
                <li key={index}>
                  <Link
                    href={link.href}
                    className="text-foreground-muted hover:text-foreground text-sm transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company Links */}
          <div>
            <h4 className="text-foreground font-semibold text-sm mb-4">Company</h4>
            <ul className="space-y-3">
              {companyLinks.map((link, index) => (
                <li key={index}>
                  <Link
                    href={link.href}
                    className="text-foreground-muted hover:text-foreground text-sm transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources Links */}
          <div>
            <h4 className="text-foreground font-semibold text-sm mb-4">Resources</h4>
            <ul className="space-y-3">
              {resourceLinks.map((link, index) => (
                <li key={index}>
                  <Link
                    href={link.href}
                    className="text-foreground-muted hover:text-foreground text-sm transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal Links */}
          <div>
            <h4 className="text-foreground font-semibold text-sm mb-4">Legal</h4>
            <ul className="space-y-3">
              {legalLinks.map((link, index) => (
                <li key={index}>
                  <Link
                    href={link.href}
                    className="text-foreground-muted hover:text-foreground text-sm transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Section with Large Text */}
      <div className="relative">
        {/* Large background text - positioned at very bottom */}
        <div 
          className="bg-gradient-to-b from-foreground/10 to-transparent bg-clip-text text-transparent leading-none font-extrabold tracking-tighter pointer-events-none select-none text-center"
          style={{
            fontSize: 'clamp(5rem, 20vw, 16rem)',
          }}
        >
          HABITOS
        </div>

        {/* Bottom Bar - overlaid on the text */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-background via-background to-transparent pt-16 pb-6">
          <div className="max-w-6xl mx-auto px-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <p className="text-sm text-foreground-muted text-center md:text-left">
              © {new Date().getFullYear()} Habitos. All rights reserved.
            </p>
            <div className="flex items-center justify-center md:justify-end gap-4 text-sm text-foreground-muted">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-accent-success animate-pulse" />
                All systems operational
              </span>
              <span className="hidden sm:inline">•</span>
              <span className="hidden sm:inline">Made with ❤️ in India</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
