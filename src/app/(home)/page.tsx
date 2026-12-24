import type { Metadata } from 'next'
import Link from 'next/link'
import {
  Award, BookOpen, CalendarDays, CheckSquare, Download, FileText, HelpCircle, KeyRound, LayoutGrid, Lock, MonitorSmartphone, Printer,
  ShieldCheck, Timer, TrendingUp, User,
} from 'lucide-react'
import { DemoProvider } from '@/components/home/DemoContext'
import { HomeHero } from '@/components/home/HomeHero'
import { InsightsDemo } from '@/components/home/InsightsDemo'
import { MonthDemo } from '@/components/home/MonthDemo'
import { TodayDemo } from '@/components/home/TodayDemo'
import { BadgesDemo, FocusDemo, JournalDemo } from '@/components/home/ToolDemos'
import { YearDemo } from '@/components/home/YearDemo'
import { Faq, type Question } from '@/components/site/Faq'
import { GuideCard } from '@/components/site/GuideCard'
import { GUIDES } from '@/components/site/guides'
import { PageShell, type ShellSection } from '@/components/site/PageShell'
import { CARD, CtaBand, IconTile, SECONDARY, SectionHead, TEXT_LINK } from '@/components/site/ui'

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
    'best habit tracker',
  ],
  openGraph: {
    title: 'Habitos - Best Free Habit Tracker App 2026',
    description: 'Miss a day. Keep the year. A free habit tracker with a focus timer and a journal.',
    type: 'website',
    url: 'https://dailyhabitos.online',
    siteName: 'Habitos',
    locale: 'en_US',
    images: [{ url: '/og', width: 1200, height: 630, alt: 'Miss a day. Keep the year.' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Habitos - Best Free Habit Tracker App 2026',
    description: 'Miss a day. Keep the year. A free habit tracker with a focus timer and a journal.',
    images: ['/og'],
  },
  alternates: { 
    canonical: 'https://dailyhabitos.online',
    types: {
      'application/rss+xml': 'https://dailyhabitos.online/feed.xml',
    },
  },
}

const SECTIONS: ShellSection[] = [
  {
    title: 'Overview',
    items: [
      { id: 'today', label: 'Today', icon: <CheckSquare aria-hidden />, bar: true },
      { id: 'month', label: 'Month', icon: <LayoutGrid aria-hidden />, bar: true },
      { id: 'year', label: 'Year', icon: <CalendarDays aria-hidden />, bar: true },
      { id: 'insights', label: 'Insights', icon: <TrendingUp aria-hidden /> },
    ],
  },
  {
    title: 'Tools',
    items: [
      { id: 'focus', label: 'Focus timer', icon: <Timer aria-hidden />, bar: true },
      { id: 'journal', label: 'Journal', icon: <BookOpen aria-hidden />, bar: true },
      { id: 'badges', label: 'Badges', icon: <Award aria-hidden /> },
    ],
  },
  {
    title: 'Before you start',
    items: [
      { id: 'included', label: 'What you get', icon: <FileText aria-hidden /> },
      { id: 'data', label: 'Your data', icon: <ShieldCheck aria-hidden /> },
      { id: 'learn', label: 'Guides and paper', icon: <Printer aria-hidden /> },
      { id: 'faq', label: 'Questions', icon: <HelpCircle aria-hidden /> },
    ],
  },
]

const INCLUDED = [
  'Yes-or-no habits and habits with a number',
  'Every day, weekdays, weekends, or days you choose',
  'Month view, history and insights',
  'Focus timer, on its own or tied to a habit',
  'Journal with moods',
  'Six streak badges',
  'Light and dark',
  'Your data as a file, whenever you want it',
]

const LEFT_OUT = [
  ['Adverts', 'Nobody pays to interrupt you.'],
  ['Coins and a shop', 'The tick is the reward.'],
  ['Public leaderboards', 'Your habits are not a contest.'],
]

const DATA = [
  { icon: Lock, tone: 'blue', title: 'Your journal is private', text: 'Habits and entries belong to your account. There is no public feed for them to end up in.' },
  { icon: Download, tone: 'green', title: 'Take it with you', text: 'Download everything as a spreadsheet file (CSV) or as JSON, from your settings.' },
  { icon: KeyRound, tone: 'purple', title: 'Two-step login', text: 'Add a code from your phone on top of your password. Or sign in with Google and skip the password.' },
  { icon: MonitorSmartphone, tone: 'orange', title: 'Nothing to install', text: 'It runs in the browser on your phone, tablet and computer. Sign in and your habits are there.' },
] as const

const FAQS: Question[] = [
  {
    q: 'Is it really free?',
    a: 'Yes. Habits, focus sessions, journal entries and insights are all free, with no adverts, and you do not need a card to sign up.',
  },
  {
    q: 'Does Habitos still count streaks?',
    a: 'It does. You can see your current and longest streak, next to how much you have completed overall. A streak is fun to have, but it is not the only number that counts.',
  },
  {
    q: 'What about habits I do not do every day?',
    a: 'Set a habit for every day, weekdays, weekends, or the exact days you choose. On the other days it is not due.',
  },
  {
    q: 'How many habits should I start with?',
    a: <>Two or three. It is easier to add one later than to drop five at once. <Link href="/blog/daily-habit-tracker-guide" className={TEXT_LINK}>The daily guide</Link> explains how to choose them.</>,
  },
  {
    q: 'Can I track things like water or pages?',
    a: 'Yes. Give the habit a number and a unit, such as 8 glasses, 10 pages or 30 minutes, and count up to it during the day.',
  },
  {
    q: 'Is there a phone app?',
    a: 'Habitos runs in your browser, so there is nothing to download from an app store. Sign in on any device and your habits are there.',
  },
  {
    q: 'Who makes it?',
    a: <>Kamlesh Choudhary, an independent developer in India. <Link href="/about" className={TEXT_LINK}>Read why Habitos exists</Link>.</>,
  },
]

export default function HomePage() {
  return (
    <PageShell
      sections={SECTIONS}
      sidebarFoot={
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <User className="h-[18px] w-[18px]" aria-hidden />
          </span>
          <p className="text-sm font-medium leading-tight">
            Sample account
            <span className="block text-xs font-normal text-foreground/65">Try anything. Nothing is saved.</span>
          </p>
        </div>
      }
    >
      <DemoProvider>
        <HomeHero />
        <TodayDemo />
        <MonthDemo />
        <YearDemo />
        <InsightsDemo />
        <div className="grid gap-6 xl:grid-cols-2">
          <FocusDemo />
          <JournalDemo />
        </div>
        <BadgesDemo />
      </DemoProvider>

      <section id="included" aria-labelledby="included-title" className="scroll-mt-20">
        <SectionHead id="included-title" title="What you get, and what we left out" />
        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className={`${CARD} p-5 md:p-6`}>
            <h3 className="font-semibold">In every account</h3>
            <ul className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {INCLUDED.map((text) => (
                <li key={text} className="flex gap-3 text-[15px] leading-snug">
                  <i className="mt-0.5 h-4 w-4 shrink-0 rounded-[4px] bg-accent-success" aria-hidden />
                  {text}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-dashed border-foreground/20 p-5 md:p-6">
            <h3 className="font-semibold">Left out on purpose</h3>
            <dl className="mt-4 space-y-3 text-[15px] leading-snug">
              {LEFT_OUT.map(([name, why]) => (
                <div key={name} className="flex gap-3">
                  <i className="mt-0.5 h-4 w-4 shrink-0 rounded-[4px] border border-foreground/30" aria-hidden />
                  <div>
                    <dt className="font-medium">{name}</dt>
                    <dd className="text-foreground/70">{why}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section id="data" aria-labelledby="data-title" className="scroll-mt-20">
        <SectionHead id="data-title" title="It is your diary. We treat it like one.">
          A habit tracker learns a lot about you. The <Link href="/privacy" className={TEXT_LINK}>privacy page</Link> lists what is stored and why.
        </SectionHead>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {DATA.map((d) => (
            <li key={d.title} className={`${CARD} flex gap-4 p-5`}>
              <IconTile icon={d.icon} tone={d.tone} />
              <div>
                <h3 className="font-semibold">{d.title}</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-foreground/70">{d.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section id="learn" aria-labelledby="learn-title" className="scroll-mt-20">
        <SectionHead id="learn-title" title="Not ready for an app? Start on paper.">
          Two short guides, and a tracker to print. None of them need an account.
        </SectionHead>
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {GUIDES.map((g) => <GuideCard key={g.slug} {...g} />)}
          <div className="flex flex-col rounded-2xl border border-border bg-gradient-to-br from-amber-500/20 via-orange-500/10 to-yellow-500/5 p-5 md:col-span-2 xl:col-span-1">
            <IconTile icon={Printer} tone="orange" />
            <h3 className="mt-4 text-lg font-semibold">Printable tracker</h3>
            <p className="mt-2 text-sm leading-relaxed text-foreground/75">
              Type in your habits, pick a month or a whole year, choose a colour, and save an A4 PDF for the fridge door.
            </p>
            <Link href="/tools/habit-tracker-printable" className={`${SECONDARY} mt-6 self-start px-4 py-2.5 text-sm xl:mt-auto`}>
              Make a printable
            </Link>
          </div>
        </div>
      </section>

      <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20">
        <SectionHead id="faq-title" title="Before you sign up" />
        <div className="mt-6"><Faq items={FAQS} name="home-faq" /></div>
        <p className="mt-4 text-sm text-foreground/70">
          Something else? <Link href="/help" className={TEXT_LINK}>Read the help pages</Link> or{' '}
          <Link href="/contact" className={TEXT_LINK}>write to us</Link>.
        </p>
      </section>

      <CtaBand title="Your own year starts with one tick">
        Pick one small thing you can do today. Add it, tick it, and come back tomorrow.
      </CtaBand>
    </PageShell>
  )
}
