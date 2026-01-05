import Link from 'next/link'
import type { Metadata } from 'next'
import { 
  Search, BookOpen, MessageCircle, Mail, ArrowRight,
  HelpCircle, Zap, Target, Timer, BookMarked, Trophy,
  Settings, CreditCard, Users, Shield
} from 'lucide-react'

export const metadata: Metadata = {
  title: 'Help Center - Habitos Support & Documentation',
  description: 'Get help with Habitos. Find answers to common questions, browse documentation, and contact our support team.',
  keywords: ['habitos help', 'habitos support', 'habitos documentation', 'habit tracker help', 'habitos faq'],
  openGraph: {
    title: 'Help Center | Habitos',
    description: 'Find answers, browse documentation, and get support for Habitos.',
    images: [{ url: '/og-help.png', width: 1200, height: 630, alt: 'Habitos Help Center' }],
  },
  alternates: {
    canonical: 'https://dailyhabitos.online/help',
  },
}

const categories = [
  {
    icon: Target,
    title: 'Getting Started',
    description: 'Learn the basics of habit tracking',
    articles: ['Creating your first habit', 'Understanding Consistency Score™', 'Setting up reminders'],
  },
  {
    icon: Zap,
    title: 'Habits & Tracking',
    description: 'Master habit tracking features',
    articles: ['Habit types explained', 'Scheduling options', 'Tracking numeric habits'],
  },
  {
    icon: Timer,
    title: 'Focus Timer',
    description: 'Pomodoro and focus sessions',
    articles: ['Using the focus timer', 'Customizing intervals', 'Focus habit integration'],
  },
  {
    icon: BookMarked,
    title: 'Journal',
    description: 'Daily journaling features',
    articles: ['Writing journal entries', 'Mood tracking', 'Gratitude prompts'],
  },
  {
    icon: Trophy,
    title: 'Gamification',
    description: 'XP, levels, and achievements',
    articles: ['How XP works', 'Unlocking achievements', 'Leaderboard rankings'],
  },
  {
    icon: Settings,
    title: 'Account & Settings',
    description: 'Manage your account',
    articles: ['Profile settings', 'Notification preferences', 'Data export'],
  },
  {
    icon: CreditCard,
    title: 'Billing & Plans',
    description: 'Subscription and payments',
    articles: ['Plan comparison', 'Upgrading your plan', 'Cancellation policy'],
  },
  {
    icon: Shield,
    title: 'Privacy & Security',
    description: 'Your data and privacy',
    articles: ['Data protection', 'Account security', 'GDPR compliance'],
  },
]

const popularArticles = [
  'How does Consistency Score™ work?',
  'What happens if I miss a day?',
  'How to set up habit reminders',
  'Difference between Free and Pro plans',
  'How to export my data',
  'Connecting Google Calendar',
]

export default function HelpPage() {
  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative py-20 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
        
        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
            <HelpCircle className="h-4 w-4" />
            Help Center
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
            How can we help you?
          </h1>
          
          <p className="text-lg text-foreground-muted max-w-2xl mx-auto mb-8">
            Find answers to common questions, browse our documentation, or contact our support team.
          </p>

          {/* Search Bar */}
          <div className="max-w-xl mx-auto">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-foreground-muted" />
              <input
                type="text"
                placeholder="Search for help articles..."
                className="w-full pl-12 pr-4 py-4 bg-card border border-border rounded-xl text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Popular Articles */}
      <section className="py-12 px-4 bg-surface/50">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-lg font-semibold text-foreground mb-4">Popular Articles</h2>
          <div className="grid md:grid-cols-2 gap-3">
            {popularArticles.map((article, i) => (
              <Link
                key={i}
                href="#"
                className="flex items-center gap-3 p-4 bg-card border border-border rounded-xl hover:border-primary/50 transition-colors"
              >
                <BookOpen className="h-5 w-5 text-primary shrink-0" />
                <span className="text-foreground">{article}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold text-foreground mb-8 text-center">Browse by Category</h2>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {categories.map((category, i) => (
              <div key={i} className="bg-card border border-border rounded-xl p-6 hover:border-primary/50 transition-colors">
                <div className="inline-flex p-3 bg-primary/10 rounded-xl mb-4">
                  <category.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-1">{category.title}</h3>
                <p className="text-sm text-foreground-muted mb-4">{category.description}</p>
                <ul className="space-y-2">
                  {category.articles.map((article, j) => (
                    <li key={j}>
                      <Link href="#" className="text-sm text-primary hover:underline">
                        {article}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Support */}
      <section className="py-16 px-4 bg-surface/50">
        <div className="max-w-4xl mx-auto">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-card border border-border rounded-xl p-8">
              <MessageCircle className="h-10 w-10 text-primary mb-4" />
              <h3 className="text-xl font-semibold text-foreground mb-2">Community Support</h3>
              <p className="text-foreground-muted mb-4">
                Join our community to get help from other users and share tips.
              </p>
              <Link
                href="/community"
                className="inline-flex items-center gap-2 text-primary font-medium hover:underline"
              >
                Visit Community
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            
            <div className="bg-card border border-border rounded-xl p-8">
              <Mail className="h-10 w-10 text-primary mb-4" />
              <h3 className="text-xl font-semibold text-foreground mb-2">Email Support</h3>
              <p className="text-foreground-muted mb-4">
                Can't find what you're looking for? Our support team is here to help.
              </p>
              <a
                href="mailto:support@dailyhabitos.online"
                className="inline-flex items-center gap-2 text-primary font-medium hover:underline"
              >
                Contact Support
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Link */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-2xl font-bold text-foreground mb-4">Still have questions?</h2>
          <p className="text-foreground-muted mb-6">
            Check out our frequently asked questions for quick answers.
          </p>
          <Link
            href="/#faq"
            className="inline-flex items-center gap-2 px-8 py-4 bg-primary text-white font-semibold rounded-xl hover:bg-primary/90 transition-colors"
          >
            View FAQ
            <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>
    </div>
  )
}
