'use client'

import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'

type BadgeTier = 'locked' | 'bronze' | 'silver' | 'gold' | 'diamond' | 'legendary'
type BadgeStyle = 'material' | 'metallic' | 'glass' | 'neon'

interface CanvasBadgeProps {
  tier: BadgeTier
  style?: BadgeStyle
  size?: number
  icon?: string
  unlocked?: boolean
  animated?: boolean
  onClick?: () => void
}

const tierColors = {
  locked: {
    primary: '#9CA3AF',
    secondary: '#6B7280',
    accent: '#4B5563',
    glow: '#374151',
  },
  bronze: {
    primary: '#F59E0B',
    secondary: '#D97706',
    accent: '#B45309',
    glow: '#92400E',
  },
  silver: {
    primary: '#E5E7EB',
    secondary: '#D1D5DB',
    accent: '#9CA3AF',
    glow: '#6B7280',
  },
  gold: {
    primary: '#FCD34D',
    secondary: '#FBBF24',
    accent: '#F59E0B',
    glow: '#D97706',
  },
  diamond: {
    primary: '#67E8F9',
    secondary: '#22D3EE',
    accent: '#06B6D4',
    glow: '#0891B2',
  },
  legendary: {
    primary: '#F472B6',
    secondary: '#EC4899',
    accent: '#DB2777',
    glow: '#BE185D',
  },
}

export function CanvasBadge({
  tier,
  style = 'material',
  size = 200,
  icon = '🏆',
  unlocked = tier !== 'locked',
  animated = true,
  onClick,
}: CanvasBadgeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationFrameRef = useRef<number>()
  const [isHovered, setIsHovered] = useState(false)
  const timeRef = useRef(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    canvas.width = size * dpr
    canvas.height = size * dpr
    ctx.scale(dpr, dpr)

    const colors = tierColors[tier]
    const centerX = size / 2
    const centerY = size / 2
    const radius = size * 0.4

    const animate = () => {
      if (!animated && timeRef.current > 0) return

      timeRef.current += 0.016 // ~60fps

      // Clear canvas
      ctx.clearRect(0, 0, size, size)

      // Draw based on style
      switch (style) {
        case 'material':
          drawMaterialBadge(ctx, centerX, centerY, radius, colors, unlocked, timeRef.current, isHovered)
          break
        case 'metallic':
          drawMetallicBadge(ctx, centerX, centerY, radius, colors, unlocked, timeRef.current, isHovered)
          break
        case 'glass':
          drawGlassBadge(ctx, centerX, centerY, radius, colors, unlocked, timeRef.current, isHovered)
          break
        case 'neon':
          drawNeonBadge(ctx, centerX, centerY, radius, colors, unlocked, timeRef.current, isHovered)
          break
      }

      // Draw icon
      if (unlocked) {
        ctx.font = `${size * 0.3}px Arial`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(icon, centerX, centerY)
      } else {
        // Draw lock
        ctx.font = `${size * 0.25}px Arial`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText('🔒', centerX, centerY)
      }

      if (animated) {
        animationFrameRef.current = requestAnimationFrame(animate)
      }
    }

    animate()

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [tier, style, size, icon, unlocked, animated, isHovered])

  return (
    <motion.div
      className="relative inline-block cursor-pointer"
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onClick}
    >
      <canvas
        ref={canvasRef}
        style={{
          width: size,
          height: size,
          filter: unlocked ? 'none' : 'grayscale(0.8) opacity(0.6)',
        }}
      />
    </motion.div>
  )
}

// Material Design style
function drawMaterialBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  colors: any,
  unlocked: boolean,
  time: number,
  hovered: boolean
) {
  // Glow effect
  if (unlocked) {
    const glowRadius = radius + 10 + Math.sin(time * 2) * 5
    const gradient = ctx.createRadialGradient(x, y, radius, x, y, glowRadius)
    gradient.addColorStop(0, colors.glow + '00')
    gradient.addColorStop(0.5, colors.glow + '40')
    gradient.addColorStop(1, colors.glow + '00')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, x * 2, y * 2)
  }

  // Main circle with gradient
  const gradient = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 0, x, y, radius)
  gradient.addColorStop(0, colors.primary)
  gradient.addColorStop(0.7, colors.secondary)
  gradient.addColorStop(1, colors.accent)

  ctx.fillStyle = gradient
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fill()

  // Shine effect
  if (unlocked) {
    const shineGradient = ctx.createLinearGradient(
      x - radius,
      y - radius,
      x + radius,
      y + radius
    )
    shineGradient.addColorStop(0, 'rgba(255, 255, 255, 0)')
    shineGradient.addColorStop(0.4 + Math.sin(time) * 0.1, 'rgba(255, 255, 255, 0.3)')
    shineGradient.addColorStop(1, 'rgba(255, 255, 255, 0)')

    ctx.fillStyle = shineGradient
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fill()
  }

  // Border
  ctx.strokeStyle = colors.accent
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.stroke()

  // Inner ring
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(x, y, radius * 0.85, 0, Math.PI * 2)
  ctx.stroke()
}

// Metallic 3D style
function drawMetallicBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  colors: any,
  unlocked: boolean,
  time: number,
  hovered: boolean
) {
  // Shadow
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)'
  ctx.shadowBlur = 20
  ctx.shadowOffsetY = 10

  // Outer ring (embossed)
  const outerGradient = ctx.createRadialGradient(x, y - radius * 0.3, 0, x, y, radius * 1.1)
  outerGradient.addColorStop(0, colors.primary)
  outerGradient.addColorStop(0.5, colors.secondary)
  outerGradient.addColorStop(0.8, colors.accent)
  outerGradient.addColorStop(1, colors.secondary)

  ctx.fillStyle = outerGradient
  ctx.beginPath()
  ctx.arc(x, y, radius * 1.05, 0, Math.PI * 2)
  ctx.fill()

  ctx.shadowColor = 'transparent'

  // Main metallic surface
  const metallicGradient = ctx.createLinearGradient(x, y - radius, x, y + radius)
  metallicGradient.addColorStop(0, colors.primary)
  metallicGradient.addColorStop(0.3, colors.secondary)
  metallicGradient.addColorStop(0.5, colors.accent)
  metallicGradient.addColorStop(0.7, colors.secondary)
  metallicGradient.addColorStop(1, colors.accent)

  ctx.fillStyle = metallicGradient
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fill()

  // Reflective highlights
  if (unlocked) {
    // Top highlight
    const highlightGradient = ctx.createRadialGradient(
      x - radius * 0.3,
      y - radius * 0.3,
      0,
      x - radius * 0.3,
      y - radius * 0.3,
      radius * 0.5
    )
    highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.8)')
    highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)')

    ctx.fillStyle = highlightGradient
    ctx.beginPath()
    ctx.arc(x - radius * 0.3, y - radius * 0.3, radius * 0.4, 0, Math.PI * 2)
    ctx.fill()

    // Animated shine sweep
    const shineX = x - radius + (Math.sin(time * 0.5) * 0.5 + 0.5) * radius * 2
    const shineGradient = ctx.createLinearGradient(shineX - 20, y, shineX + 20, y)
    shineGradient.addColorStop(0, 'rgba(255, 255, 255, 0)')
    shineGradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.6)')
    shineGradient.addColorStop(1, 'rgba(255, 255, 255, 0)')

    ctx.fillStyle = shineGradient
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fill()
  }

  // Embossed edge
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(x, y, radius, Math.PI * 0.2, Math.PI * 1.2)
  ctx.stroke()

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)'
  ctx.beginPath()
  ctx.arc(x, y, radius, Math.PI * 1.2, Math.PI * 2.2)
  ctx.stroke()
}

// Glass morphism style
function drawGlassBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  colors: any,
  unlocked: boolean,
  time: number,
  hovered: boolean
) {
  // Blur background (simulated with multiple layers)
  for (let i = 0; i < 3; i++) {
    const blurRadius = radius + i * 5
    const gradient = ctx.createRadialGradient(x, y, radius * 0.5, x, y, blurRadius)
    gradient.addColorStop(0, colors.primary + '20')
    gradient.addColorStop(1, colors.secondary + '10')

    ctx.fillStyle = gradient
    ctx.beginPath()
    ctx.arc(x, y, blurRadius, 0, Math.PI * 2)
    ctx.fill()
  }

  // Glass surface
  const glassGradient = ctx.createRadialGradient(x, y - radius * 0.5, 0, x, y, radius)
  glassGradient.addColorStop(0, colors.primary + '60')
  glassGradient.addColorStop(0.5, colors.secondary + '40')
  glassGradient.addColorStop(1, colors.accent + '30')

  ctx.fillStyle = glassGradient
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fill()

  // Glass reflection
  if (unlocked) {
    const reflectionGradient = ctx.createLinearGradient(x, y - radius, x, y)
    reflectionGradient.addColorStop(0, 'rgba(255, 255, 255, 0.5)')
    reflectionGradient.addColorStop(1, 'rgba(255, 255, 255, 0)')

    ctx.fillStyle = reflectionGradient
    ctx.beginPath()
    ctx.arc(x, y, radius, Math.PI, Math.PI * 2)
    ctx.fill()
  }

  // Frosted edge
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.stroke()

  // Inner glow
  if (unlocked) {
    const innerGlow = ctx.createRadialGradient(x, y, radius * 0.7, x, y, radius * 0.9)
    innerGlow.addColorStop(0, 'rgba(255, 255, 255, 0)')
    innerGlow.addColorStop(1, 'rgba(255, 255, 255, 0.2)')

    ctx.fillStyle = innerGlow
    ctx.beginPath()
    ctx.arc(x, y, radius * 0.9, 0, Math.PI * 2)
    ctx.fill()
  }
}

// Neon glow style
function drawNeonBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  colors: any,
  unlocked: boolean,
  time: number,
  hovered: boolean
) {
  if (!unlocked) {
    // Simple gray circle for locked
    ctx.fillStyle = '#4B5563'
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fill()
    return
  }

  // Outer glow layers
  const glowIntensity = 0.5 + Math.sin(time * 3) * 0.3
  for (let i = 5; i > 0; i--) {
    const glowRadius = radius + i * 8
    const gradient = ctx.createRadialGradient(x, y, radius, x, y, glowRadius)
    gradient.addColorStop(0, colors.glow + '00')
    gradient.addColorStop(0.5, colors.primary + Math.floor(glowIntensity * 100).toString(16))
    gradient.addColorStop(1, colors.primary + '00')

    ctx.fillStyle = gradient
    ctx.beginPath()
    ctx.arc(x, y, glowRadius, 0, Math.PI * 2)
    ctx.fill()
  }

  // Main neon tube
  ctx.shadowColor = colors.primary
  ctx.shadowBlur = 30
  ctx.strokeStyle = colors.primary
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.stroke()

  // Inner neon fill
  const neonGradient = ctx.createRadialGradient(x, y, 0, x, y, radius)
  neonGradient.addColorStop(0, colors.primary + '80')
  neonGradient.addColorStop(0.7, colors.secondary + '40')
  neonGradient.addColorStop(1, colors.accent + '20')

  ctx.shadowBlur = 0
  ctx.fillStyle = neonGradient
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fill()

  // Pulsing inner ring
  const pulseRadius = radius * 0.7 + Math.sin(time * 4) * 5
  ctx.shadowColor = colors.secondary
  ctx.shadowBlur = 20
  ctx.strokeStyle = colors.secondary
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(x, y, pulseRadius, 0, Math.PI * 2)
  ctx.stroke()

  ctx.shadowColor = 'transparent'
  ctx.shadowBlur = 0
}
