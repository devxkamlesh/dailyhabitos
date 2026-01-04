import Link from 'next/link'
import type { Metadata } from 'next'
import { ArrowLeft, Clock, Calendar, Share2, CheckCircle, TrendingUp, BarChart3, Target } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Ultimate Guide to Monthly Habit Tracking 2026 | Templates & Methods',
  description: 'Master monthly habit tracking in 2026 with bullet journal methods, digital templates, and proven strategies. Learn how to track 30 days of habits effectively.',
  keywords: ['monthly habit tracker', 'habit tracker template 2026', '30 day habit tracker', 'bullet journal habit tracker', 'habit tracker printable', 'monthly tracking', 'habit calendar'],
  openGraph: {
    title: 'Ultimate Guide to Monthly Habit Tracking 2026 📊',
    description: 'Master monthly habit tracking with bullet journal methods, digital templates, and proven strategies for 2026.',
    type: 'article',
    publishedTime: '2026-01-01',
    images: [{ url: '/og-blog-monthly.png', width: 1200, height: 630, alt: 'Monthly Habit Tracker Guide 2026' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Ultimate Guide to Monthly Habit Tracking 2026 📊',
    description: 'Bullet journal methods, digital templates & proven strategies!',
    images: ['/twitter-blog-monthly.png'],
  },
}

export default function MonthlyHabitTrackerGuidePage() {
  return (
    <main className="min-h-screen bg-background py-12 px-6">
      <article className="max-w-3xl mx-auto">
        <Link href="/blog" className="inline-flex items-center gap-2 text-foreground-muted hover:text-primary mb-8">
          <ArrowLeft size={16} /> Back to Blog
        </Link>

        <header className="mb-12">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-sm font-medium text-primary bg-primary/10 px-3 py-1 rounded-full">Productivity</span>
            <span className="text-sm text-foreground-muted flex items-center gap-1"><Clock size={14} /> 10 min read</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-foreground tracking-tight mb-6">
            The Ultimate Guide to Monthly Habit Tracking in 2026
          </h1>
          <p className="text-xl text-foreground-muted mb-6">
            Master monthly habit tracking with bullet journal methods, digital templates, and proven strategies for tracking 30 days of habits effectively.
          </p>
          <div className="flex items-center gap-4 text-sm text-foreground-muted">
            <span className="flex items-center gap-1"><Calendar size={14} /> January 1, 2026</span>
            <span>By Habitos Team</span>
          </div>
        </header>

        <div className="aspect-video bg-gradient-to-br from-accent-success/20 to-primary/20 rounded-2xl flex items-center justify-center mb-12">
          <TrendingUp size={80} className="text-accent-success opacity-50" />
        </div>

        <div className="prose prose-lg max-w-none">
          <p className="text-foreground-muted text-lg leading-relaxed mb-8">
            While daily habit tracking keeps you accountable in the moment, monthly habit tracking gives you the bigger picture. It&apos;s the difference between seeing individual trees and understanding the entire forest. In this 2026 guide, we&apos;ll explore everything you need to know.
          </p>

          <h2 className="text-2xl font-bold text-foreground mt-12 mb-4">Why Monthly Habit Tracking Matters</h2>
          <div className="grid sm:grid-cols-3 gap-4 mb-8">
            <div className="bg-surface rounded-xl p-5 text-center">
              <BarChart3 className="text-primary mx-auto mb-3" size={28} />
              <h4 className="font-semibold text-foreground mb-1">See Patterns</h4>
              <p className="text-sm text-foreground-muted">Identify which days you struggle most</p>
            </div>
            <div className="bg-surface rounded-xl p-5 text-center">
              <TrendingUp className="text-accent-success mx-auto mb-3" size={28} />
              <h4 className="font-semibold text-foreground mb-1">Track Progress</h4>
              <p className="text-sm text-foreground-muted">Watch consistency improve over time</p>
            </div>
            <div className="bg-surface rounded-xl p-5 text-center">
              <Target className="text-accent-warning mx-auto mb-3" size={28} />
              <h4 className="font-semibold text-foreground mb-1">Set Goals</h4>
              <p className="text-sm text-foreground-muted">Aim for realistic monthly targets</p>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-foreground mt-12 mb-4">Bullet Journal Habit Tracker Methods</h2>
          <div className="space-y-6 mb-8">
            <div className="bg-surface rounded-xl p-6">
              <h4 className="font-semibold text-foreground mb-2">📊 The Classic Grid</h4>
              <p className="text-foreground-muted mb-3">A simple grid with habits on Y-axis and days on X-axis. Simple, effective, easy to set up.</p>
              <p className="text-sm text-primary">Best for: Beginners, minimalists</p>
            </div>
            <div className="bg-surface rounded-xl p-6">
              <h4 className="font-semibold text-foreground mb-2">🎯 The Circle Tracker</h4>
              <p className="text-foreground-muted mb-3">Circular design where each ring represents a habit. Visually striking and satisfying.</p>
              <p className="text-sm text-primary">Best for: Visual learners, artists</p>
            </div>
            <div className="bg-surface rounded-xl p-6">
              <h4 className="font-semibold text-foreground mb-2">� The Mandlala Tracker</h4>
              <p className="text-foreground-muted mb-3">Mandala-style design where completing habits fills in an intricate pattern.</p>
              <p className="text-sm text-primary">Best for: Creative types, coloring enthusiasts</p>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-foreground mt-12 mb-4">Digital vs. Paper in 2026</h2>
          <div className="bg-surface rounded-2xl p-6 mb-8">
            <div className="grid sm:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold text-foreground mb-3">📱 Digital Trackers</h4>
                <ul className="space-y-2">
                  {['Automatic reminders', 'Sync across devices', 'Built-in analytics', 'No setup time', 'Can\'t lose data'].map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-foreground-muted">
                      <CheckCircle size={14} className="text-accent-success mt-0.5 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-foreground mb-3">📓 Paper Trackers</h4>
                <ul className="space-y-2">
                  {['Tactile satisfaction', 'No screen time', 'Fully customizable', 'Part of journaling', 'No battery needed'].map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-foreground-muted">
                      <CheckCircle size={14} className="text-accent-success mt-0.5 flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-foreground mt-12 mb-4">Creating Your 30-Day Tracker</h2>
          <div className="space-y-6 mb-8">
            {[
              { num: '01', title: 'Choose 5-7 Habits Max', desc: 'Too many habits leads to tracking fatigue.' },
              { num: '02', title: 'Define Clear Success', desc: '"20 minutes of movement" is clearer than "exercise."' },
              { num: '03', title: 'Set 80% Target', desc: 'Aim for 80% completion, not 100%. Build in flexibility.' },
              { num: '04', title: 'Weekly Reviews', desc: 'Every Sunday, review your week. What worked?' },
              { num: '05', title: 'Celebrate Monthly', desc: 'At month\'s end, acknowledge your progress.' },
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

          <h2 className="text-2xl font-bold text-foreground mt-12 mb-4">Habitos Monthly Features</h2>
          <div className="bg-surface rounded-xl p-6 mb-8">
            <ul className="space-y-3">
              {[
                'Calendar heat map showing daily completion',
                'Monthly consistency percentage for each habit',
                'Trend analysis comparing month-over-month',
                'Export options for printable PDFs',
                'Weekly and monthly goal setting',
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-foreground-muted">
                  <CheckCircle size={18} className="text-accent-success mt-0.5 flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-primary/5 border border-primary/20 rounded-2xl p-8 text-center">
            <h3 className="text-xl font-bold text-foreground mb-3">Ready for Better Monthly Tracking?</h3>
            <p className="text-foreground-muted mb-6">Try Habitos free and see your monthly progress come to life.</p>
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
            <Link href="/blog/daily-habit-tracker-guide" className="group block bg-surface rounded-xl p-5 hover:shadow-lg transition-shadow">
              <span className="text-xs text-primary font-medium">Habit Building</span>
              <h4 className="font-semibold text-foreground mt-2 group-hover:text-primary transition-colors">How to Build a Daily Habit Tracker That Works</h4>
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
