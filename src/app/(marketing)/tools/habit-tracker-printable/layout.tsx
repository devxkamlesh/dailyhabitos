import { pageMeta } from '@/lib/site'

export const metadata = pageMeta({
  title: 'Free Printable Habit Tracker: Monthly and 365-Day PDF',
  description: 'Make a printable habit tracker with your own habits, icons and colours. Monthly or whole year, box, circle or dot style. Free A4 PDF, no account needed.',
  path: '/tools/habit-tracker-printable',
  shareTitle: 'Print a tracker with your own habits on it',
  keywords: [
    'habit tracker printable', 'printable habit tracker', 'daily habit tracker printable', '30 day habit tracker printable',
    '365 day habit tracker printable', 'free pdf habit tracker', 'bullet journal habit tracker template free',
  ],
})

export default function PrintableTrackerLayout({ children }: { children: React.ReactNode }) {
  return children
}
