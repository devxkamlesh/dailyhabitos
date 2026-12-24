'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Menu, Monitor, Moon, Sun, X } from 'lucide-react'
import { useTheme } from '@/components/providers/ThemeProvider'

const LINKS = [
  { label: 'Features', href: '/features' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Blog', href: '/blog' },
  { label: 'About', href: '/about' },
  { label: 'Help', href: '/help' },
]

const NEXT_THEME = { dark: 'light', light: 'system', system: 'dark' } as const
const THEME_ICON = { dark: Moon, light: Sun, system: Monitor }

export function HomeHeader() {
  const [open, setOpen] = useState(false)
  const { theme, setTheme } = useTheme()
  const ThemeIcon = THEME_ICON[theme]

  return (
    <header
      className="hm-header"
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false)
      }}
    >
      <a href="#main" className="hm-skip">
        Skip to content
      </a>
      <div className="hm-wrap hm-header-inner">
        <Link href="/" className="hm-logo" aria-label="Habitos home">
          <svg viewBox="0 0 32 32" aria-hidden>
            <rect width="32" height="32" />
            <path d="M8 17l5.5 5.5L24 11" />
          </svg>
          Habitos
        </Link>

        <nav aria-label="Main" className="hm-nav">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hm-actions">
          <button
            type="button"
            className="hm-icon-btn"
            onClick={() => setTheme(NEXT_THEME[theme])}
            aria-label={`Colour theme: ${theme}. Switch to ${NEXT_THEME[theme]}.`}
          >
            <ThemeIcon size={18} />
          </button>
          <Link href="/login" className="hm-signin">
            Sign in
          </Link>
          <Link href="/signup" className="hm-btn hm-btn-small">
            Start free
          </Link>
          <button
            type="button"
            className="hm-icon-btn hm-menu-btn"
            aria-expanded={open}
            aria-controls="hm-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="hm-menu" aria-label="Menu" className="hm-menu">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
          <Link href="/login" className="hm-menu-signin">
            Sign in
          </Link>
        </nav>
      )}
    </header>
  )
}
