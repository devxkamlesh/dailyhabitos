import Link from 'next/link'
import type { Metadata } from 'next'
import { 
  Briefcase, Heart, Zap, Users,
  Globe, Coffee, Laptop, Sparkles, CheckCircle, Bell
} from 'lucide-react'

export const metadata: Metadata = {
  title: 'Careers - Join the Habitos Team',
  description: 'Join the Habitos team and help millions build better habits. We offer remote work, flexible hours, and great benefits. Currently not hiring.',
  keywords: ['habitos careers', 'habit tracker jobs', 'remote jobs', 'startup jobs'],
  openGraph: {
    title: 'Careers at Habitos 💼',
    description: 'Help millions build better habits. Remote-first, flexible hours, great benefits.',
    images: [{ url: '/og-careers.png', width: 1200, height: 630, alt: 'Careers at Habitos' }],
  },
}

const benefits = [
  { icon: Globe, title: 'Remote First', description: 'Work from anywhere in the world' },
  { icon: Zap, title: 'Flexible Hours', description: 'We trust you to manage your time' },
  { icon: Heart, title: 'Health & Wellness', description: 'Comprehensive health coverage' },
  { icon: Laptop, title: 'Equipment Budget', description: 'Get the tools you need to succeed' },
  { icon: Coffee, title: 'Learning Budget', description: 'Grow your skills with courses & books' },
  { icon: Users, title: 'Team Retreats', description: 'Annual in-person gatherings' },
]

export default function CareersPage() {
  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative py-20 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
        <div className="absolute top-20 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
        
        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
            <Briefcase className="h-4 w-4" />
            Careers
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
            Build the Future of
            <span className="block bg-gradient-to-r from-primary via-purple-500 to-pink-500 bg-clip-text text-transparent">
              Personal Growth
            </span>
          </h1>
          
          <p className="text-lg text-foreground-muted max-w-2xl mx-auto mb-8">
            We&apos;re a small, passionate team on a mission to help millions of people build better habits. 
            While we&apos;re not actively hiring right now, we&apos;d love to hear from talented individuals.
          </p>
        </div>
      </section>

      {/* Not Hiring Banner */}
      <section className="py-8 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-6 text-center">
            <Bell className="h-8 w-8 text-amber-400 mx-auto mb-3" />
            <h2 className="text-xl font-semibold text-foreground mb-2">We&apos;re Not Hiring Right Now</h2>
            <p className="text-foreground-muted mb-4">
              We don&apos;t have any open positions at the moment, but we&apos;re always interested in connecting with talented people.
            </p>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500/20 text-amber-400 font-medium rounded-lg hover:bg-amber-500/30 transition-colors"
            >
              Get in Touch for Future Opportunities
            </Link>
          </div>
        </div>
      </section>

      {/* Why Join Us */}
      <section className="py-16 px-4 bg-surface/50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">Why You&apos;d Love Working Here</h2>
            <p className="text-foreground-muted">When we do hire, here&apos;s what we offer</p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {benefits.map((benefit, i) => (
              <div key={i} className="bg-card border border-border rounded-xl p-6">
                <benefit.icon className="h-8 w-8 text-primary mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">{benefit.title}</h3>
                <p className="text-sm text-foreground-muted">{benefit.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Culture */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-card border border-border rounded-2xl p-8 md:p-12">
            <div className="flex items-center gap-3 mb-6">
              <Sparkles className="h-8 w-8 text-yellow-400" />
              <h2 className="text-2xl font-bold text-foreground">Our Culture</h2>
            </div>
            <div className="space-y-4 text-foreground-muted">
              <p>
                We&apos;re building a company where talented people can do their best work. 
                That means creating an environment of trust, autonomy, and continuous learning.
              </p>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <CheckCircle className="h-5 w-5 text-green-400 mt-0.5 shrink-0" />
                  <span>We ship fast and iterate based on user feedback</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="h-5 w-5 text-green-400 mt-0.5 shrink-0" />
                  <span>We communicate openly and give direct feedback</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="h-5 w-5 text-green-400 mt-0.5 shrink-0" />
                  <span>We celebrate wins and learn from failures together</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="h-5 w-5 text-green-400 mt-0.5 shrink-0" />
                  <span>We practice what we preach — we all use Daily Habit OS</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Stay Connected */}
      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-gradient-to-r from-primary/10 via-purple-500/10 to-pink-500/10 border border-white/10 rounded-2xl p-8 md:p-12 text-center">
            <h2 className="text-2xl font-bold text-foreground mb-4">Stay Connected</h2>
            <p className="text-foreground-muted mb-6 max-w-xl mx-auto">
              Subscribe to our newsletter to be the first to know when we open new positions.
            </p>
            <Link
              href="/#newsletter"
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white font-medium rounded-xl hover:bg-primary-hover transition-colors"
            >
              Subscribe to Updates
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
