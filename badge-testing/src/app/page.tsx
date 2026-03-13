'use client'

import { CanvasShowcase } from '@/components/canvas/CanvasShowcase'

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-purple-600 via-blue-600 to-indigo-700">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <header className="text-center mb-12">
          <h1 className="text-5xl font-bold text-white mb-4">
            🏆 Canvas Badge System
          </h1>
          <p className="text-xl text-white/90">
            High-performance badges rendered with HTML5 Canvas
          </p>
          <div className="mt-4 flex justify-center gap-4 text-sm text-white/80">
            <span>✓ 60 FPS Animations</span>
            <span>✓ GPU Accelerated</span>
            <span>✓ Retina Ready</span>
            <span>✓ Zero Dependencies</span>
          </div>
        </header>

        {/* Content */}
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <CanvasShowcase />
        </div>
      </div>
    </main>
  )
}
