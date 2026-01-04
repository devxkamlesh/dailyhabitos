'use client'

import * as React from 'react'
import { X, Sparkles } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { cn } from '@/lib/utils/cn'
import Link from 'next/link'

interface AnnouncementBannerProps {
  badge?: string
  message: string
  linkText?: string
  linkHref?: string
  onClose?: () => void
  className?: string
}

export function AnnouncementBanner({
  badge = 'New',
  message,
  linkText,
  linkHref,
  onClose,
  className,
}: AnnouncementBannerProps) {
  const [isHovered, setIsHovered] = React.useState(false)

  return (
    <div className={cn('flex items-center justify-center', className)}>
      <AnimatePresence>
        <motion.div
          className="relative"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          {/* Floating sparkles on hover */}
          <motion.div
            className="pointer-events-none absolute left-0 top-0"
            initial={{ x: 0, y: 0, opacity: 0, rotate: 0 }}
            animate={isHovered ? { x: -12, y: -8, opacity: 1, rotate: 360 } : { x: 0, y: 0, opacity: 0, rotate: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Sparkles className="w-3 h-3 text-primary" />
          </motion.div>

          <motion.div
            className="pointer-events-none absolute bottom-0 right-8"
            initial={{ x: 0, y: 0, opacity: 0, rotate: 0 }}
            animate={isHovered ? { x: 12, y: 8, opacity: 1, rotate: 360 } : { x: 0, y: 0, opacity: 0, rotate: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Sparkles className="w-3 h-3 text-primary" />
          </motion.div>

          <div className="relative flex h-8 items-center gap-2 rounded-full border border-primary/20 bg-primary/5 pl-2 pr-1 text-sm backdrop-blur-sm">
            {/* Badge */}
            <span className="flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
              {badge}
            </span>

            {/* Message */}
            <span className="text-xs text-foreground-muted">{message}</span>

            {/* Link */}
            {linkText && linkHref && (
              <Link
                href={linkHref}
                className="text-xs font-medium text-primary hover:text-primary/80 underline underline-offset-2 decoration-primary/30 hover:decoration-primary/60 transition-colors"
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
              >
                {linkText}
              </Link>
            )}

            {/* Close button */}
            {onClose && (
              <button
                onClick={onClose}
                className="ml-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-foreground-muted hover:text-foreground hover:bg-primary/10 transition-colors"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
