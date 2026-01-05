import Link from 'next/link'
import type { Metadata } from 'next'
import { 
  CheckCircle, Target, Calendar, Bell, BarChart3, 
  Sparkles, ArrowRight, Zap, Trophy, Flame,
  Clock, Repeat, Tag, Palette, Star
} from 'lucide-react'

export const metadata: Metadata = {
  title: 'Habit Tracking Features - Build Daily Habits That Stick',
  description: 'Discover powerful habit tracking features in Habitos. Track unlimited habits, set custom schedules, get smart reminders, and build consistency without streak anxiety.',
  keywords: ['habit tracker features', 'daily habit tracking', 'habit tracker app features', 'habit building tools', 'habit reminders', 'habit streaks'],
  openGraph: {
    title: 'Habit Tracking Features | Habitos',
    description: 'Track unlimited habits with smart scheduling, reminders, and analytics. No streak anxiety.',
    images: [{ url: '/og-features-habits.png', width: 1200, height: 630, alt: 'Habitos Habit Tracking Features' }],
  },
  alternates: {
    canonical: 'https://dailyhabitos.online/features/habits',
  },
}

const habitFeatures = [
  {
    icon: CheckCircle,
    title: 'Unlimited Habits',
    description: 'Track as many habits as you want. No limits on the free plan.',
  },
  {
    icon: Calendar,
    title: 'Flexible Scheduling',
    description: 'Daily, weekdays, weekends, or custom days. You decide when.',
  },
  {
    icon: Bell,
    title: 'Smart Reminders',
    description: 'Get notified at the perfect time for each habit.',
  },
  {
    icon: Repeat,
    title: 'Habit Types',
    description: 'Boolean (yes/no) or numeric habits with custom targets.',
  },
  {
    icon: Tag,
    title: 'Categories & Tags',
    description: 'Organize habits by health, work, learning, or custom categories.',
  },
  {
    icon: Palette,
    title: 'Custom Icons & Colors',
    description: 'Personalize each habit with icons and colors (Pro+).',
  },
  {
    icon: BarChart3,
    title: 'Progress Analytics',
    description: 'See completion rates, trends, and insights over time.',
  },
  {
    icon: Flame,
    title: 'Streak Tracking',
    description: 'Build momentum with streaks, but no punishment for missing days.',
  },
]

const benefits = [
  { icon: Zap, text: 'Build habits 3x faster with our proven system' },
  { icon: Trophy, text: 'Earn XP and level up as you complete habits' },
  { icon: Star, text: 'Consistency Score™ rewards progress, not perfection' },
  { icon: Clock, text: 'Takes less than 30 seconds to log your habits' },
]

export default function HabitsFeaturePage() {
  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative py-20 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        
        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
            <CheckCircle className="h-4 w-4" />
            Habit Tracking
          </div>
          
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
            Build Daily Habits
            <span className="block bg-gradient-to-r from-primary via-purple-500 to-pink-500 bg-clip-text text-transparent">
              That Actually Stick
            </span>
          </h1>
          
          <p className="text-lg text-foreground-muted max-w-2xl mx-auto mb-8">
            Track unlimited habits with flexible scheduling, smart reminders, and beautiful analytics. 
            No streak anxiety—just sustainable habit building with our Consistency Score™.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/signup"
              className="group flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-primary to-purple-500 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-primary/25 transition-all"
            >
              Start Tracking Free
              <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link
              href="/features"
              className="px-8 py-4 text-foreground font-medium hover:text-primary transition-colors"
            >
              View All Features
            </Link>
          </div>
        </div>
      </section>

      {/* Benefits Strip */}
      <section className="py-8 px-4 border-y border-border bg-surface/50">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {benefits.map((benefit, i) => (
              <div key={i} className="flex items-center gap-3">
                <benefit.icon className="h-5 w-5 text-primary shrink-0" />
                <span className="text-sm text-foreground-muted">{benefit.text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Everything You Need to Build Better Habits
            </h2>
            <p className="text-foreground-muted max-w-2xl mx-auto">
              Powerful features designed to help you create lasting habits without the stress.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {habitFeatures.map((feature, i) => (
              <div 
                key={i}
                className="bg-card border border-border rounded-xl p-6 hover:border-primary/50 transition-colors"
              >
                <div className="inline-flex p-3 bg-primary/10 rounded-xl mb-4">
                  <feature.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">{feature.title}</h3>
                <p className="text-sm text-foreground-muted">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Consistency Score Section */}
      <section className="py-20 px-4 bg-surface/50">
        <div className="max-w-4xl mx-auto text-center">
          <Sparkles className="h-12 w-12 text-primary mx-auto mb-6" />
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Introducing Consistency Score™
          </h2>
          <p className="text-lg text-foreground-muted mb-8 max-w-2xl mx-auto">
            Unlike traditional streak-based trackers, our Consistency Score™ measures your overall 
            habit consistency over time. Miss a day? No problem. Your score reflects your true progress, 
            not just your perfect days.
          </p>
          <div className="inline-flex items-center gap-4 px-6 py-4 bg-card border border-border rounded-2xl">
            <div className="text-4xl font-bold text-primary">87%</div>
            <div className="text-left">
              <p className="font-medium text-foreground">Consistency Score</p>
              <p className="text-sm text-foreground-muted">Based on last 30 days</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-gradient-to-r from-primary/10 via-purple-500/10 to-pink-500/10 border border-white/10 rounded-2xl p-8 md:p-12 text-center">
            <h2 className="text-3xl font-bold text-foreground mb-4">
              Ready to Build Better Habits?
            </h2>
            <p className="text-foreground-muted mb-8">
              Join 1,000+ users building habits with Habitos. Free forever.
            </p>
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-primary to-purple-500 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-primary/25 transition-all"
            >
              Get Started Free
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
