import type { Metadata } from 'next'
import Link from 'next/link'
import { DayStory } from '@/components/home/DayStory'
import { Planner } from '@/components/home/Planner'
import { YearChart } from '@/components/home/YearChart'
import { YearProvider } from '@/components/home/YearContext'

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
    <main id="main">
      <YearProvider>
        <section className="hm-hero hm-wrap">
          <div className="hm-hero-top">
            <h1>
              <span className="hm-title-day">
                <span>Miss</span> <span>a day.</span>
              </span>{' '}
              <span className="hm-title-year">
                <span>Keep</span> <span>the year.</span>
              </span>
            </h1>
            <div className="hm-hero-copy">
              <p>
                Habitos is a free habit tracker that counts every day you show up. One bad Tuesday stays one bad
                Tuesday.
              </p>
              <Link href="/signup" className="hm-btn">
                Start free
              </Link>
              <small>No card needed</small>
            </div>
          </div>
          <Planner />
        </section>

        <section className="hm-two hm-wrap" aria-labelledby="two-title">
          <div className="hm-two-copy">
            <h2 id="two-title">Same year, counted two ways</h2>
            <p>
              A streak only knows what happened since your last miss. It cannot tell a person who tried for a day from
              one who showed up 341 times.
            </p>
            <p>
              So Habitos shows your streak, and shows what you have completed right beside it. Change the planner above
              and both lines redraw.
            </p>
          </div>
          <YearChart />
        </section>
      </YearProvider>

      <DayStory />

      <section className="hm-faq hm-wrap" id="faq" aria-labelledby="faq-title">
        <h2 id="faq-title">Before you sign up</h2>
        <div>
          {FAQS.map((f) => (
            <details key={f.q} name="hm-faq">
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
          <p className="hm-faq-more">
            Something else? <Link href="/help">Read the help pages</Link> or <Link href="/contact">write to us</Link>.
          </p>
        </div>
      </section>

      <section className="hm-close" aria-labelledby="close-title">
        <div className="hm-wrap hm-close-inner">
          <div>
            <h2 id="close-title">A year starts with one square</h2>
            <p>
              Prefer paper? <Link href="/tools/habit-tracker-printable">Print a tracker</Link> and stick it on the
              fridge.
            </p>
          </div>
          <Link href="/signup" className="hm-square">
            <span>Fill in day one</span>
          </Link>
        </div>
      </section>
    </main>
  )
}
