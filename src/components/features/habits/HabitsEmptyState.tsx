'use client'

import { Target, Sparkles, BookOpen, Video } from 'lucide-react'
import Link from 'next/link'
import { useOnboarding } from '@/lib/hooks/use-onboarding'

export function HabitsEmptyState() {
  const { startTutorial } = useOnboarding()

  return (
    <div className="flex flex-col items-center justify-center py-16 px-4">
      <div className="max-w-md w-full text-center">
        {/* Icon */}
        <div className="inline-flex items-center justify-center w-24 h-24 rounded-3xl bg-gradient-to-br from-primary to-accent-purple mb-6">
          <Target size={48} className="text-white" />
        </div>

        {/* Title */}
        <h2 className="text-3xl font-bold text-foreground mb-3">
          Create Your First Habit
        </h2>
        <p className="text-foreground-muted text-lg mb-8">
          Start building better routines today. Track your progress, earn rewards, and level up!
        </p>

        {/* Primary CTA */}
        <Link
          href="/habits/new"
          className="inline-flex items-center justify-center gap-2 w-full rounded-xl bg-primary py-4 px-6 font-semibold text-white shadow-lg shadow-primary/20 transition hover:opacity-90 mb-4"
        >
          <Target size={20} />
          Create Your First Habit
        </Link>

        {/* Secondary Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
          <button
            onClick={startTutorial}
            className="flex items-center justify-center gap-2 rounded-xl border-2 border-primary bg-primary/5 py-3 px-4 font-medium text-primary transition hover:bg-primary/10"
          >
            <Sparkles size={18} />
            Start Tutorial
          </button>
          
          <a
            href="https://www.youtube.com/watch?v=dQw4w9WgXcQ"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl border-2 border-border bg-background py-3 px-4 font-medium text-foreground transition hover:border-foreground-muted hover:bg-surface"
          >
            <Video size={18} />
            Watch Demo
          </a>
        </div>

        {/* Tips */}
        <div className="rounded-2xl border border-border bg-card p-6 text-left">
          <div className="flex items-center gap-2 mb-4">
            <BookOpen size={20} className="text-primary" />
            <h3 className="font-semibold text-foreground">Quick Tips</h3>
          </div>
          <ul className="space-y-3 text-sm text-foreground-muted">
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">•</span>
              <span>Start small - pick 1-3 habits to build consistency</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">•</span>
              <span>Set specific times for your habits (e.g., "8 AM meditation")</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">•</span>
              <span>Track daily to build streaks and earn rewards</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary mt-0.5">•</span>
              <span>Use the focus timer for time-based habits</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}
