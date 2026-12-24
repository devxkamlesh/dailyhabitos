import type { Metadata } from 'next'
import Link from 'next/link'
import { ChevronDown } from 'lucide-react'
import { DemoProvider } from '@/components/home/DemoContext'
import { HomeHero, TodayDemo } from '@/components/home/TodayDemo'
import { BadgesDemo, FocusDemo, JournalDemo } from '@/components/home/ToolDemos'
import { YearDemo } from '@/components/home/YearDemo'

export const metadata: Metadata = {
  title: 'Habitos - Best Free Habit Tracker App 2026 | Daily Habits, Focus & Journal',
  description: 'Habitos is a free habit tracker that counts every day you show up, so one missed day does not erase your progress. Daily habits, focus timer and journal in one place.',
  keywords: [
    'habit tracker', 'habit tracker app', 'best habit tracker app 2026', 'free habit tracker app',
    'daily habit tracker', 'habit tracker template', 'monthly habit tracker',
    'journal app', 'daily journal app', 'gratitude journal', 'journaling app',
    'focus timer', 'pomodoro timer', 'pomodoro app', 'focus app',
    'productivity app 2026', 'self improvement app', 'habit building app',
    'consistency score', 'streak tracker', 'routine tracker',
    'new year resolution tracker', 'habit tracker online free',
    'best habit tracker', 'habit tracker with reminders',
  ],
  openGraph: {
    title: 'Habitos - Best Free Habit Tracker App 2026 🚀',
    description: 'Miss a day. Keep the year. A free habit tracker with a focus timer and a journal.',
    type: 'website',
    url: 'https://dailyhabitos.online',
    siteName: 'Habitos',
    locale: 'en_US',
    images: [{ url: '/og-home.png', width: 1200, height: 630, alt: 'Habitos - Best Habit Tracker App 2026' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Habitos - Best Free Habit Tracker App 2026 🎯',
    description: 'Miss a day. Keep the year. A free habit tracker with a focus timer and a journal.',
    images: ['/twitter-home.png'],
  },
  alternates: { 
    canonical: 'https://dailyhabitos.online',
    types: {
      'application/rss+xml': 'https://dailyhabitos.online/feed.xml',
    },
  },
}

const FAQS = [
  {
    q: 'Is it really free?',
    a: 'Yes. Habits, focus sessions, journal entries and analytics are all free, with no adverts, and you do not need a card to sign up.',
  },
  {
    q: 'Does Habitos still count streaks?',
    a: 'It does. You can see your current and longest streak, next to how much you have completed overall. A streak is fun to have, but it is not the only number that counts.',
  },
  {
    q: 'What about habits I do not do every day?',
    a: 'Set a habit for every day, weekdays, weekends, or the exact days you choose.',
  },
  {
    q: 'Is there a phone app?',
    a: 'Habitos runs in your browser, and you can add it to your home screen so it opens like an app. Sign in on any device and your habits are there.',
  },
  {
    q: 'Can I take my data with me?',
    a: 'Yes. You can download it from your settings at any time.',
  },
]

export default function HomePage() {
  return (
    <main id="main" className="mx-auto w-full max-w-6xl space-y-10 px-4 py-6 md:space-y-14 md:px-6">
      <DemoProvider>
        <HomeHero />
        <TodayDemo />
        <YearDemo />
        <div className="grid gap-6 xl:grid-cols-2">
          <FocusDemo />
          <JournalDemo />
        </div>
        <BadgesDemo />
      </DemoProvider>

      <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20">
        <h2 id="faq-title" className="text-2xl font-bold">Before you sign up</h2>
        <div className="mt-5 divide-y divide-border rounded-2xl border border-border bg-card">
          {FAQS.map((f) => (
            <details key={f.q} name="home-faq" className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown className="h-4 w-4 shrink-0 text-foreground-muted transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <p className="max-w-2xl px-5 pb-5 leading-relaxed text-foreground/70">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-4 text-sm text-foreground/70">
          Something else? <Link href="/help" className="text-foreground underline underline-offset-4 hover:text-primary">Read the help pages</Link> or{' '}
          <Link href="/contact" className="text-foreground underline underline-offset-4 hover:text-primary">write to us</Link>.
        </p>
      </section>

      <section aria-labelledby="start-title" className="rounded-2xl border border-border bg-gradient-to-r from-purple-500/20 via-pink-500/10 to-orange-500/5 px-5 py-10 sm:px-8 md:flex md:items-center md:justify-between md:gap-8">
        <div>
          <h2 id="start-title" className="text-3xl font-bold tracking-tight">Your own year starts with one tick</h2>
          <p className="mt-2 text-foreground/75">
            Prefer paper?{' '}
            <Link href="/tools/habit-tracker-printable" className="text-foreground underline underline-offset-4 hover:text-primary">Print a tracker</Link>{' '}
            and stick it on the fridge.
          </p>
        </div>
        <Link
          href="/signup"
          className="mt-6 inline-block shrink-0 rounded-xl bg-primary px-6 py-3 font-medium text-white shadow-lg shadow-primary/20 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 md:mt-0"
        >
          Create your account
        </Link>
      </section>
    </main>
  )
}
