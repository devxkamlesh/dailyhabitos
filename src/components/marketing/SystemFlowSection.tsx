'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2, Target, BookOpen, Timer, Sparkles, TrendingUp, Zap } from 'lucide-react'
import { cn } from '@/lib/utils/cn'

const pillars = [
  { id: 'habits', label: 'Habits', icon: CheckCircle2, color: '#3b82f6' },
  { id: 'goals', label: 'Goals', icon: Target, color: '#8b5cf6' },
  { id: 'journal', label: 'Journal', icon: BookOpen, color: '#f59e0b' },
  { id: 'focus', label: 'Focus', icon: Timer, color: '#10b981' },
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

export function SystemFlowSection() {
  return (
    <section className="py-32 md:py-40 px-6 bg-surface overflow-hidden">
      <div className="max-w-6xl mx-auto">
        {/* Section Header */}
        <motion.div 
          className="text-center mb-20"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={containerVariants}
        >
          <motion.span
            variants={itemVariants}
            className="inline-block text-xs font-mono text-primary tracking-widest uppercase mb-4"
          >
            How It Works
          </motion.span>
          <motion.h2
            variants={itemVariants}
            className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4"
          >
            One system, four pillars
          </motion.h2>
          <motion.p
            variants={itemVariants}
            className="text-lg text-foreground-muted max-w-2xl mx-auto"
          >
            Everything connects to your Consistency Score™. Build habits, track goals, reflect daily, and stay focused.
          </motion.p>
        </motion.div>

        {/* Flow Visualization */}
        <motion.div
          initial={{ opacity: 0, filter: 'blur(8px)', y: 30 }}
          whileInView={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
          viewport={{ once: true, margin: "-50px" }}
          transition={{ type: 'spring', stiffness: 100, damping: 15, delay: 0.2 }}
          className="flex justify-center mb-20"
        >
          <DataFlowVisualization />
        </motion.div>

        {/* 3 Steps Below */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          variants={containerVariants}
          className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto"
        >
          {[
            { number: '01', title: 'Create your habits', description: 'Add daily habits in seconds. Set reminders and customize to your lifestyle.' },
            { number: '02', title: 'Track consistency', description: 'Log completions daily. Watch your score grow—no streak pressure.' },
            { number: '03', title: 'Improve weekly', description: 'Review insights, adjust habits, and keep building momentum.' },
          ].map((step) => (
            <motion.div
              key={step.number}
              variants={itemVariants}
              className="relative p-6 rounded-2xl bg-card border border-border group hover:border-primary/30 transition-colors"
            >
              <div className="flex items-start gap-4">
                <span className="text-4xl font-bold text-primary/20 group-hover:text-primary/40 transition-colors">
                  {step.number}
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">{step.title}</h3>
                  <p className="text-foreground-muted">{step.description}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

function DataFlowVisualization() {
  return (
    <div className="relative flex h-[500px] w-full max-w-[650px] flex-col items-center">
      {/* SVG Paths */}
      <svg
        className="h-full sm:w-full text-border"
        width="100%"
        height="100%"
        viewBox="0 0 200 100"
      >
        <g
          stroke="currentColor"
          fill="none"
          strokeWidth="0.5"
          strokeDasharray="100 100"
          pathLength="100"
        >
          <path d="M 31 10 v 15 q 0 5 5 5 h 59 q 5 0 5 5 v 10" />
          <path d="M 77 10 v 10 q 0 5 5 5 h 13 q 5 0 5 5 v 10" />
          <path d="M 124 10 v 10 q 0 5 -5 5 h -14 q -5 0 -5 5 v 10" />
          <path d="M 170 10 v 15 q 0 5 -5 5 h -60 q -5 0 -5 5 v 10" />
          <animate
            attributeName="stroke-dashoffset"
            from="100"
            to="0"
            dur="1s"
            fill="freeze"
            calcMode="spline"
            keySplines="0.25,0.1,0.5,1"
            keyTimes="0; 1"
          />
        </g>

        {/* Animated Lights */}
        <g mask="url(#flow-mask-1)">
          <circle className="database db-light-1" cx="0" cy="0" r="12" fill="url(#flow-blue-grad)" />
        </g>
        <g mask="url(#flow-mask-2)">
          <circle className="database db-light-2" cx="0" cy="0" r="12" fill="url(#flow-purple-grad)" />
        </g>
        <g mask="url(#flow-mask-3)">
          <circle className="database db-light-3" cx="0" cy="0" r="12" fill="url(#flow-amber-grad)" />
        </g>
        <g mask="url(#flow-mask-4)">
          <circle className="database db-light-4" cx="0" cy="0" r="12" fill="url(#flow-green-grad)" />
        </g>

        {/* Pillar Badges */}
        <g stroke="currentColor" fill="none" strokeWidth="0.4">
          {/* Habits */}
          <g>
            <rect fill="var(--card)" stroke="var(--border)" x="10" y="4" width="42" height="12" rx="6" />
            <PillarIcon x="14" y="7" type="habits" />
            <text x="24" y="12.5" fill="currentColor" stroke="none" fontSize="5" fontWeight="600" className="fill-foreground">
              Habits
            </text>
          </g>
          {/* Goals */}
          <g>
            <rect fill="var(--card)" stroke="var(--border)" x="58" y="4" width="38" height="12" rx="6" />
            <PillarIcon x="62" y="7" type="goals" />
            <text x="72" y="12.5" fill="currentColor" stroke="none" fontSize="5" fontWeight="600" className="fill-foreground">
              Goals
            </text>
          </g>
          {/* Journal */}
          <g>
            <rect fill="var(--card)" stroke="var(--border)" x="104" y="4" width="42" height="12" rx="6" />
            <PillarIcon x="108" y="7" type="journal" />
            <text x="118" y="12.5" fill="currentColor" stroke="none" fontSize="5" fontWeight="600" className="fill-foreground">
              Journal
            </text>
          </g>
          {/* Focus */}
          <g>
            <rect fill="var(--card)" stroke="var(--border)" x="152" y="4" width="38" height="12" rx="6" />
            <PillarIcon x="156" y="7" type="focus" />
            <text x="166" y="12.5" fill="currentColor" stroke="none" fontSize="5" fontWeight="600" className="fill-foreground">
              Focus
            </text>
          </g>
        </g>

        <defs>
          <mask id="flow-mask-1">
            <path d="M 31 10 v 15 q 0 5 5 5 h 59 q 5 0 5 5 v 25" strokeWidth="0.5" stroke="white" />
          </mask>
          <mask id="flow-mask-2">
            <path d="M 77 10 v 10 q 0 5 5 5 h 13 q 5 0 5 5 v 25" strokeWidth="0.5" stroke="white" />
          </mask>
          <mask id="flow-mask-3">
            <path d="M 124 10 v 10 q 0 5 -5 5 h -14 q -5 0 -5 5 v 25" strokeWidth="0.5" stroke="white" />
          </mask>
          <mask id="flow-mask-4">
            <path d="M 170 10 v 15 q 0 5 -5 5 h -60 q -5 0 -5 5 v 25" strokeWidth="0.5" stroke="white" />
          </mask>
          <radialGradient id="flow-blue-grad" fx="1">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="transparent" />
          </radialGradient>
          <radialGradient id="flow-purple-grad" fx="1">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="transparent" />
          </radialGradient>
          <radialGradient id="flow-amber-grad" fx="1">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="transparent" />
          </radialGradient>
          <radialGradient id="flow-green-grad" fx="1">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" stopColor="transparent" />
          </radialGradient>
        </defs>
      </svg>

      {/* Main Box - Consistency Score */}
      <div className="absolute bottom-10 flex w-full flex-col items-center">
        {/* Bottom shadow/glow */}
        <div className="absolute -bottom-6 h-[150px] w-[70%] rounded-2xl bg-primary/10 blur-sm" />

        {/* Box title */}
        <div className="absolute -top-5 z-20 flex items-center justify-center rounded-xl border border-border bg-card px-4 py-2.5 shadow-lg">
          <Sparkles className="size-5 text-primary" />
          <span className="ml-2 text-sm font-medium text-foreground">
            All data flows to your Consistency Score™
          </span>
        </div>

        {/* Score circle */}
        <div className="absolute -bottom-14 z-30 grid h-[90px] w-[90px] place-items-center rounded-full border-2 border-primary/30 bg-card shadow-xl">
          <div className="text-center">
            <span className="text-3xl font-bold text-primary">87</span>
            <span className="text-xs text-foreground-muted block -mt-1">score</span>
          </div>
        </div>

        {/* Box content */}
        <div className="relative z-10 flex h-[220px] w-full items-center justify-center overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
          {/* Stat badges */}
          <div className="absolute bottom-8 left-8 z-10 flex items-center gap-2 h-9 rounded-full bg-surface border border-border px-4 text-sm">
            <TrendingUp className="size-4 text-accent-success" />
            <span className="text-foreground-muted">+12% this week</span>
          </div>
          <div className="absolute right-8 top-8 z-10 hidden sm:flex items-center gap-2 h-9 rounded-full bg-surface border border-border px-4 text-sm">
            <Zap className="size-4 text-accent-warning" />
            <span className="text-foreground-muted">Level 8</span>
          </div>

          {/* Animated ripple circles */}
          <motion.div
            className="absolute -bottom-20 h-[140px] w-[140px] rounded-full border border-primary/20 bg-primary/5"
            animate={{ scale: [0.98, 1.02, 0.98, 1, 1, 1, 1, 1, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <motion.div
            className="absolute -bottom-28 h-[200px] w-[200px] rounded-full border border-primary/15 bg-primary/5"
            animate={{ scale: [1, 1, 1, 0.98, 1.02, 0.98, 1, 1, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <motion.div
            className="absolute -bottom-[140px] h-[260px] w-[260px] rounded-full border border-primary/10 bg-primary/5"
            animate={{ scale: [1, 1, 1, 1, 1, 0.98, 1.02, 0.98, 1, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <motion.div
            className="absolute -bottom-[180px] h-[320px] w-[320px] rounded-full border border-primary/5 bg-primary/5"
            animate={{ scale: [1, 1, 1, 1, 1, 1, 0.98, 1.02, 0.98, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
        </div>
      </div>
    </div>
  )
}

function PillarIcon({ x, y, type }: { x: string; y: string; type: 'habits' | 'goals' | 'journal' | 'focus' }) {
  const colors = {
    habits: '#3b82f6',
    goals: '#8b5cf6',
    journal: '#f59e0b',
    focus: '#10b981',
  }
  
  const icons = {
    habits: (
      <svg x={x} y={y} width="6" height="6" viewBox="0 0 24 24" fill="none" stroke={colors.habits} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
        <polyline points="22 4 12 14.01 9 11.01" />
      </svg>
    ),
    goals: (
      <svg x={x} y={y} width="6" height="6" viewBox="0 0 24 24" fill="none" stroke={colors.goals} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="12" r="6" />
        <circle cx="12" cy="12" r="2" />
      </svg>
    ),
    journal: (
      <svg x={x} y={y} width="6" height="6" viewBox="0 0 24 24" fill="none" stroke={colors.journal} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      </svg>
    ),
    focus: (
      <svg x={x} y={y} width="6" height="6" viewBox="0 0 24 24" fill="none" stroke={colors.focus} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    ),
  }
  return icons[type]
}
