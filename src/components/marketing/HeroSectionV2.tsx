'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils/cn'
import { GoogleOneTap } from '@/components/auth/GoogleOneTap'
import { 
  ArrowRight, 
  CheckCircle, 
  Shield, 
  Zap, 
  Target, 
  TrendingUp,
  Clock,
  Users,
  Star,
  Trophy,
  Timer,
  Plus
} from 'lucide-react'

export function HeroSectionV2() {
  return (
    <main className="overflow-hidden">
      {/* Google One Tap Popup - Temporarily disabled until OAuth origins are configured */}
      {/* <GoogleOneTap /> */}
      
      {/* Hero Section */}
      <section className="relative flex flex-col items-center justify-center px-4 pt-16 md:pt-24 pb-8">
        {/* Background gradient */}
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.08),transparent_70%)]" />
        
        <div className="w-full max-w-4xl mx-auto text-center">
          {/* Announcement Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Link
              href="/features"
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-sm hover:bg-surface transition-colors"
            >
              <span className="text-foreground-muted">Introducing</span>
              <span className="text-primary font-medium">Consistency Score™</span>
              <ArrowRight className="w-3 h-3 text-primary" />
            </Link>
          </motion.div>

          {/* Main Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-8 text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight"
          >
            <span className="text-foreground">Build habits with</span>
            <br />
            <span className="text-primary">Consistency Score™</span>
          </motion.h1>

          {/* Subheadline */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-6 text-lg text-foreground-muted max-w-xl mx-auto"
          >
            Track habits, set goals, journal, and focus—all without the anxiety of breaking streaks.
          </motion.p>

          {/* Social Proof Line */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25 }}
            className="mt-3 text-sm text-foreground-muted/70"
          >
            Used by <span className="text-foreground font-medium">students, founders, and professionals</span> to stay consistent.
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-8 flex flex-col items-center gap-4"
          >
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-8 py-3.5 rounded-xl font-semibold transition-colors shadow-lg shadow-primary/25"
            >
              Start Free Today
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="#dashboard-preview"
              className="inline-flex items-center gap-2 text-sm font-medium text-foreground-muted hover:text-foreground transition-colors"
            >
              See Live Dashboard
              <ArrowRight className="w-3 h-3" />
            </Link>
          </motion.div>

          {/* Trust Indicators */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-6 text-sm text-foreground-muted"
          >
            <div className="flex items-center gap-2">
              <CheckCircle size={16} className="text-accent-success" />
              <span>Free forever plan</span>
            </div>
            <div className="flex items-center gap-2">
              <Shield size={16} className="text-accent-success" />
              <span>Privacy first</span>
            </div>
            <div className="flex items-center gap-2">
              <Zap size={16} className="text-accent-success" />
              <span>No credit card</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Dashboard Preview Section */}
      <section id="dashboard-preview" className="relative px-4 py-8 md:py-12">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="max-w-5xl mx-auto"
        >
          <div className="relative">
            {/* Gradient fade at bottom */}
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background to-transparent z-10 pointer-events-none" />
            <div className="rounded-2xl border border-border bg-card p-4 md:p-6 shadow-2xl overflow-hidden">
              <DashboardPreview />
            </div>
          </div>
        </motion.div>
      </section>

      {/* Trust Strip / Social Proof Section */}
      <section className="py-16 px-4">
        <div className="max-w-5xl mx-auto">
          <p className="text-center text-sm font-medium text-foreground-muted mb-10">
            Trusted by habit builders worldwide
          </p>
          
          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-3xl mx-auto">
            <TrustStat icon={Users} value="1K+" label="Active Users" />
            <TrustStat icon={Target} value="50K+" label="Habits Tracked" />
            <TrustStat icon={Star} value="4.9" label="App Rating" />
            <TrustStat icon={Shield} value="99.9%" label="Uptime" />
          </div>
        </div>
      </section>
    </main>
  )
}

function TrustStat({ icon: Icon, value, label }: { icon: React.ElementType; value: string; label: string }) {
  return (
    <div className="text-center">
      <div className="flex items-center justify-center gap-2 mb-1">
        <Icon size={18} className="text-primary" />
        <span className="text-2xl font-bold text-foreground">{value}</span>
      </div>
      <p className="text-xs text-foreground-muted">{label}</p>
    </div>
  )
}

function DashboardPreview() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
        delayChildren: 0.2,
      },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, filter: 'blur(8px)', y: 15 },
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

  return (
    <motion.div 
      className="space-y-4"
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true }}
    >
      {/* Dashboard Header */}
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
            <Target size={18} className="text-white" />
          </div>
          <span className="font-semibold text-foreground text-lg">Habitos</span>
        </div>
        <div className="flex items-center gap-3">
          {/* Consistency Score Badge with floating label */}
          <div className="relative">
            <div className="px-4 py-2 rounded-xl bg-surface border border-border text-sm font-medium flex items-center gap-2">
              <TrendingUp size={16} className="text-primary" />
              <span className="text-primary">87% Consistency</span>
            </div>
            {/* Floating Label */}
            <div className="absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-1.5 bg-primary text-white text-xs rounded-lg font-medium">
              No streaks needed!
              <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-primary rotate-45" />
            </div>
          </div>
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-purple-500" />
        </div>
      </motion.div>

      {/* Stats Row */}
      <motion.div variants={itemVariants} className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard icon={Target} label="Today" value="75%" subtext="3 of 4 habits" color="primary" />
        <StatCard icon={TrendingUp} label="This Week" value="87%" subtext="consistency score" color="success" />
        <StatCard icon={Zap} label="XP" value="2,450" subtext="total earned" color="purple" />
        <StatCard icon={Trophy} label="Level" value="8" subtext="Habit Master" color="warning" />
      </motion.div>

      {/* Main Content Grid */}
      <div className="grid md:grid-cols-3 gap-4">
        {/* Habits List */}
        <motion.div variants={itemVariants} className="md:col-span-2 bg-surface rounded-xl p-4 border border-border">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-foreground">Today&apos;s Habits</h3>
            <button className="text-xs text-primary hover:underline flex items-center gap-1">
              <Plus size={14} /> Add
            </button>
          </div>
          <div className="space-y-2">
            <HabitItem name="Morning Meditation" time="6:00 AM" completed={true} xp={15} />
            <HabitItem name="Read 30 minutes" time="7:00 AM" completed={true} xp={20} />
            <HabitItem name="Exercise" time="8:00 AM" completed={false} skipped={true} />
            <HabitItem name="Journal" time="9:00 PM" completed={false} xp={15} />
          </div>
          {/* Message about imperfect day */}
          <div className="mt-4 pt-3 border-t border-border flex items-center gap-2 text-xs text-foreground-muted">
            <CheckCircle size={14} className="text-accent-success" />
            <span>Missing one habit? No problem. Your consistency score stays strong.</span>
          </div>
        </motion.div>

        {/* Side Panel */}
        <div className="space-y-4">
          {/* Weekly Progress */}
          <motion.div variants={itemVariants} className="relative bg-surface rounded-xl p-4 border border-border">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-foreground text-sm">Weekly Progress</h3>
              <span className="px-2 py-0.5 bg-accent-success text-white text-[10px] rounded-md font-medium">
                Weekly view
              </span>
            </div>
            <div className="flex items-end justify-between gap-2 h-16">
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => (
                <div key={`${day}-${i}`} className="flex-1 flex flex-col items-center gap-1.5">
                  <motion.div
                    initial={{ height: 0 }}
                    whileInView={{ height: `${[75, 100, 55, 85, 70, 35, 0][i]}%` }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.5 + i * 0.05, duration: 0.5, ease: 'easeOut' }}
                    className={cn(
                      'w-full rounded-sm',
                      i < 5 ? 'bg-accent-success' : i === 5 ? 'bg-accent-success/40' : 'bg-foreground/10'
                    )}
                  />
                  <span className="text-[10px] text-foreground-muted">{day}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Focus Timer */}
          <motion.div variants={itemVariants} className="bg-surface rounded-xl p-4 border border-border">
            <div className="flex items-center gap-2 mb-3">
              <Timer size={16} className="text-primary" />
              <h3 className="font-semibold text-foreground text-sm">Focus Timer</h3>
            </div>
            <div className="text-center py-2">
              <p className="text-3xl font-mono font-bold text-foreground tracking-wider">25:00</p>
              <p className="text-xs text-foreground-muted mt-1">Ready to focus</p>
            </div>
            <button className="w-full mt-3 py-2 bg-primary/20 text-primary rounded-lg text-sm font-medium hover:bg-primary/30 transition-colors border border-primary/20">
              Start Session
            </button>
          </motion.div>
        </div>
      </div>
    </motion.div>
  )
}

function StatCard({ icon: Icon, label, value, subtext, color }: { 
  icon: React.ElementType
  label: string
  value: string
  subtext: string
  color: 'primary' | 'success' | 'purple' | 'warning'
}) {
  const iconColors = {
    primary: 'text-primary',
    success: 'text-accent-success',
    purple: 'text-purple-400',
    warning: 'text-amber-400',
  }
  const valueColors = {
    primary: 'text-primary',
    success: 'text-accent-success',
    purple: 'text-purple-400',
    warning: 'text-amber-400',
  }

  return (
    <div className="bg-surface rounded-xl p-4 border border-border">
      <div className="flex items-center gap-2 mb-2">
        <Icon size={16} className={iconColors[color]} />
        <span className="text-xs text-foreground-muted">{label}</span>
      </div>
      <p className={cn('text-2xl font-bold', valueColors[color])}>{value}</p>
      <p className="text-xs text-foreground-muted mt-0.5">{subtext}</p>
    </div>
  )
}

function HabitItem({ name, time, completed, skipped, xp }: { 
  name: string
  time: string
  completed: boolean
  skipped?: boolean
  xp?: number 
}) {
  return (
    <div className={cn(
      'flex items-center gap-3 p-3 rounded-xl transition-colors',
      completed ? 'bg-foreground/5' : skipped ? 'bg-amber-500/5' : 'hover:bg-foreground/5'
    )}>
      <div className={cn(
        'w-9 h-9 rounded-xl flex items-center justify-center',
        completed ? 'bg-accent-success/20' : skipped ? 'bg-amber-500/20' : 'bg-foreground/10'
      )}>
        {completed ? (
          <CheckCircle size={18} className="text-accent-success" />
        ) : skipped ? (
          <Clock size={18} className="text-amber-400" />
        ) : (
          <div className="w-4 h-4 rounded-full border-2 border-foreground/30" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn(
          'font-medium truncate',
          completed ? 'text-foreground/50 line-through' : skipped ? 'text-foreground/60' : 'text-foreground'
        )}>{name}</p>
        <p className="text-xs text-foreground-muted">{time}</p>
      </div>
      <div className="text-right">
        {skipped ? (
          <span className="text-xs font-medium text-amber-400">Skipped</span>
        ) : xp ? (
          <span className={cn(
            'text-xs font-medium',
            completed ? 'text-accent-success' : 'text-foreground-muted'
          )}>+{xp} XP</span>
        ) : null}
      </div>
    </div>
  )
}
