'use client'

import Link from 'next/link'
import { 
  Sparkles, Rocket, Bug, Zap, ArrowRight,
  Bell, Shield, Star, CheckCircle
} from 'lucide-react'

type ChangeType = 'feature' | 'improvement' | 'fix' | 'breaking'

interface Change {
  type: ChangeType
  title: string
  description?: string
}

interface Release {
  version: string
  date: string
  title: string
  highlights?: string[]
  changes: Change[]
}

const releases: Release[] = [
  {
    version: '1.0.0',
    date: 'December 29, 2025',
    title: 'Initial Release',
    highlights: [
      'Complete habit tracking with streaks & XP',
      'Focus Timer with Pomodoro technique',
      'Google Calendar Integration',
      'Daily Journal with mood tracking',
      'Reward Shop & Achievements'
    ],
    changes: [
      { type: 'feature', title: 'Habit Tracking', description: 'Create, edit, and complete boolean & numeric habits' },
      { type: 'feature', title: 'Streak System', description: 'Per-habit streaks with longest streak records and freeze protection' },
      { type: 'feature', title: 'XP & Leveling', description: 'Earn XP for completions and level up your profile' },
      { type: 'feature', title: 'Focus Timer', description: 'Pomodoro timer with 25/5/15 minute cycles and auto-complete habits' },
      { type: 'feature', title: 'Google Calendar Sync', description: 'Two-way sync between habits and Google Calendar' },
      { type: 'feature', title: 'Daily Journal', description: 'Write reflections with mood tracking, wins & challenges' },
      { type: 'feature', title: 'Achievement System', description: '50+ achievements to unlock across multiple categories' },
      { type: 'feature', title: 'Reward Shop', description: 'Spend coins on avatars, frames, and power-ups' },
      { type: 'feature', title: 'Friend System', description: 'Add friends, view progress, and compete on leaderboards' },
      { type: 'feature', title: 'Calendar Views', description: 'Monthly and weekly views with completion indicators' },
      { type: 'feature', title: 'Push Notifications', description: 'Custom reminders for each habit' },
      { type: 'feature', title: 'Admin Dashboard', description: 'Full admin panel with user management and analytics' },
      { type: 'feature', title: 'Newsletter System', description: 'Subscribe to updates with admin campaign management' },
      { type: 'feature', title: 'Dark Mode', description: 'Light, dark, and auto theme support' },
      { type: 'feature', title: 'Responsive Design', description: 'Works seamlessly on desktop, tablet, and mobile' },
    ]
  },
]

const changeTypeConfig = {
  feature: { label: 'New', color: 'bg-green-500/10 text-green-400', icon: Sparkles },
  improvement: { label: 'Improved', color: 'bg-blue-500/10 text-blue-400', icon: Zap },
  fix: { label: 'Fixed', color: 'bg-amber-500/10 text-amber-400', icon: Bug },
  breaking: { label: 'Breaking', color: 'bg-red-500/10 text-red-400', icon: Shield },
}

export default function ChangelogPage() {
  return (
    <div className="min-h-screen py-16 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
            <Rocket className="h-4 w-4" />
            Changelog
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            What&apos;s New
          </h1>
          
          <p className="text-lg text-foreground-muted max-w-2xl mx-auto">
            All the latest updates, improvements, and fixes to Daily Habit OS.
            We ship new features every week.
          </p>
        </div>

        {/* Subscribe Banner */}
        <div className="mb-12 p-4 bg-gradient-to-r from-primary/10 to-purple-500/10 border border-primary/20 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Bell className="h-5 w-5 text-primary" />
            <span className="text-foreground">Get notified about new releases</span>
          </div>
          <Link
            href="/#newsletter"
            className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-hover transition-colors"
          >
            Subscribe
          </Link>
        </div>

        {/* Releases */}
        <div className="space-y-12">
          {releases.map((release, i) => (
            <article key={i} className="relative">
              {/* Timeline line */}
              {i < releases.length - 1 && (
                <div className="absolute left-[19px] top-12 bottom-0 w-0.5 bg-border" />
              )}
              
              {/* Version badge */}
              <div className="flex items-center gap-4 mb-4">
                <div className="relative z-10 flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-primary to-purple-500 text-white font-bold text-sm">
                  {release.version.split('.')[1]}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-foreground">v{release.version}</h2>
                    {i === 0 && (
                      <span className="px-2 py-0.5 bg-green-500/10 text-green-400 text-xs font-medium rounded-full">
                        Latest
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-foreground-muted">{release.date}</p>
                </div>
              </div>

              {/* Release content */}
              <div className="ml-14">
                <h3 className="text-lg font-semibold text-foreground mb-3">{release.title}</h3>
                
                {/* Highlights */}
                {release.highlights && (
                  <div className="mb-4 p-4 bg-surface/50 border border-border rounded-xl">
                    <p className="text-xs font-medium text-foreground-muted uppercase tracking-wider mb-2">Highlights</p>
                    <ul className="space-y-1">
                      {release.highlights.map((highlight, j) => (
                        <li key={j} className="flex items-center gap-2 text-sm text-foreground">
                          <CheckCircle className="h-4 w-4 text-green-400 shrink-0" />
                          {highlight}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Changes */}
                <div className="space-y-2">
                  {release.changes.map((change, j) => {
                    const config = changeTypeConfig[change.type]
                    return (
                      <div key={j} className="flex items-start gap-3 py-2">
                        <span className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${config.color}`}>
                          <config.icon className="h-3 w-3" />
                          {config.label}
                        </span>
                        <div className="flex-1">
                          <p className="text-sm text-foreground font-medium">{change.title}</p>
                          {change.description && (
                            <p className="text-sm text-foreground-muted">{change.description}</p>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Footer CTA */}
        <div className="mt-16 text-center">
          <div className="bg-card border border-border rounded-2xl p-8">
            <Star className="h-10 w-10 text-yellow-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-foreground mb-2">Want to See What&apos;s Next?</h2>
            <p className="text-foreground-muted mb-6">
              Check out our roadmap to see upcoming features and vote on what we build next.
            </p>
            <Link
              href="/roadmap"
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white font-medium rounded-xl hover:bg-primary-hover transition-colors"
            >
              View Roadmap
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
