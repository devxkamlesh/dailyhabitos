import Link from 'next/link'
import type { Metadata } from 'next'
import { 
  Users, MessageSquare, Twitter, Github, Linkedin, Instagram,
  Heart, Sparkles, ArrowRight, ExternalLink, Star, Trophy
} from 'lucide-react'

export const metadata: Metadata = {
  title: 'Community - Join 50,000+ Habit Builders',
  description: 'Join the Habitos community! Connect with 50,000+ habit builders on Twitter, Instagram, and Discord. Share your progress and get inspired.',
  keywords: ['habitos community', 'habit tracker community', 'habit building community', 'productivity community'],
  openGraph: {
    title: 'Join the Habitos Community 🌟',
    description: 'Connect with 50,000+ habit builders. Share progress, get inspired, and build better habits together.',
    images: [{ url: '/og-community.png', width: 1200, height: 630, alt: 'Habitos Community' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Join the Habitos Community 🌟',
    description: 'Connect with 50,000+ habit builders!',
    images: ['/twitter-community.png'],
  },
}

const socialLinks = [
  { 
    icon: Twitter, 
    name: 'Twitter', 
    handle: '@dailyhabitos',
    href: 'https://twitter.com/dailyhabitos',
    description: 'Follow for tips, updates, and habit inspiration',
    color: 'bg-blue-500/10 text-blue-400 border-blue-500/20'
  },
  { 
    icon: Instagram, 
    name: 'Instagram', 
    handle: '@dailyhabitos',
    href: 'https://instagram.com/dailyhabitos',
    description: 'Daily motivation and habit tracking visuals',
    color: 'bg-pink-500/10 text-pink-400 border-pink-500/20'
  },
  { 
    icon: Github, 
    name: 'GitHub', 
    handle: 'dailyhabitos',
    href: 'https://github.com/dailyhabitos',
    description: 'Open source projects and contributions',
    color: 'bg-gray-500/10 text-gray-400 border-gray-500/20'
  },
  { 
    icon: Linkedin, 
    name: 'LinkedIn', 
    handle: 'Daily Habit OS',
    href: 'https://linkedin.com/company/dailyhabitos',
    description: 'Company updates and career opportunities',
    color: 'bg-blue-600/10 text-blue-500 border-blue-600/20'
  },
]

const communityHighlights = [
  { icon: Users, value: '10K+', label: 'Active Users' },
  { icon: Trophy, value: '500K+', label: 'Habits Completed' },
  { icon: Star, value: '50K+', label: 'Achievements Unlocked' },
  { icon: Heart, value: '1M+', label: 'Streaks Built' },
]

export default function CommunityPage() {
  return (
    <div className="min-h-screen py-16 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
            <Users className="h-4 w-4" />
            Community
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
            Join Our Community
          </h1>
          
          <p className="text-lg text-foreground-muted max-w-2xl mx-auto">
            Connect with thousands of habit builders. Share your journey, get inspired, 
            and grow together with people who are committed to self-improvement.
          </p>
        </div>

        {/* Community Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-16">
          {communityHighlights.map((stat, i) => (
            <div key={i} className="bg-card border border-border rounded-xl p-6 text-center">
              <stat.icon className="h-8 w-8 text-primary mx-auto mb-3" />
              <p className="text-3xl font-bold text-foreground mb-1">{stat.value}</p>
              <p className="text-sm text-foreground-muted">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Social Links */}
        <div className="mb-16">
          <h2 className="text-2xl font-bold text-foreground mb-8 text-center">Connect With Us</h2>
          
          <div className="grid md:grid-cols-2 gap-4">
            {socialLinks.map((social, i) => (
              <a
                key={i}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-4 p-6 bg-card border border-border rounded-xl hover:border-primary/50 transition-colors group"
              >
                <div className={`p-3 rounded-xl border ${social.color}`}>
                  <social.icon className="h-6 w-6" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-foreground">{social.name}</h3>
                    <ExternalLink className="h-4 w-4 text-foreground-muted opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <p className="text-sm text-primary mb-1">{social.handle}</p>
                  <p className="text-sm text-foreground-muted">{social.description}</p>
                </div>
              </a>
            ))}
          </div>
        </div>

        {/* Discussion Section */}
        <div className="mb-16">
          <div className="bg-gradient-to-r from-primary/10 via-purple-500/10 to-pink-500/10 border border-white/10 rounded-2xl p-8 md:p-12">
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="flex-1 text-center md:text-left">
                <MessageSquare className="h-12 w-12 text-primary mb-4 mx-auto md:mx-0" />
                <h2 className="text-2xl font-bold text-foreground mb-3">Share Your Progress</h2>
                <p className="text-foreground-muted mb-6">
                  Use the hashtag <span className="text-primary font-medium">#DailyHabitOS</span> on 
                  social media to share your habit journey. We love seeing your progress and 
                  regularly feature community members!
                </p>
                <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                  <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm">#DailyHabitOS</span>
                  <span className="px-3 py-1 bg-purple-500/10 text-purple-400 rounded-full text-sm">#HabitTracking</span>
                  <span className="px-3 py-1 bg-pink-500/10 text-pink-400 rounded-full text-sm">#BuildBetterHabits</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Feature Requests */}
        <div className="mb-16">
          <div className="bg-card border border-border rounded-2xl p-8 text-center">
            <Sparkles className="h-12 w-12 text-yellow-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-foreground mb-3">Shape the Future</h2>
            <p className="text-foreground-muted mb-6 max-w-xl mx-auto">
              Have ideas for new features? Vote on what we build next and submit your own suggestions 
              on our public roadmap.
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

        {/* Newsletter CTA */}
        <div className="text-center">
          <h2 className="text-2xl font-bold text-foreground mb-3">Stay in the Loop</h2>
          <p className="text-foreground-muted mb-6">
            Get weekly tips, feature updates, and community highlights delivered to your inbox.
          </p>
          <Link
            href="/#newsletter"
            className="inline-flex items-center gap-2 px-6 py-3 border border-border text-foreground font-medium rounded-xl hover:bg-surface transition-colors"
          >
            Subscribe to Newsletter
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  )
}
