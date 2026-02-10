import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Free Printable Habit Tracker Generator 2026 | Custom A4 Templates',
  description: 'Create and download free printable habit trackers. Customize monthly, weekly, yearly templates with graphs. No signup required. Perfect for bullet journals and offline tracking.',
  keywords: [
    'printable habit tracker',
    'free habit tracker template',
    'A4 habit tracker',
    'monthly habit tracker PDF',
    'bullet journal habit tracker',
    'offline habit tracker',
    'custom habit tracker generator',
    'habit tracker printable',
    'habit graph tracker',
    'progress tracker printable'
  ],
  openGraph: {
    title: 'Free Printable Habit Tracker Generator | Habitos',
    description: 'Create custom printable habit trackers with graphs. Download PDF or PNG. No signup required.',
    type: 'website',
    images: [{ url: '/og-printable-tracker.png', width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Free Printable Habit Tracker Generator',
    description: 'Create custom printable habit trackers with graphs. Download PDF or PNG.',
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
