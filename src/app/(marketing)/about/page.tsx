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
  { year: 'Jan 2026', title: 'Founded', description: 'Habitos was founded on January 8, 2026 with a single goal: make habit building feel effortless.' },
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
            Habitos was born from a simple belief: small, consistent actions lead to 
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

      {/* Founder */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-foreground mb-4">Meet the Founder</h2>
            <p className="text-foreground-muted">The person behind Habitos</p>
          </div>

          <div className="bg-card border border-border rounded-2xl p-8 md:p-10">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
              <div className="shrink-0 w-24 h-24 rounded-2xl bg-gradient-to-br from-primary via-purple-500 to-pink-500 flex items-center justify-center text-white text-3xl font-bold shadow-lg shadow-primary/20">
                KC
              </div>
              <div className="text-center sm:text-left flex-1">
                <h3 className="text-xl font-bold text-foreground">Kamlesh Choudhary</h3>
                <p className="text-sm text-primary font-medium mt-1">Founder &amp; Developer</p>
                <p className="text-foreground-muted mt-3 leading-relaxed">
                  Full-stack developer and AI enthusiast building scalable web applications.
                  Founded Habitos in January 2026 to make habit building feel effortless —
                  no streak anxiety, just sustainable progress.
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-3">
                  <a
                    href="https://linkedin.com/in/devxkamlesh"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl border border-border text-foreground-muted hover:text-foreground hover:border-border-hover transition-colors"
                  >
                    <svg className="size-4" fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
                    LinkedIn
                  </a>
                  <a
                    href="https://github.com/devxkamlesh"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl border border-border text-foreground-muted hover:text-foreground hover:border-border-hover transition-colors"
                  >
                    <svg className="size-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/></svg>
                    GitHub
                  </a>
                </div>
              </div>
            </div>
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
