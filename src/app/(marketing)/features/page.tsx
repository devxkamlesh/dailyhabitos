'use client'

import Link from 'next/link'
import { 
  Target, Timer, Calendar, BookOpen, ShoppingBag, Trophy, 
  Flame, Zap, Bell, Users, BarChart3, Shield, Sparkles,
  Check, ArrowRight, Star, Clock, Coins,
  Smartphone, Globe, Palette
} from 'lucide-react'

const mainFeatures = [
  {
    icon: Target,
    title: 'Smart Habit Tracking',
    description: 'Track boolean and numeric habits with intelligent scheduling. Set daily, weekday, or custom schedules for each habit.',
    color: 'from-blue-500 to-cyan-500',
    features: [
      'Boolean & numeric habit types',
      'Custom scheduling (daily, weekdays, custom)',
      'Category organization',
      'Habit notes & mood tracking',
      'Drag & drop reordering'
    ]
  },
  {
    icon: Timer,
    title: 'Focus Timer',
    description: 'Pomodoro-style focus sessions with automatic habit completion. Stay productive with customizable work/break intervals.',
    color: 'from-purple-500 to-pink-500',
    features: [
      '25/5/15 Pomodoro cycles',
      'Auto-complete focus habits',
      'Session history & stats',
      'Custom timer durations',
      'Background timer support'
    ]
  },
  {
    icon: Calendar,
    title: 'Google Calendar Sync',
    description: 'Seamlessly integrate your habits with Google Calendar. View events alongside habits and sync your schedule.',
    color: 'from-green-500 to-emerald-500',
    badge: 'New',
    features: [
      'Two-way calendar sync',
      'View Google events in app',
      'Habit scheduling on calendar',
      'Monthly & weekly views',
      'Perfect day indicators'
    ]
  },
  {
    icon: BookOpen,
    title: 'Daily Journal',
    description: 'Reflect on your day with mood tracking, gratitude, wins, and challenges. Build self-awareness through daily writing.',
    color: 'from-amber-500 to-orange-500',
    features: [
      'Mood tracking (5 levels)',
      'Gratitude & reflection sections',
      'Wins & challenges tracking',
      'Journal streaks',
      'Word count stats'
    ]
  },
  {
    icon: Flame,
    title: 'Streak System',
    description: 'Build momentum with powerful streak tracking. Protect your progress with streak freezes and earn milestone rewards.',
    color: 'from-red-500 to-rose-500',
    features: [
      'Per-habit streak tracking',
      'Streak freeze protection',
      'Milestone badges (7, 30, 100 days)',
      'Longest streak records',
      'Streak recovery options'
    ]
  },
  {
    icon: Trophy,
    title: 'Achievements & XP',
    description: 'Level up as you build habits. Earn XP, unlock achievements, and climb the leaderboard with friends.',
    color: 'from-yellow-500 to-amber-500',
    features: [
      'XP rewards for completions',
      '50+ achievements to unlock',
      'Level progression system',
      'Daily & weekly bonuses',
      'Perfect day rewards'
    ]
  },
]

const additionalFeatures = [
  { icon: ShoppingBag, title: 'Reward Shop', description: 'Spend coins on avatars, frames, power-ups, and more' },
  { icon: Users, title: 'Social Features', description: 'Add friends, compare progress, and compete on leaderboards' },
  { icon: Bell, title: 'Smart Reminders', description: 'Custom notifications at the perfect time for each habit' },
  { icon: BarChart3, title: 'Analytics Dashboard', description: 'Deep insights into your habit patterns and progress' },
  { icon: Shield, title: 'Privacy First', description: 'Your data is encrypted and never sold to third parties' },
  { icon: Palette, title: 'Customization', description: 'Custom icons and colors for your habits (Pro+)' },
  { icon: Smartphone, title: 'Mobile Ready', description: 'Fully responsive design works on any device' },
  { icon: Globe, title: 'Timezone Support', description: 'Accurate tracking no matter where you are' },
]

const stats = [
  { value: '50+', label: 'Achievements' },
  { value: '100+', label: 'Habit Templates' },
  { value: '25min', label: 'Focus Sessions' },
  { value: '∞', label: 'Possibilities' },
]

export default function FeaturesPage() {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative py-20 px-4 overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute top-40 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
        
        <div className="relative max-w-6xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
            <Sparkles className="h-4 w-4" />
            Everything you need to build better habits
          </div>
          
          <h1 className="text-4xl md:text-6xl font-bold text-foreground mb-6">
            Powerful Features for
            <span className="block bg-gradient-to-r from-primary via-purple-500 to-pink-500 bg-clip-text text-transparent">
              Habit Mastery
            </span>
          </h1>
          
          <p className="text-lg md:text-xl text-foreground-muted max-w-2xl mx-auto mb-10">
            From simple habit tracking to advanced analytics, focus timers, and gamification — 
            Daily Habit OS has everything you need to transform your daily routines.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/signup"
              className="group flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-primary to-purple-500 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-primary/25 transition-all"
            >
              Start Building Habits
              <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link
              href="/pricing"
              className="px-8 py-4 text-foreground font-medium hover:text-primary transition-colors"
            >
              View Pricing
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-12 px-4 border-y border-white/10 bg-surface/50">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, i) => (
              <div key={i} className="text-center">
                <p className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent">
                  {stat.value}
                </p>
                <p className="text-foreground-muted">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Main Features */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Core Features
            </h2>
            <p className="text-foreground-muted max-w-2xl mx-auto">
              Six powerful modules designed to help you build lasting habits and achieve your goals.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {mainFeatures.map((feature, i) => (
              <div 
                key={i}
                className="group relative bg-card border border-border rounded-2xl p-6 hover:border-primary/50 transition-all duration-300 hover:-translate-y-1"
              >
                {feature.badge && (
                  <span className="absolute top-4 right-4 px-2 py-1 bg-green-500/10 text-green-400 text-xs font-medium rounded-full">
                    {feature.badge}
                  </span>
                )}
                
                <div className={`inline-flex p-3 rounded-xl bg-gradient-to-br ${feature.color} mb-4`}>
                  <feature.icon className="h-6 w-6 text-white" />
                </div>
                
                <h3 className="text-xl font-semibold text-foreground mb-2">
                  {feature.title}
                </h3>
                
                <p className="text-foreground-muted text-sm mb-4">
                  {feature.description}
                </p>
                
                <ul className="space-y-2">
                  {feature.features.map((item, j) => (
                    <li key={j} className="flex items-center gap-2 text-sm text-foreground-muted">
                      <Check className="h-4 w-4 text-green-400 shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Focus Timer Highlight */}
      <section className="py-20 px-4 bg-gradient-to-b from-purple-500/5 to-transparent">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 text-purple-400 text-sm font-medium mb-4">
                <Timer className="h-4 w-4" />
                Focus Timer
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
                Stay Focused with Pomodoro
              </h2>
              <p className="text-foreground-muted mb-6">
                Our built-in focus timer uses the proven Pomodoro technique to help you maintain 
                deep focus. Link timers to habits for automatic completion and earn bonus rewards.
              </p>
              
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-purple-500/10 rounded-lg">
                    <Clock className="h-5 w-5 text-purple-400" />
                  </div>
                  <div>
                    <h4 className="font-medium text-foreground">Customizable Intervals</h4>
                    <p className="text-sm text-foreground-muted">Set your own focus, short break, and long break durations</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-purple-500/10 rounded-lg">
                    <Zap className="h-5 w-5 text-purple-400" />
                  </div>
                  <div>
                    <h4 className="font-medium text-foreground">Auto-Complete Habits</h4>
                    <p className="text-sm text-foreground-muted">Focus habits complete automatically when timer ends</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-purple-500/10 rounded-lg">
                    <Coins className="h-5 w-5 text-purple-400" />
                  </div>
                  <div>
                    <h4 className="font-medium text-foreground">Bonus Rewards</h4>
                    <p className="text-sm text-foreground-muted">Earn 2x XP and 3 coins for focus habit completions</p>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Timer Preview */}
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-3xl blur-2xl" />
              <div className="relative bg-card border border-border rounded-2xl p-8">
                <div className="flex flex-col items-center">
                  <div className="relative w-48 h-48 mb-6">
                    <svg className="w-full h-full -rotate-90">
                      <circle
                        cx="96"
                        cy="96"
                        r="88"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="8"
                        className="text-surface"
                      />
                      <circle
                        cx="96"
                        cy="96"
                        r="88"
                        fill="none"
                        stroke="url(#gradient)"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={553}
                        strokeDashoffset={553 * 0.25}
                      />
                      <defs>
                        <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#a855f7" />
                          <stop offset="100%" stopColor="#ec4899" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-4xl font-bold text-foreground">18:45</span>
                      <span className="text-sm text-foreground-muted">Focus Time</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-foreground-muted">
                    <span className="px-3 py-1 bg-purple-500/10 text-purple-400 rounded-full">Session 2/4</span>
                    <span>•</span>
                    <span>+25 XP</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Additional Features Grid */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              And Much More
            </h2>
            <p className="text-foreground-muted">
              Discover all the features that make Daily Habit OS the complete habit tracking solution.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {additionalFeatures.map((feature, i) => (
              <div 
                key={i}
                className="bg-card border border-border rounded-xl p-4 hover:border-primary/50 transition-colors"
              >
                <feature.icon className="h-8 w-8 text-primary mb-3" />
                <h3 className="font-medium text-foreground mb-1">{feature.title}</h3>
                <p className="text-xs text-foreground-muted">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="relative bg-gradient-to-r from-primary/10 via-purple-500/10 to-pink-500/10 border border-white/10 rounded-3xl p-8 md:p-12 text-center overflow-hidden">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-primary/20 rounded-full blur-3xl" />
            
            <div className="relative">
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
                Ready to Transform Your Habits?
              </h2>
              <p className="text-foreground-muted mb-8 max-w-xl mx-auto">
                Join thousands of users who are building better habits every day. 
                Start your journey for free — no credit card required.
              </p>
              
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link
                  href="/signup"
                  className="group flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-primary to-purple-500 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-primary/25 transition-all"
                >
                  Get Started Free
                  <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link
                  href="/pricing"
                  className="px-8 py-4 text-foreground font-medium border border-border rounded-xl hover:bg-surface transition-colors"
                >
                  Compare Plans
                </Link>
              </div>
              
              <p className="mt-6 text-sm text-foreground-muted">
                <Star className="inline h-4 w-4 text-yellow-400 mr-1" />
                Free forever plan available • No credit card required
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
