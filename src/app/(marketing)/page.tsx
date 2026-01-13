import type { Metadata } from 'next'
import { HeroSectionV2 } from '@/components/marketing/HeroSectionV2'
import { TestimonialSection } from '@/components/marketing/TestimonialSection'
import { SystemFlowSection } from '@/components/marketing/SystemFlowSection'
import { FeaturesSection } from '@/components/marketing/FeaturesSection'
import { PricingSection } from '@/components/marketing/PricingSection'
import { FAQSection } from '@/components/marketing/FAQSection'
import { CTASection } from '@/components/marketing/CTASection'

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
      {/* Hero Section with Consistency Score™ branding */}
      <HeroSectionV2 />

      {/* How It Works - System Flow */}
      <SystemFlowSection />

      {/* Features with Hover Effects */}
      <FeaturesSection />

      {/* Pricing */}
      <PricingSection />

      {/* Testimonials */}
      <TestimonialSection />

      {/* FAQ */}
      <FAQSection />

      {/* CTA with Animated Background Paths */}
      <CTASection />
    </main>
  )
}
