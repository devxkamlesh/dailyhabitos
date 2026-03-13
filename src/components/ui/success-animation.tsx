'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { Check, Sparkles, Trophy, Flame, Star } from 'lucide-react'
import { useEffect, useState } from 'react'

interface SuccessAnimationProps {
  show: boolean
  type?: 'check' | 'sparkles' | 'trophy' | 'flame' | 'star'
  message?: string
  onComplete?: () => void
  duration?: number
}

export function SuccessAnimation({
  show,
  type = 'check',
  message,
  onComplete,
  duration = 2000,
}: SuccessAnimationProps) {
  const [isVisible, setIsVisible] = useState(show)

  useEffect(() => {
    if (show) {
      setIsVisible(true)
      const timer = setTimeout(() => {
        setIsVisible(false)
        onComplete?.()
      }, duration)
      return () => clearTimeout(timer)
    }
  }, [show, duration, onComplete])

  const icons = {
    check: Check,
    sparkles: Sparkles,
    trophy: Trophy,
    flame: Flame,
    star: Star,
  }

  const Icon = icons[type]

  const colors = {
    check: 'text-accent-success',
    sparkles: 'text-accent-purple',
    trophy: 'text-accent-warning',
    flame: 'text-orange-500',
    star: 'text-yellow-500',
  }

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Backdrop blur */}
          <motion.div
            className="absolute inset-0 bg-background/20 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />

          {/* Success content */}
          <motion.div
            className="relative flex flex-col items-center gap-4"
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0, rotate: 180 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          >
            {/* Icon with pulse */}
            <motion.div
              className={`rounded-full bg-card border-4 border-current p-6 ${colors[type]}`}
              animate={{
                scale: [1, 1.1, 1],
                rotate: [0, 5, -5, 0],
              }}
              transition={{
                duration: 0.6,
                repeat: Infinity,
                repeatDelay: 0.4,
              }}
            >
              <Icon size={48} strokeWidth={2.5} />
            </motion.div>

            {/* Message */}
            {message && (
              <motion.p
                className="text-xl font-semibold text-foreground"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                {message}
              </motion.p>
            )}

            {/* Confetti particles */}
            {[...Array(12)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute h-2 w-2 rounded-full bg-primary"
                initial={{
                  x: 0,
                  y: 0,
                  scale: 0,
                  opacity: 1,
                }}
                animate={{
                  x: Math.cos((i / 12) * Math.PI * 2) * 100,
                  y: Math.sin((i / 12) * Math.PI * 2) * 100,
                  scale: [0, 1, 0],
                  opacity: [1, 1, 0],
                }}
                transition={{
                  duration: 1,
                  delay: 0.1,
                  ease: 'easeOut',
                }}
              />
            ))}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// Compact version for inline use
export function InlineSuccessAnimation({ show, type = 'check' }: { show: boolean; type?: 'check' | 'sparkles' | 'trophy' | 'flame' | 'star' }) {
  const icons = {
    check: Check,
    sparkles: Sparkles,
    trophy: Trophy,
    flame: Flame,
    star: Star,
  }

  const Icon = icons[type]

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          exit={{ scale: 0, rotate: 180 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        >
          <Icon className="text-accent-success" size={20} />
        </motion.div>
      )}
    </AnimatePresence>
  )
}
