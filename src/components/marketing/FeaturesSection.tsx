'use client'

import { cn } from '@/lib/utils/cn'
import {
  CheckCircle,
  Target,
  BookOpen,
  Timer,
  BarChart3,
  Brain,
  Smartphone,
  Shield,
} from 'lucide-react'
import { motion } from 'framer-motion'

const features = [
  {
    title: 'Daily Habit Tracker',
    description: 'Build consistency without guilt. Track unlimited habits with flexible schedules—no streak anxiety.',
    icon: <CheckCircle className="size-6" />,
  },
  {
    title: 'Goal Tracker',
    description: 'Turn long-term goals into daily actions. Set SMART goals and track progress with visual milestones.',
    icon: <Target className="size-6" />,
  },
  {
    title: 'Daily Journal',
    description: 'Reflect, reset, and improve daily. Guided prompts, gratitude tracking, and mood logging.',
    icon: <BookOpen className="size-6" />,
  },
  {
    title: 'Focus Timer',
    description: 'Protect deep work time. Pomodoro-style sessions with ambient sounds and distraction blocking.',
    icon: <Timer className="size-6" />,
  },
  {
    title: 'Analytics Dashboard',
    description: 'See your progress clearly. Beautiful charts, weekly reports, trends, and personalized insights.',
    icon: <BarChart3 className="size-6" />,
  },
  {
    title: 'Gamification & XP',
    description: 'Stay motivated long-term. Earn XP, level up, unlock achievements, and celebrate consistency.',
    icon: <Brain className="size-6" />,
  },
  {
    title: 'Cross-Platform Sync',
    description: 'Access anywhere, anytime. Seamless sync across web, iOS, and Android devices.',
    icon: <Smartphone className="size-6" />,
  },
  {
    title: 'Privacy First',
    description: 'Your data stays yours. End-to-end encryption, no ads, and full data export anytime.',
    icon: <Shield className="size-6" />,
  },
]

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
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

export function FeaturesSection() {
  return (
    <section id="features" className="py-24 px-6 bg-surface">
      <div className="max-w-7xl mx-auto">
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
            Features
          </motion.span>
          <motion.h2
            variants={itemVariants}
            className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4"
          >
            Best Habit Tracker Features for 2026
          </motion.h2>
          <motion.p
            variants={itemVariants}
            className="text-lg text-foreground-muted max-w-2xl mx-auto"
          >
            Everything you need to build better habits, achieve your goals, and design a life you love.
          </motion.p>
        </motion.div>

        {/* Features Grid */}
        <motion.div 
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 relative z-10"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          variants={containerVariants}
        >
          {features.map((feature, index) => (
            <Feature key={feature.title} {...feature} index={index} />
          ))}
        </motion.div>
      </div>
    </section>
  )
}

function Feature({
  title,
  description,
  icon,
  index,
}: {
  title: string
  description: string
  icon: React.ReactNode
  index: number
}) {
  return (
    <motion.div
      variants={itemVariants}
      className={cn(
        'flex flex-col py-10 relative group/feature border-border',
        'lg:border-r',
        (index === 0 || index === 4) && 'lg:border-l',
        index < 4 && 'lg:border-b',
        'border-b md:border-b lg:border-b-0',
        index < 4 && 'lg:border-b',
        (index === 3 || index === 7) && 'lg:border-r-0'
      )}
    >
      {index < 4 && (
        <div className="opacity-0 group-hover/feature:opacity-100 transition duration-200 absolute inset-0 h-full w-full bg-gradient-to-t from-primary/5 to-transparent pointer-events-none" />
      )}
      {index >= 4 && (
        <div className="opacity-0 group-hover/feature:opacity-100 transition duration-200 absolute inset-0 h-full w-full bg-gradient-to-b from-primary/5 to-transparent pointer-events-none" />
      )}

      <div className="mb-4 relative z-10 px-10 text-foreground-muted group-hover/feature:text-primary transition-colors duration-200">
        {icon}
      </div>

      <div className="text-lg font-bold mb-2 relative z-10 px-10">
        <div className="absolute left-0 inset-y-0 h-6 group-hover/feature:h-8 w-1 rounded-tr-full rounded-br-full bg-border group-hover/feature:bg-primary transition-all duration-200 origin-center" />
        <span className="group-hover/feature:translate-x-2 transition duration-200 inline-block text-foreground">
          {title}
        </span>
      </div>

      <p className="text-sm text-foreground-muted max-w-xs relative z-10 px-10 leading-relaxed">
        {description}
      </p>
    </motion.div>
  )
}
