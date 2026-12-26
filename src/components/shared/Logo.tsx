'use client'

import { useId } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'

interface LogoProps {
  href?: string
  size?: 'sm' | 'md' | 'lg'
  showText?: boolean
  className?: string
  animated?: boolean
}

const sizes = {
  sm: { icon: 'h-7 w-7', text: 'text-lg' },
  md: { icon: 'h-9 w-9', text: 'text-xl' },
  lg: { icon: 'h-12 w-12', text: 'text-2xl' },
}

// SVG Logo component that adapts to dark/light mode
function LogoIcon({ className }: { className?: string }) {
  // Unique per logo: a shared id stops working when the first logo on the page is hidden.
  const gradientId = useId()
  return (
    <svg
      viewBox="0 0 512 512"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#8b5cf6" />
        </linearGradient>
      </defs>
      {/* Background */}
      <rect
        width="512"
        height="512"
        rx="108"
        fill={`url(#${gradientId})`}
      />
      {/* Checkmark */}
      <path
        d="M148 268 L218 338 L364 192"
        fill="none"
        stroke="white"
        strokeWidth="48"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function Logo({
  href = '/dashboard',
  size = 'md',
  showText = true,
  className = '',
  animated = true,
}: LogoProps) {
  const sizeClasses = sizes[size]

  const content = (
    <div className={`flex items-center gap-3 group ${className}`}>
      {animated ? (
        <motion.div
          className={`${sizeClasses.icon} rounded-xl overflow-hidden`}
          whileHover={{ scale: 1.1, rotate: 5 }}
          transition={{ type: 'spring', stiffness: 300 }}
        >
          <LogoIcon className="h-full w-full" />
        </motion.div>
      ) : (
        <div className={`${sizeClasses.icon} rounded-xl overflow-hidden`}>
          <LogoIcon className="h-full w-full" />
        </div>
      )}
      {showText && (
        <span className={`${sizeClasses.text} font-semibold text-foreground group-hover:text-primary transition-colors`}>
          Habitos
        </span>
      )}
    </div>
  )

  if (href) {
    return <Link href={href} aria-label={showText ? undefined : 'Habitos'}>{content}</Link>
  }

  return content
}

// Standalone icon for places where only the icon is needed
export function LogoIconOnly({ size = 'md', className = '' }: { size?: 'sm' | 'md' | 'lg', className?: string }) {
  const sizeClasses = sizes[size]
  return (
    <div className={`${sizeClasses.icon} rounded-xl overflow-hidden ${className}`}>
      <LogoIcon className="h-full w-full" />
    </div>
  )
}

export default Logo
