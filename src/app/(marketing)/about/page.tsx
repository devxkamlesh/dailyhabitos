import Link from 'next/link'
import type { Metadata } from 'next'
import { 
  Target, Heart, Zap, Users, Globe, Sparkles, ArrowRight,
  CheckCircle, Star, Rocket, Calendar
} from 'lucide-react'

export const metadata: Metadata = {
  title: 'About Habitos - Our Mission to Help You Build Better Habits',
  description: 'Learn about Habitos, the best habit tracker app of 2026. Our mission is to help millions build lasting habits through simple, intuitive tracking with no streak anxiety.',
  keywords: ['about habitos', 'habit tracker company', 'habit building mission', 'productivity app team'],
  openGraph: {
    title: 'About Habitos - Building Better Habits Together',
    description: 'Our mission is to help millions build lasting habits. Learn about our story, values, and vision for 2026.',
    images: [{ url: '/og-about.png', width: 1200, height: 630, alt: 'About Habitos' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About Habitos - Our Story',
    description: 'Helping millions build better habits, one day at a time.',
    images: ['/twitter-about.png'],
  },
}

const values = [
  {
    icon: Heart,
    title: 'User First',
    description: 'Every feature we build starts with understanding what our users truly need.'
  },
  {
    icon: Zap,
    title: 'Simplicity',
    description: 'We believe the best tools are the ones that get out of your way.'
  },
  {
    icon: Users,
    title: 'Community',
    description: 'Building habits is easier together. We foster connection and support.'
  },
  {
    icon: Globe,
    title: 'Accessibility',
    description: 'Great habits should be available to everyone, everywhere.'
  },
]

const milestones = [
  { year: 'Jan 2026', title: 'Founded', description: 'Daily Habitos was founded on January 8, 2026 with a single goal: make habit building feel effortless.' },
  { year: '2026', title: 'Public Launch', description: 'Launched with habit tracking, goals, journaling, focus timer, and the Consistency Score™.' },
  { year: '2026', title: 'Growing Fast', description: 'Welcomed thousands of habit builders and shipped gamification, analytics, and reports.' },
  { year: 'Soon', title: 'The Future', description: 'Native mobile apps and AI-powered insights are on the way.' },
]

export default function AboutPage() {
  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative py-20 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        
        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
            <Sparkles className="h-4 w-4" />
            Our Story
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
            Building Better Habits,
            <span className="block bg-gradient-to-r from-primary via-purple-500 to-pink-500 bg-clip-text text-transparent">
              One Day at a Time
            </span>
          </h1>
          
          <p className="text-lg text-foreground-muted max-w-2xl mx-auto">
            Daily Habitos was born from a simple belief: small, consistent actions lead to 
            extraordinary results. We&apos;re on a mission to help millions build the habits 
            that transform their lives.
          </p>

          <div className="mt-8 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-card border border-border text-sm text-foreground-muted">
            <Calendar className="h-4 w-4 text-primary" />
            Founded <span className="font-semibold text-foreground">January 8, 2026</span>
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-card border border-border rounded-2xl p-8 md:p-12">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-primary/10 rounded-xl">
                <Target className="h-6 w-6 text-primary" />
              </div>
              <h2 className="text-2xl font-bold text-foreground">Our Mission</h2>
            </div>
            <p className="text-lg text-foreground-muted leading-relaxed">
              We&apos;re building the most intuitive and motivating habit tracking platform in the world. 
              Our goal is to make personal growth accessible, enjoyable, and sustainable for everyone. 
              Whether you&apos;re trying to exercise more, read daily, or build any positive routine, 
              we&apos;re here to support your journey every step of the way.
            </p>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-16 px-4 bg-surface/50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">Our Values</h2>
            <p className="text-foreground-muted">The principles that guide everything we do</p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map((value, i) => (
              <div key={i} className="bg-card border border-border rounded-xl p-6 text-center">
                <div className="inline-flex p-3 bg-primary/10 rounded-xl mb-4">
                  <value.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">{value.title}</h3>
                <p className="text-sm text-foreground-muted">{value.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">Our Journey</h2>
            <p className="text-foreground-muted">From idea to impact</p>
          </div>
          
          <div className="space-y-8">
            {milestones.map((milestone, i) => (
              <div key={i} className="flex gap-6">
                <div className="flex flex-col items-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 border-2 border-primary flex items-center justify-center">
                    <span className="text-sm font-bold text-primary">{milestone.year}</span>
                  </div>
                  {i < milestones.length - 1 && <div className="w-0.5 h-full bg-border mt-2" />}
                </div>
                <div className="pb-8">
                  <h3 className="text-lg font-semibold text-foreground mb-1">{milestone.title}</h3>
                  <p className="text-foreground-muted">{milestone.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-gradient-to-r from-primary/10 via-purple-500/10 to-pink-500/10 border border-white/10 rounded-2xl p-8 md:p-12 text-center">
            <Rocket className="h-12 w-12 text-primary mx-auto mb-6" />
            <h2 className="text-3xl font-bold text-foreground mb-4">Join Us on This Journey</h2>
            <p className="text-foreground-muted mb-8 max-w-xl mx-auto">
              Start building better habits today. It&apos;s free to get started.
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
                href="/careers"
                className="px-8 py-4 text-foreground font-medium border border-border rounded-xl hover:bg-surface transition-colors"
              >
                Join Our Team
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
