import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Free Printable Habit Tracker 2026 | Daily, Monthly & 365 Day PDF Templates',
  description: 'Download free printable habit tracker templates - daily habit tracker, 30 day habit tracker, monthly planner & 365 day tracker. Editable PDF, bullet journal templates. No signup required.',
  keywords: [
    'daily habit tracker printable',
    'habit tracker printable',
    'printable habit tracker',
    '30 day goal tracker printable',
    '30 day habit tracker free printable',
    '30 day habit tracker pdf',
    '30 day habit tracker printable',
    '365 day habit tracker printable',
    'blank habit tracker printable',
    'bullet journal habit tracker template free',
    'circular habit tracker printable',
    'cute habit tracker printable',
    'free pdf habit tracker',
    'habit tracker paper',
    'habit tracker pdf editable',
    'habit tracker template printable',
    'printable daily planner',
    'monthly planner template',
    'printable monthly planner',
    'monthly calendar template',
    'free daily planner',
    'daily planner pdf',
    '7 day weekly planner printable pdf',
    'daily planner pdf free download',
    'day planner sheets',
    '7 day weekly planner template',
    'monthly plan template',
    'monthly planner page',
    'monthly planner sheet',
    'daily task planner template',
    'daily calendar printable'
  ],
  openGraph: {
    title: 'Free Printable Habit Tracker Generator | Daily, Monthly & Yearly Templates',
    description: 'Create custom printable habit trackers - 30 day, monthly & 365 day templates. Download free PDF. Perfect for bullet journals.',
    type: 'website',
    images: [{ url: '/og-printable-tracker.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free Printable Habit Tracker - Daily, Monthly & 365 Day PDF',
    description: 'Download free printable habit tracker templates. Customizable PDF for bullet journals.',
  },
  alternates: {
    canonical: 'https://dailyhabitos.online/tools/habit-tracker-printable',
  },
}

export default function PrintableTrackerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
