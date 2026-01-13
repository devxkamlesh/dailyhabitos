import Link from 'next/link'
import type { Metadata } from 'next'
import { 
  Download, Mail, ExternalLink, FileText, Image as ImageIcon,
  Quote, Calendar, ArrowRight, Newspaper, Award
} from 'lucide-react'

export const metadata: Metadata = {
  title: 'Press Kit & Media Resources - Habitos',
  description: 'Download Habitos press kit, brand assets, logos, and media resources. Get the latest news, press releases, and company information for journalists and media.',
  keywords: ['habitos press kit', 'habitos media', 'habitos news', 'habitos brand assets', 'habitos logo'],
  openGraph: {
    title: 'Press Kit & Media Resources | Habitos',
    description: 'Download brand assets, logos, and get the latest news about Habitos.',
    images: [{ url: '/og-press.png', width: 1200, height: 630, alt: 'Habitos Press Kit' }],
  },
  alternates: {
    canonical: 'https://dailyhabitos.online/press',
  },
}

const pressReleases = [
  {
    date: 'January 2, 2026',
    title: 'Habitos Launches Consistency Score™ - A New Way to Track Habits',
    description: 'Revolutionary habit tracking metric focuses on sustainable progress over perfect streaks.',
  },
  {
    date: 'January 1, 2026',
    title: 'Habitos Reaches 1,000 Active Users Milestone',
    description: 'The habit tracking app celebrates rapid growth in its first month of public launch.',
  },
  {
    date: 'December 15, 2025',
    title: 'Habitos Announces Public Beta Launch',
    description: 'After months of development, Habitos opens its doors to the public with a free forever plan.',
  },
]

const brandAssets = [
  { name: 'Logo (SVG)', description: 'Primary logo in vector format', icon: FileText },
  { name: 'Logo (PNG)', description: 'High-resolution PNG logos', icon: ImageIcon },
  { name: 'Brand Guidelines', description: 'Colors, typography, and usage rules', icon: FileText },
  { name: 'Screenshots', description: 'App screenshots for press use', icon: ImageIcon },
]

const companyFacts = [
  { label: 'Founded', value: '2024' },
  { label: 'Headquarters', value: 'San Francisco, CA' },
  { label: 'Active Users', value: '1,000+' },
  { label: 'Habits Tracked', value: '50,000+' },
  { label: 'App Rating', value: '4.9/5' },
  { label: 'Pricing', value: 'Free + Premium' },
]

const mediaQuotes = [
  {
    quote: "Habitos takes a refreshingly different approach to habit tracking by focusing on consistency over perfection.",
    source: "Product Hunt",
  },
  {
    quote: "Finally, a habit tracker that doesn't make you feel guilty for being human.",
    source: "Early User Review",
  },
]

export default function PressPage() {
  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative py-20 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
        
        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
            <Newspaper className="h-4 w-4" />
            Press & Media
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
            Press Kit & Media Resources
          </h1>
          
          <p className="text-lg text-foreground-muted max-w-2xl mx-auto mb-8">
            Everything journalists, bloggers, and media professionals need to cover Habitos. 
            Download brand assets, get company facts, and access our latest news.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              disabled
              className="group flex items-center gap-2 px-8 py-4 bg-primary/50 text-white font-semibold rounded-xl cursor-not-allowed relative"
            >
              <Download className="h-5 w-5" />
              Download Press Kit
              <span className="absolute -top-2 -right-2 px-2 py-0.5 bg-amber-500 text-white text-xs font-medium rounded-full">
                Coming Soon
              </span>
            </button>
            <a
              href="mailto:press@dailyhabitos.online"
              className="flex items-center gap-2 px-8 py-4 text-foreground font-medium border border-border rounded-xl hover:bg-surface transition-colors"
            >
              <Mail className="h-5 w-5" />
              Contact Press Team
            </a>
          </div>
        </div>
      </section>

      {/* Company Facts */}
      <section className="py-16 px-4 bg-surface/50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold text-foreground mb-8 text-center">Company Facts</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {companyFacts.map((fact, i) => (
              <div key={i} className="bg-card border border-border rounded-xl p-4 text-center">
                <p className="text-2xl font-bold text-primary mb-1">{fact.value}</p>
                <p className="text-sm text-foreground-muted">{fact.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-foreground mb-6">About Habitos</h2>
          <div className="bg-card border border-border rounded-xl p-8">
            <p className="text-foreground-muted leading-relaxed mb-4">
              <strong className="text-foreground">Habitos</strong> is a modern habit tracking application designed to help 
              people build sustainable habits without the anxiety of traditional streak-based systems. Founded in 2024, 
              Habitos introduces the revolutionary <strong className="text-foreground">Consistency Score™</strong> metric 
              that measures overall habit consistency rather than punishing users for missing a single day.
            </p>
            <p className="text-foreground-muted leading-relaxed mb-4">
              The app combines habit tracking with goal setting, daily journaling, and a Pomodoro-style focus timer—all 
              in one integrated platform. With gamification elements like XP, levels, and achievements, Habitos makes 
              building better habits engaging and rewarding.
            </p>
            <p className="text-foreground-muted leading-relaxed">
              Habitos offers a generous free plan with unlimited habits, goals, and journal entries, making personal 
              development accessible to everyone. Premium plans add advanced analytics, custom icons, and priority support.
            </p>
          </div>
        </div>
      </section>

      {/* Press Releases */}
      <section className="py-16 px-4 bg-surface/50">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-foreground mb-8">Press Releases</h2>
          <div className="space-y-4">
            {pressReleases.map((release, i) => (
              <div key={i} className="bg-card border border-border rounded-xl p-6 hover:border-primary/50 transition-colors">
                <div className="flex items-center gap-2 text-sm text-foreground-muted mb-2">
                  <Calendar className="h-4 w-4" />
                  {release.date}
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">{release.title}</h3>
                <p className="text-foreground-muted text-sm">{release.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Brand Assets */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-foreground mb-8">Brand Assets</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {brandAssets.map((asset, i) => (
              <div key={i} className="bg-card border border-border rounded-xl p-6 flex items-center gap-4">
                <div className="p-3 bg-primary/10 rounded-xl">
                  <asset.icon className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground">{asset.name}</h3>
                  <p className="text-sm text-foreground-muted">{asset.description}</p>
                </div>
                <Download className="h-5 w-5 text-foreground-muted" />
              </div>
            ))}
          </div>
          <p className="text-sm text-foreground-muted mt-4 text-center">
            All assets included in the press kit download above.
          </p>
        </div>
      </section>

      {/* Media Quotes */}
      <section className="py-16 px-4 bg-surface/50">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-foreground mb-8 text-center">What People Are Saying</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {mediaQuotes.map((item, i) => (
              <div key={i} className="bg-card border border-border rounded-xl p-6">
                <Quote className="h-8 w-8 text-primary/30 mb-4" />
                <p className="text-foreground italic mb-4">"{item.quote}"</p>
                <p className="text-sm text-foreground-muted">— {item.source}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-gradient-to-r from-primary/10 via-purple-500/10 to-pink-500/10 border border-white/10 rounded-2xl p-8 md:p-12 text-center">
            <Mail className="h-12 w-12 text-primary mx-auto mb-6" />
            <h2 className="text-2xl font-bold text-foreground mb-4">Media Inquiries</h2>
            <p className="text-foreground-muted mb-6 max-w-xl mx-auto">
              For press inquiries, interview requests, or additional information, please contact our press team.
            </p>
            <a
              href="mailto:press@dailyhabitos.online"
              className="inline-flex items-center gap-2 px-8 py-4 bg-primary text-white font-semibold rounded-xl hover:bg-primary/90 transition-colors"
            >
              press@dailyhabitos.online
              <ExternalLink className="h-4 w-4" />
            </a>
            <p className="text-sm text-foreground-muted mt-4">
              We typically respond within 24-48 hours.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
