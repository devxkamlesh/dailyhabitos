'use client'

import type React from 'react'
import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'framer-motion'

const testimonials = [
  {
    quote: "Finally, a habit tracker that doesn't make me feel guilty for missing a day.",
    author: "Priya Sharma",
    role: "Software Engineer",
    company: "Google",
    avatar: "PS",
  },
  {
    quote: "The Consistency Score changed how I think about building habits. Game changer.",
    author: "Alex Chen",
    role: "Founder & CEO",
    company: "TechStart",
    avatar: "AC",
  },
  {
    quote: "I've tried 10+ habit apps. Habitos is the only one that actually stuck.",
    author: "Maria Rodriguez",
    role: "Product Designer",
    company: "Figma",
    avatar: "MR",
  },
  {
    quote: "The journal + habits combo helped me understand my patterns better than therapy.",
    author: "James Wilson",
    role: "Marketing Director",
    company: "Stripe",
    avatar: "JW",
  },
  {
    quote: "My team's productivity increased 40% after we started using Habitos together.",
    author: "Sarah Kim",
    role: "Team Lead",
    company: "Notion",
    avatar: "SK",
  },
]

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.1,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, filter: 'blur(8px)', y: 20 },
  visible: { 
    opacity: 1, 
    filter: 'blur(0px)', 
    y: 0,
    transition: {
      type: 'spring' as const,
      stiffness: 100,
      damping: 15,
    }
  },
}

export function TestimonialSection() {
  const [activeIndex, setActiveIndex] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)

  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)

  const springConfig = { damping: 25, stiffness: 200 }
  const x = useSpring(mouseX, springConfig)
  const y = useSpring(mouseY, springConfig)

  const numberX = useTransform(x, [-200, 200], [-20, 20])
  const numberY = useTransform(y, [-200, 200], [-10, 10])

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (rect) {
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2
      mouseX.set(e.clientX - centerX)
      mouseY.set(e.clientY - centerY)
    }
  }

  const goNext = () => setActiveIndex((prev) => (prev + 1) % testimonials.length)
  const goPrev = () => setActiveIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length)

  useEffect(() => {
    const timer = setInterval(goNext, 6000)
    return () => clearInterval(timer)
  }, [])

  const current = testimonials[activeIndex]

  return (
    <section className="py-24 px-6 bg-surface overflow-hidden">
      <div className="max-w-6xl mx-auto">
        {/* Section Header */}
        <motion.div 
          className="text-center mb-16"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={containerVariants}
        >
          <motion.span
            variants={itemVariants}
            className="inline-block text-xs font-mono text-primary tracking-widest uppercase mb-4"
          >
            What People Say
          </motion.span>
          <motion.h2
            variants={itemVariants}
            className="text-3xl md:text-4xl font-bold text-foreground"
          >
            Loved by habit builders
          </motion.h2>
        </motion.div>

        {/* Testimonial Card */}
        <motion.div 
          ref={containerRef} 
          className="relative w-full max-w-4xl mx-auto" 
          onMouseMove={handleMouseMove}
          initial={{ opacity: 0, filter: 'blur(8px)', y: 30 }}
          whileInView={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ type: 'spring', stiffness: 100, damping: 15, delay: 0.2 }}
        >
          {/* Oversized index number */}
          <motion.div
            className="absolute -left-4 md:-left-16 top-1/2 -translate-y-1/2 text-[12rem] md:text-[20rem] font-bold text-foreground/[0.03] select-none pointer-events-none leading-none tracking-tighter"
            style={{ x: numberX, y: numberY }}
          >
            <AnimatePresence mode="wait">
              <motion.span
                key={activeIndex}
                initial={{ opacity: 0, scale: 0.8, filter: 'blur(10px)' }}
                animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                exit={{ opacity: 0, scale: 1.1, filter: 'blur(10px)' }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="block"
              >
                {String(activeIndex + 1).padStart(2, '0')}
              </motion.span>
            </AnimatePresence>
          </motion.div>

          {/* Main content */}
          <div className="relative bg-card rounded-3xl border border-border p-8 md:p-12">
            {/* Company badge */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeIndex}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.4 }}
                className="mb-6"
              >
                <span className="inline-flex items-center gap-2 text-xs font-mono text-foreground-muted border border-border rounded-full px-3 py-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                  {current.company}
                </span>
              </motion.div>
            </AnimatePresence>

            {/* Quote with word reveal */}
            <div className="relative mb-10 min-h-[100px] md:min-h-[120px]">
              <AnimatePresence mode="wait">
                <motion.blockquote
                  key={activeIndex}
                  className="text-2xl md:text-3xl lg:text-4xl font-light text-foreground leading-tight tracking-tight"
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                >
                  <span className="text-primary">"</span>
                  {current.quote.split(' ').map((word, i) => (
                    <motion.span
                      key={i}
                      className="inline-block mr-[0.3em]"
                      variants={{
                        hidden: { opacity: 0, y: 20, rotateX: 90 },
                        visible: {
                          opacity: 1,
                          y: 0,
                          rotateX: 0,
                          transition: {
                            duration: 0.5,
                            delay: i * 0.04,
                            ease: [0.22, 1, 0.36, 1],
                          },
                        },
                        exit: {
                          opacity: 0,
                          y: -10,
                          transition: { duration: 0.2, delay: i * 0.02 },
                        },
                      }}
                    >
                      {word}
                    </motion.span>
                  ))}
                  <span className="text-primary">"</span>
                </motion.blockquote>
              </AnimatePresence>
            </div>

            {/* Author row */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeIndex}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.4, delay: 0.2 }}
                  className="flex items-center gap-4"
                >
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-purple-500 flex items-center justify-center text-white font-semibold text-sm">
                    {current.avatar}
                  </div>
                  <div>
                    <p className="text-base font-medium text-foreground">{current.author}</p>
                    <p className="text-sm text-foreground-muted">{current.role}</p>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Navigation */}
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 mr-4">
                  {testimonials.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setActiveIndex(i)}
                      className={`w-2 h-2 rounded-full transition-all duration-300 ${
                        i === activeIndex 
                          ? 'bg-primary w-6' 
                          : 'bg-border hover:bg-foreground-muted'
                      }`}
                    />
                  ))}
                </div>

                <motion.button
                  onClick={goPrev}
                  className="group relative w-10 h-10 rounded-full border border-border flex items-center justify-center overflow-hidden hover:border-foreground-muted transition-colors"
                  whileTap={{ scale: 0.95 }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    className="relative z-10 text-foreground-muted group-hover:text-foreground transition-colors"
                  >
                    <path
                      d="M10 12L6 8L10 4"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </motion.button>

                <motion.button
                  onClick={goNext}
                  className="group relative w-10 h-10 rounded-full border border-border flex items-center justify-center overflow-hidden hover:border-foreground-muted transition-colors"
                  whileTap={{ scale: 0.95 }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    className="relative z-10 text-foreground-muted group-hover:text-foreground transition-colors"
                  >
                    <path
                      d="M6 4L10 8L6 12"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </motion.button>
              </div>
            </div>
          </div>

          {/* Bottom ticker */}
          <div className="absolute -bottom-12 left-0 right-0 overflow-hidden opacity-[0.06] pointer-events-none">
            <motion.div
              className="flex whitespace-nowrap text-4xl font-bold tracking-tight text-foreground"
              animate={{ x: [0, -800] }}
              transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
            >
              {[...Array(10)].map((_, i) => (
                <span key={i} className="mx-6">
                  {testimonials.map((t) => t.company).join(' • ')} •
                </span>
              ))}
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
