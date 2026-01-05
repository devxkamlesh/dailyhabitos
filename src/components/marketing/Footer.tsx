'use client'

import React from 'react'
import Link from 'next/link'
import {
  Mail,
  MapPin,
  Twitter,
  Github,
  Linkedin,
  Instagram,
  Rss,
} from 'lucide-react'
import { TextHoverEffect, FooterBackgroundGradient } from '@/components/ui/text-hover-effect'
import { Logo } from '@/components/shared/Logo'

const footerLinks = [
  {
    title: 'Product',
    links: [
      { label: 'Features', href: '/features' },
      { label: 'Pricing', href: '/pricing' },
      { label: 'Changelog', href: '/changelog' },
      { label: 'Roadmap', href: '/roadmap' },
      { label: 'Status', href: '/status' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Blog', href: '/blog' },
      { label: 'Help Center', href: '/help' },
      { label: 'Community', href: '/community' },
      { label: 'API Docs', href: '/docs' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '/about' },
      { label: 'Careers', href: '/careers' },
      { label: 'Press', href: '/press' },
      { label: 'Contact', href: '/contact' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy', href: '/privacy' },
      { label: 'Terms', href: '/terms' },
      { label: 'Cookies', href: '/cookies' },
      { label: 'GDPR', href: '/gdpr' },
    ],
  },
]

const contactInfo = [
  {
    icon: <Mail size={18} className="text-primary" />,
    text: 'hello@dailyhabitos.online',
    href: 'mailto:hello@dailyhabitos.online',
  },
  {
    icon: <MapPin size={18} className="text-primary" />,
    text: 'San Francisco, CA',
  },
]

const socialLinks = [
  { icon: <Twitter size={20} />, label: 'Twitter', href: 'https://twitter.com/habitosapp' },
  { icon: <Instagram size={20} />, label: 'Instagram', href: 'https://instagram.com/habitosapp' },
  { icon: <Github size={20} />, label: 'GitHub', href: 'https://github.com/habitosapp' },
  { icon: <Linkedin size={20} />, label: 'LinkedIn', href: 'https://linkedin.com/company/habitos' },
  { icon: <Rss size={20} />, label: 'RSS Feed', href: '/feed.xml' },
]

export function Footer() {
  return (
    <footer className="bg-surface/50 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 py-16 z-40 relative">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-12 md:gap-8 pb-12">
          {/* Brand section */}
          <div className="lg:col-span-2 flex flex-col space-y-4">
            <Logo href="/" size="lg" />
            <p className="text-sm text-foreground-muted leading-relaxed max-w-xs">
              Build habits that stick. Track your progress, achieve your goals, and become the best version of yourself.
            </p>
            {/* Contact info */}
            <ul className="space-y-3 pt-2">
              {contactInfo.map((item, i) => (
                <li key={i} className="flex items-center space-x-3 text-sm text-foreground-muted">
                  {item.icon}
                  {item.href ? (
                    <a
                      href={item.href}
                      className="hover:text-primary transition-colors"
                    >
                      {item.text}
                    </a>
                  ) : (
                    <span>{item.text}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Footer link sections */}
          {footerLinks.map((section) => (
            <div key={section.title}>
              <h4 className="text-foreground text-sm font-semibold mb-4 uppercase tracking-wider">
                {section.title}
              </h4>
              <ul className="space-y-3">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-foreground-muted hover:text-primary transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <hr className="border-t border-border my-8" />

        {/* Footer bottom */}
        <div className="flex flex-col md:flex-row justify-between items-center text-sm space-y-4 md:space-y-0">
          {/* Social icons */}
          <div className="flex space-x-5 text-foreground-muted">
            {socialLinks.map(({ icon, label, href }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="hover:text-primary transition-colors"
              >
                {icon}
              </a>
            ))}
          </div>

          {/* Copyright */}
          <p className="text-foreground-muted text-center md:text-left">
            © {new Date().getFullYear()} Habitos. All rights reserved.
          </p>
        </div>
      </div>

      {/* Text hover effect - desktop only */}
      <div className="lg:flex hidden h-[25rem] -mt-44 -mb-28 justify-center">
        <TextHoverEffect text="Habitos" className="z-50" />
      </div>

      <FooterBackgroundGradient />
    </footer>
  )
}
