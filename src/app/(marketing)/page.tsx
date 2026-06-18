import type { Metadata } from 'next'
import { HeroSection } from '@/components/marketing/landing/HeroSection'
import { SocialProofSection } from '@/components/marketing/landing/SocialProofSection'
import { FeaturesSection } from '@/components/marketing/landing/FeaturesSection'
import { ProductShowcase } from '@/components/marketing/landing/ProductShowcase'
import { BenefitsSection } from '@/components/marketing/landing/BenefitsSection'
import { ComparisonSection } from '@/components/marketing/landing/ComparisonSection'
import { TestimonialsSection } from '@/components/marketing/landing/TestimonialsSection'
import { PricingSection } from '@/components/marketing/landing/PricingSection'
import { FaqSection } from '@/components/marketing/landing/FaqSection'
import { FinalCtaSection } from '@/components/marketing/landing/FinalCtaSection'

export const metadata: Metadata = {
  title: 'Habitos - Best Free Habit Tracker App 2026 | Daily Habits, Goals & Focus',
  description: 'Habitos is the #1 free habit tracker app for 2026. Build daily habits, track goals, write journals, and stay focused with our pomodoro timer. No streak anxiety - just sustainable habit building. Start free today!',
  keywords: [
    'habit tracker', 'habit tracker app', 'best habit tracker app 2026', 'free habit tracker app',
    'daily habit tracker', 'habit tracker template', 'monthly habit tracker',
    'goal tracker', 'goal setting app', 'goal tracker app 2026',
    'journal app', 'daily journal app', 'gratitude journal', 'journaling app',
    'focus timer', 'pomodoro timer', 'pomodoro app', 'focus app',
    'productivity app 2026', 'self improvement app', 'habit building app',
    'consistency score', 'streak tracker', 'routine tracker',
    'new year resolution tracker', 'habit tracker online free',
    'best habit tracker', 'habit tracker with reminders',
  ],
  openGraph: {
    title: 'Habitos - Best Free Habit Tracker App 2026 🚀',
    description: 'Build habits that stick! Track daily habits, set goals, journal your thoughts & stay focused. No streak anxiety.',
    type: 'website',
    url: 'https://dailyhabitos.online',
    siteName: 'Habitos',
    locale: 'en_US',
    images: [{ url: '/og-home.png', width: 1200, height: 630, alt: 'Habitos - Best Habit Tracker App 2026' }],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@habitosapp',
    creator: '@habitosapp',
    title: 'Habitos - Best Free Habit Tracker App 2026 🎯',
    description: 'Build habits that stick! Daily habits + Goals + Journal + Focus Timer. No streak anxiety. Free forever.',
    images: ['/twitter-home.png'],
  },
  alternates: { 
    canonical: 'https://dailyhabitos.online',
    types: {
      'application/rss+xml': 'https://dailyhabitos.online/feed.xml',
    },
  },
}

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background">
      {/* Hero with dashboard mockup + background effects */}
      <HeroSection />

      {/* Social proof: stats, trusted-by marquee, achievement badges */}
      <SocialProofSection />

      {/* Core features (bento grid) */}
      <FeaturesSection />

      {/* Interactive product showcase: dashboard / analytics / reports */}
      <ProductShowcase />

      {/* Benefits / outcomes */}
      <BenefitsSection />

      {/* Comparison vs traditional trackers */}
      <ComparisonSection />

      {/* Testimonials / success stories */}
      <TestimonialsSection />

      {/* Pricing */}
      <PricingSection />

      {/* FAQ */}
      <FaqSection />

      {/* Final conversion CTA */}
      <FinalCtaSection />
    </main>
  )
}
