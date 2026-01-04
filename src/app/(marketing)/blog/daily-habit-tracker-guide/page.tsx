import Link from 'next/link'
import type { Metadata } from 'next'
import { ArrowLeft, Clock, Calendar, Share2, CheckCircle, Target, Zap, Brain } from 'lucide-react'

export const metadata: Metadata = {
  title: 'How to Build a Daily Habit Tracker That Works in 2026 | Complete Guide',
  description: 'Learn science-backed strategies for building a daily habit tracker system in 2026. Discover why most habit apps fail and how to create lasting habits without streak anxiety.',
  keywords: ['daily habit tracker', 'habit tracker 2026', 'build habits', 'habit tracker guide', 'habit building tips', 'daily routine tracker', 'morning routine', 'habit stacking'],
  openGraph: {
    title: 'How to Build a Daily Habit Tracker That Works in 2026 📅',
    description: 'Science-backed strategies for creating a habit tracking system that builds lasting habits. No streak anxiety, just results.',
    type: 'article',
    publishedTime: '2026-01-02',
    images: [{ url: '/og-blog-daily.png', width: 1200, height: 630, alt: 'Daily Habit Tracker Guide 2026' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'How to Build a Daily Habit Tracker That Works 📅',
    description: 'Science-backed strategies for lasting habits. No streak anxiety!',
    images: ['/twitter-blog-daily.png'],
  },
}

export default function DailyHabitTrackerGuidePage() {
  return (
    <main className="min-h-screen bg-background py-12 px-6">
      <article className="max-w-3xl mx-auto">
        <Link href="/blog" className="inline-flex items-center gap-2 text-foreground-muted hover:text-primary mb-8">
          <ArrowLeft size={16} /> Back to Blog
        </Link>

        <header className="mb-12">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-sm font-medium text-primary bg-primary/10 px-3 py-1 rounded-full">Habit Building</span>
            <span className="text-sm text-foreground-muted flex items-center gap-1"><Clock size={14} /> 8 min read</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-foreground tracking-tight mb-6">
            How to Build a Daily Habit Tracker That Actually Works in 2026
          </h1>
          <p className="text-xl text-foreground-muted mb-6">
            Discover science-backed strategies for creating a daily habit tracker system that helps you build lasting habits without the guilt of broken streaks.
          </p>
          <div className="flex items-center gap-4 text-sm text-foreground-muted">
            <span className="flex items-center gap-1"><Calendar size={14} /> January 2, 2026</span>
            <span>By Habitos Team</span>
          </div>
        </header>

        <div className="aspect-video bg-gradient-to-br from-primary/20 to-accent-purple/20 rounded-2xl flex items-center justify-center mb-12">
          <Calendar size={80} className="text-primary opacity-50" />
        </div>

        <div className="prose prose-lg max-w-none">
          <p className="text-foreground-muted text-lg leading-relaxed mb-8">
            If you&apos;ve ever downloaded a habit tracker app only to abandon it after a few weeks, you&apos;re not alone. Studies show that 92% of people fail to stick with their New Year&apos;s resolutions. In this 2026 guide, we&apos;ll show you how to build a daily habit tracker that actually works.
          </p>

          <h2 className="text-2xl font-bold text-foreground mt-12 mb-4">Why Most Habit Tracker Apps Fail in 2026</h2>
          <p className="text-foreground-muted leading-relaxed mb-6">
            The problem with most habit tracker apps isn&apos;t the technology—it&apos;s the psychology. Traditional habit trackers rely on streak counting, which creates anxiety and guilt when you inevitably miss a day.
          </p>

          <div className="bg-surface rounded-2xl p-6 mb-8">
            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Brain className="text-primary" size={20} /> The Psychology Problem
            </h3>
            <ul className="space-y-3">
              {[
                'Streak anxiety creates fear of failure',
                'Missing one day feels like starting over',
                'Dopamine-driven design leads to burnout',
                'Complex features overwhelm new users',
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-foreground-muted">
                  <CheckCircle size={18} className="text-accent-error mt-0.5 flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <h2 className="text-2xl font-bold text-foreground mt-12 mb-4">The Science of Effective Habit Tracking</h2>
          <p className="text-foreground-muted leading-relaxed mb-6">
            Research from Stanford&apos;s Behavior Design Lab shows that the most effective habit tracking systems focus on consistency over perfection. Dr. BJ Fogg&apos;s &quot;Tiny Habits&quot; methodology emphasizes celebrating small wins.
          </p>

          <div className="grid sm:grid-cols-2 gap-4 mb-8">
            <div className="bg-surface rounded-xl p-5">
              <Target className="text-primary mb-3" size={24} />
              <h4 className="font-semibold text-foreground mb-2">Start Small</h4>
              <p className="text-sm text-foreground-muted">Begin with habits so small they&apos;re impossible to fail. Two minutes of reading beats zero.</p>
            </div>
            <div className="bg-surface rounded-xl p-5">
              <Zap className="text-accent-warning mb-3" size={24} />
              <h4 className="font-semibold text-foreground mb-2">Stack Habits</h4>
              <p className="text-sm text-foreground-muted">Attach new habits to existing routines. &quot;After I pour my coffee, I will journal for 5 minutes.&quot;</p>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-foreground mt-12 mb-4">Building Your 2026 Daily Habit Tracker</h2>
          <div className="space-y-6 mb-8">
            {[
              { num: '01', title: 'Choose 3-5 Core Habits', desc: 'Don\'t track everything. Focus on habits with the biggest impact.' },
              { num: '02', title: 'Set Minimum Viable Goals', desc: 'Instead of "exercise 1 hour," try "put on workout clothes."' },
              { num: '03', title: 'Track Consistency, Not Streaks', desc: 'Use a tracker that shows overall consistency rate, not just streaks.' },
              { num: '04', title: 'Review Weekly', desc: 'Set aside 10 minutes each week to review. What\'s working?' },
              { num: '05', title: 'Celebrate Small Wins', desc: 'Acknowledge every completed habit. Positive emotion reinforces behavior.' },
            ].map((step) => (
              <div key={step.num} className="flex gap-4">
                <span className="text-3xl font-bold text-primary/30">{step.num}</span>
                <div>
                  <h4 className="font-semibold text-foreground mb-1">{step.title}</h4>
                  <p className="text-foreground-muted">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <h2 className="text-2xl font-bold text-foreground mt-12 mb-4">Why Habitos is Different in 2026</h2>
          <ul className="space-y-3 mb-8">
            {[
              'No streak anxiety - we show consistency rates instead',
              'Built-in goal tracking - connect habits to bigger goals',
              'Daily journal - reflect on your progress',
              'Focus timer - deep work sessions that count toward habits',
              'Gamification done right - XP and levels that motivate without manipulating',
            ].map((item, i) => (
              <li key={i} className="flex items-start gap-3 text-foreground-muted">
                <CheckCircle size={18} className="text-accent-success mt-0.5 flex-shrink-0" />
                {item}
              </li>
            ))}
          </ul>

          <div className="bg-primary/5 border border-primary/20 rounded-2xl p-8 text-center">
            <h3 className="text-xl font-bold text-foreground mb-3">Ready to Build Better Habits in 2026?</h3>
            <p className="text-foreground-muted mb-6">Try Habitos free and experience habit tracking without the guilt.</p>
            <Link href="/signup" className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white font-semibold rounded-full hover:bg-primary-hover transition-colors">
              Start Free Today
            </Link>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-border">
          <div className="flex items-center justify-between">
            <span className="text-foreground-muted">Share this article</span>
            <button className="p-2 bg-surface rounded-lg hover:bg-surface-secondary transition-colors">
              <Share2 size={18} />
            </button>
          </div>
        </div>

        <div className="mt-16">
          <h3 className="text-xl font-bold text-foreground mb-6">Related Articles</h3>
          <div className="grid sm:grid-cols-2 gap-6">
            <Link href="/blog/monthly-habit-tracker-guide" className="group block bg-surface rounded-xl p-5 hover:shadow-lg transition-shadow">
              <span className="text-xs text-primary font-medium">Productivity</span>
              <h4 className="font-semibold text-foreground mt-2 group-hover:text-primary transition-colors">The Ultimate Guide to Monthly Habit Tracking</h4>
            </Link>
            <Link href="/blog" className="group block bg-surface rounded-xl p-5 hover:shadow-lg transition-shadow">
              <span className="text-xs text-primary font-medium">All Articles</span>
              <h4 className="font-semibold text-foreground mt-2 group-hover:text-primary transition-colors">View All Blog Posts</h4>
            </Link>
          </div>
        </div>
      </article>
    </main>
  )
}
