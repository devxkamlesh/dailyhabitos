import Link from 'next/link'
import type { Metadata } from 'next'
import { 
  Target, Flag, TrendingUp, Calendar, BarChart3, 
  Sparkles, ArrowRight, Zap, Trophy, CheckCircle,
  Milestone, Clock, Star, Layers
} from 'lucide-react'

export const metadata: Metadata = {
  title: 'Goal Tracking Features - Set & Achieve Your Goals',
  description: 'Set SMART goals, break them into milestones, and track progress with beautiful visualizations. Perfect for New Year resolutions, quarterly goals, and life objectives.',
  keywords: ['goal tracker', 'goal setting app', 'SMART goals', 'goal tracking features', 'milestone tracking', 'goal progress tracker'],
  openGraph: {
    title: 'Goal Tracking Features | Habitos',
    description: 'Set SMART goals, track milestones, and achieve your dreams with Habitos.',
    images: [{ url: '/og-features-goals.png', width: 1200, height: 630, alt: 'Habitos Goal Tracking Features' }],
  },
  alternates: {
    canonical: 'https://dailyhabitos.online/features/goals',
  },
}

const goalFeatures = [
  {
    icon: Target,
    title: 'SMART Goals',
    description: 'Create Specific, Measurable, Achievable, Relevant, and Time-bound goals.',
  },
  {
    icon: Milestone,
    title: 'Milestone Tracking',
    description: 'Break big goals into smaller milestones for steady progress.',
  },
  {
    icon: Calendar,
    title: 'Deadline Management',
    description: 'Set target dates and get reminders as deadlines approach.',
  },
  {
    icon: TrendingUp,
    title: 'Progress Visualization',
    description: 'Beautiful charts and progress bars to see how far you\'ve come.',
  },
  {
    icon: Layers,
    title: 'Goal Categories',
    description: 'Organize goals by career, health, finance, personal, or custom categories.',
  },
  {
    icon: Flag,
    title: 'Priority Levels',
    description: 'Mark goals as high, medium, or low priority to focus on what matters.',
  },
  {
    icon: BarChart3,
    title: 'Analytics & Insights',
    description: 'Track completion rates and identify patterns in your goal achievement.',
  },
  {
    icon: Trophy,
    title: 'Achievement Rewards',
    description: 'Earn XP and badges when you complete goals and milestones.',
  },
]

const useCases = [
  { title: 'New Year Resolutions', description: 'Track your annual goals with monthly milestones' },
  { title: 'Quarterly OKRs', description: 'Set and measure objectives and key results' },
  { title: 'Fitness Goals', description: 'Track weight loss, running distance, or gym sessions' },
  { title: 'Learning Goals', description: 'Complete courses, read books, or learn new skills' },
  { title: 'Financial Goals', description: 'Save money, pay off debt, or build investments' },
  { title: 'Career Goals', description: 'Get promoted, switch jobs, or start a business' },
]

export default function GoalsFeaturePage() {
  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative py-20 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-purple-500/5 via-transparent to-transparent" />
        <div className="absolute top-20 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
        
        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-sm font-medium mb-6">
            <Target className="h-4 w-4" />
            Goal Tracking
          </div>
          
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
            Set Goals.
            <span className="block bg-gradient-to-r from-purple-500 via-pink-500 to-primary bg-clip-text text-transparent">
              Achieve Dreams.
            </span>
          </h1>
          
          <p className="text-lg text-foreground-muted max-w-2xl mx-auto mb-8">
            Turn your biggest dreams into achievable goals. Set SMART goals, break them into milestones, 
            and track your progress with beautiful visualizations.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/signup"
              className="group flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-purple-500/25 transition-all"
            >
              Start Setting Goals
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

      {/* Features Grid */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Powerful Goal Tracking Features
            </h2>
            <p className="text-foreground-muted max-w-2xl mx-auto">
              Everything you need to set, track, and achieve your most ambitious goals.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {goalFeatures.map((feature, i) => (
              <div 
                key={i}
                className="bg-card border border-border rounded-xl p-6 hover:border-purple-500/50 transition-colors"
              >
                <div className="inline-flex p-3 bg-purple-500/10 rounded-xl mb-4">
                  <feature.icon className="h-6 w-6 text-purple-400" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">{feature.title}</h3>
                <p className="text-sm text-foreground-muted">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-4 bg-surface/50">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              How Goal Tracking Works
            </h2>
          </div>

          <div className="space-y-8">
            {[
              { step: '01', title: 'Define Your Goal', description: 'Set a clear, measurable goal with a target date. Use our SMART goal template for best results.' },
              { step: '02', title: 'Break Into Milestones', description: 'Divide your goal into smaller milestones. Each milestone brings you closer to success.' },
              { step: '03', title: 'Track Progress', description: 'Update your progress regularly. Watch your completion percentage grow over time.' },
              { step: '04', title: 'Celebrate Achievement', description: 'Earn XP, badges, and rewards when you complete milestones and goals.' },
            ].map((item, i) => (
              <div key={i} className="flex gap-6 items-start">
                <div className="w-12 h-12 rounded-full bg-purple-500/10 border-2 border-purple-500 flex items-center justify-center shrink-0">
                  <span className="text-sm font-bold text-purple-400">{item.step}</span>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-1">{item.title}</h3>
                  <p className="text-foreground-muted">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Perfect For Any Goal
            </h2>
            <p className="text-foreground-muted">
              Whether it's personal growth, career advancement, or health improvement.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {useCases.map((useCase, i) => (
              <div key={i} className="bg-card border border-border rounded-xl p-6">
                <CheckCircle className="h-8 w-8 text-purple-400 mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">{useCase.title}</h3>
                <p className="text-sm text-foreground-muted">{useCase.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-primary/10 border border-white/10 rounded-2xl p-8 md:p-12 text-center">
            <h2 className="text-3xl font-bold text-foreground mb-4">
              Ready to Achieve Your Goals?
            </h2>
            <p className="text-foreground-muted mb-8">
              Start setting and tracking goals today. Free forever.
            </p>
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-purple-500/25 transition-all"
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
