'use client'

import { useState } from 'react'
import { CanvasBadge } from './CanvasBadge'
import { motion, AnimatePresence } from 'framer-motion'
import confetti from 'canvas-confetti'

export function CanvasShowcase() {
  const [selectedStyle, setSelectedStyle] = useState<'material' | 'metallic' | 'glass' | 'neon'>('material')
  const [showConfetti, setShowConfetti] = useState(false)

  const triggerConfetti = () => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#FFD700', '#FFA500', '#FF6B6B', '#4ECDC4', '#A855F7'],
    })
    setShowConfetti(true)
    setTimeout(() => setShowConfetti(false), 3000)
  }

  return (
    <div className="space-y-16">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-4xl font-bold mb-4">Canvas-Based Badge System</h2>
        <p className="text-gray-600 text-lg">
          High-performance badges rendered with HTML5 Canvas - 60 FPS animations
        </p>
      </div>

      {/* Style Selector */}
      <section className="bg-gradient-to-br from-purple-50 to-blue-50 p-8 rounded-2xl">
        <h3 className="text-2xl font-bold mb-6 text-center">Choose Your Style</h3>
        <div className="flex flex-wrap justify-center gap-4 mb-8">
          {[
            { id: 'material' as const, label: 'Material Design', desc: 'Flat & modern' },
            { id: 'metallic' as const, label: 'Metallic 3D', desc: 'Realistic metal' },
            { id: 'glass' as const, label: 'Glass Morphism', desc: 'Frosted glass' },
            { id: 'neon' as const, label: 'Neon Glow', desc: 'Cyberpunk style' },
          ].map((style) => (
            <button
              key={style.id}
              onClick={() => setSelectedStyle(style.id)}
              className={`px-6 py-4 rounded-xl font-semibold transition-all ${
                selectedStyle === style.id
                  ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg scale-105'
                  : 'bg-white text-gray-700 hover:bg-gray-50 shadow'
              }`}
            >
              <div className="text-lg">{style.label}</div>
              <div className="text-xs opacity-80">{style.desc}</div>
            </button>
          ))}
        </div>

        {/* Current Style Display */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8">
          {(['locked', 'bronze', 'silver', 'gold', 'diamond', 'legendary'] as const).map((tier) => (
            <div key={tier} className="text-center">
              <CanvasBadge
                tier={tier}
                style={selectedStyle}
                size={140}
                icon={tier === 'legendary' ? '👑' : '🏆'}
                animated={true}
                onClick={() => tier !== 'locked' && triggerConfetti()}
              />
              <h4 className="mt-4 font-semibold capitalize">{tier}</h4>
              <p className="text-sm text-gray-500">{selectedStyle}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Material Design Style */}
      <section className="bg-gradient-to-br from-blue-50 to-cyan-50 p-8 rounded-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-1 h-8 bg-gradient-to-b from-blue-500 to-cyan-500 rounded-full" />
          <h3 className="text-2xl font-bold">Material Design Style</h3>
        </div>
        <p className="text-gray-600 mb-8">
          Flat design with radial gradients, glow effects, and smooth animations
        </p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { tier: 'bronze' as const, icon: '🔥', title: 'Fire Starter' },
            { tier: 'silver' as const, icon: '⭐', title: 'Rising Star' },
            { tier: 'gold' as const, icon: '💪', title: 'Champion' },
            { tier: 'legendary' as const, icon: '👑', title: 'Legend' },
          ].map((badge, i) => (
            <div key={i} className="text-center">
              <CanvasBadge
                tier={badge.tier}
                style="material"
                size={160}
                icon={badge.icon}
                animated={true}
                onClick={triggerConfetti}
              />
              <h4 className="mt-4 font-semibold">{badge.title}</h4>
            </div>
          ))}
        </div>
      </section>

      {/* Metallic 3D Style */}
      <section className="bg-gradient-to-br from-yellow-50 to-orange-50 p-8 rounded-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-1 h-8 bg-gradient-to-b from-yellow-500 to-orange-500 rounded-full" />
          <h3 className="text-2xl font-bold">Metallic 3D Style</h3>
        </div>
        <p className="text-gray-600 mb-8">
          Realistic metallic textures with embossed edges, reflections, and shine sweeps
        </p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { tier: 'bronze' as const, icon: '🥉', title: 'Bronze Medal' },
            { tier: 'silver' as const, icon: '🥈', title: 'Silver Medal' },
            { tier: 'gold' as const, icon: '🥇', title: 'Gold Medal' },
            { tier: 'legendary' as const, icon: '💎', title: 'Diamond' },
          ].map((badge, i) => (
            <div key={i} className="text-center">
              <CanvasBadge
                tier={badge.tier}
                style="metallic"
                size={160}
                icon={badge.icon}
                animated={true}
                onClick={triggerConfetti}
              />
              <h4 className="mt-4 font-semibold">{badge.title}</h4>
            </div>
          ))}
        </div>
      </section>

      {/* Glass Morphism Style */}
      <section className="bg-gradient-to-br from-purple-50 to-pink-50 p-8 rounded-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-1 h-8 bg-gradient-to-b from-purple-500 to-pink-500 rounded-full" />
          <h3 className="text-2xl font-bold">Glass Morphism Style</h3>
        </div>
        <p className="text-gray-600 mb-8">
          Frosted glass effect with transparency, blur, and subtle reflections
        </p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { tier: 'bronze' as const, icon: '🌟', title: 'Starter' },
            { tier: 'silver' as const, icon: '✨', title: 'Achiever' },
            { tier: 'gold' as const, icon: '💫', title: 'Master' },
            { tier: 'legendary' as const, icon: '🌈', title: 'Legendary' },
          ].map((badge, i) => (
            <div key={i} className="text-center">
              <CanvasBadge
                tier={badge.tier}
                style="glass"
                size={160}
                icon={badge.icon}
                animated={true}
                onClick={triggerConfetti}
              />
              <h4 className="mt-4 font-semibold">{badge.title}</h4>
            </div>
          ))}
        </div>
      </section>

      {/* Neon Glow Style */}
      <section className="bg-gradient-to-br from-gray-900 to-purple-900 p-8 rounded-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-1 h-8 bg-gradient-to-b from-cyan-400 to-purple-400 rounded-full" />
          <h3 className="text-2xl font-bold text-white">Neon Glow Style</h3>
        </div>
        <p className="text-gray-300 mb-8">
          Cyberpunk-inspired neon tubes with pulsing glow and electric effects
        </p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { tier: 'bronze' as const, icon: '⚡', title: 'Electric' },
            { tier: 'silver' as const, icon: '🔮', title: 'Mystic' },
            { tier: 'gold' as const, icon: '🌟', title: 'Radiant' },
            { tier: 'legendary' as const, icon: '💥', title: 'Explosive' },
          ].map((badge, i) => (
            <div key={i} className="text-center">
              <CanvasBadge
                tier={badge.tier}
                style="neon"
                size={160}
                icon={badge.icon}
                animated={true}
                onClick={triggerConfetti}
              />
              <h4 className="mt-4 font-semibold text-white">{badge.title}</h4>
            </div>
          ))}
        </div>
      </section>

      {/* Size Variations */}
      <section className="bg-gradient-to-br from-green-50 to-teal-50 p-8 rounded-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-1 h-8 bg-gradient-to-b from-green-500 to-teal-500 rounded-full" />
          <h3 className="text-2xl font-bold">Size Variations</h3>
        </div>
        <p className="text-gray-600 mb-8">
          Canvas badges scale perfectly to any size with crisp rendering
        </p>

        <div className="flex flex-wrap items-end justify-center gap-8">
          {[
            { size: 100, label: 'Small' },
            { size: 150, label: 'Medium' },
            { size: 200, label: 'Large' },
            { size: 250, label: 'XL' },
          ].map((config, i) => (
            <div key={i} className="text-center">
              <CanvasBadge
                tier="gold"
                style={selectedStyle}
                size={config.size}
                icon="🏆"
                animated={true}
                onClick={triggerConfetti}
              />
              <p className="mt-4 font-semibold">{config.label}</p>
              <p className="text-sm text-gray-500">{config.size}px</p>
            </div>
          ))}
        </div>
      </section>

      {/* Performance Info */}
      <section className="bg-gradient-to-br from-gray-50 to-slate-50 p-8 rounded-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-1 h-8 bg-gradient-to-b from-gray-500 to-slate-500 rounded-full" />
          <h3 className="text-2xl font-bold">Canvas Performance Benefits</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-xl shadow-md">
            <div className="text-4xl mb-3">⚡</div>
            <h4 className="font-bold text-lg mb-2">60 FPS</h4>
            <p className="text-sm text-gray-600">
              Smooth animations using requestAnimationFrame
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-md">
            <div className="text-4xl mb-3">🎨</div>
            <h4 className="font-bold text-lg mb-2">GPU Accelerated</h4>
            <p className="text-sm text-gray-600">
              Hardware-accelerated rendering for better performance
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-md">
            <div className="text-4xl mb-3">📐</div>
            <h4 className="font-bold text-lg mb-2">Pixel Perfect</h4>
            <p className="text-sm text-gray-600">
              Retina display support with devicePixelRatio
            </p>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-md">
            <div className="text-4xl mb-3">💾</div>
            <h4 className="font-bold text-lg mb-2">Lightweight</h4>
            <p className="text-sm text-gray-600">
              No external image assets, pure code rendering
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Demo */}
      <section className="bg-gradient-to-br from-indigo-50 to-purple-50 p-8 rounded-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-1 h-8 bg-gradient-to-b from-indigo-500 to-purple-500 rounded-full" />
          <h3 className="text-2xl font-bold">Interactive Demo</h3>
        </div>
        <p className="text-gray-600 mb-8">
          Click any badge to trigger confetti celebration!
        </p>

        <div className="flex justify-center">
          <motion.div
            animate={showConfetti ? { scale: [1, 1.2, 1], rotate: [0, 360] } : {}}
            transition={{ duration: 1 }}
          >
            <CanvasBadge
              tier="legendary"
              style={selectedStyle}
              size={250}
              icon="👑"
              animated={true}
              onClick={triggerConfetti}
            />
          </motion.div>
        </div>

        <p className="text-center mt-6 text-gray-500">
          Click the badge above to celebrate! 🎉
        </p>
      </section>
    </div>
  )
}
