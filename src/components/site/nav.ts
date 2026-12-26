import {
  Award, BookOpen, CalendarDays, CheckSquare, HelpCircle, Newspaper, Printer, Timer, TrendingUp,
  type LucideIcon,
} from 'lucide-react'
import type { Tone } from './ui'

export interface NavLink {
  label: string
  href: string
  note?: string
  icon?: LucideIcon
  tone?: Tone
}

export const FEATURE_LINKS: NavLink[] = [
  { label: 'Habits', href: '/features/habits', note: 'Tick it, or count up to a number', icon: CheckSquare, tone: 'blue' },
  { label: 'Month and year', href: '/features#month', note: 'Every day you showed up', icon: CalendarDays, tone: 'green' },
  { label: 'Focus timer', href: '/features#focus', note: '15 to 60 minutes on one thing', icon: Timer, tone: 'purple' },
  { label: 'Journal', href: '/features#journal', note: 'A mood and a few lines', icon: BookOpen, tone: 'orange' },
  { label: 'Insights', href: '/features#insights', note: 'What your days add up to', icon: TrendingUp, tone: 'cyan' },
  { label: 'Badges', href: '/features#badges', note: 'Six, from 7 days to 365', icon: Award, tone: 'pink' },
]

export const LEARN_LINKS: NavLink[] = [
  { label: 'Blog', href: '/blog', note: 'On building habits', icon: Newspaper, tone: 'blue' },
  { label: 'Help', href: '/help', note: 'Answers, searchable', icon: HelpCircle, tone: 'green' },
  { label: 'Printable tracker', href: '/tools/habit-tracker-printable', note: 'Free PDF, no account', icon: Printer, tone: 'orange' },
]

export const FOOTER_GROUPS: { title: string; links: NavLink[] }[] = [
  {
    title: 'Product',
    links: [
      { label: 'All features', href: '/features' },
      ...FEATURE_LINKS.filter((l) => ['Habits', 'Focus timer', 'Journal'].includes(l.label)),
    ],
  },
  {
    title: 'Learn',
    links: [
      { label: 'Blog', href: '/blog' },
      { label: 'Printable tracker', href: '/tools/habit-tracker-printable' },
      { label: 'Help', href: '/help' },
    ],
  },
  {
    title: 'Habitos',
    links: [
      { label: 'About', href: '/about' },
      { label: 'Contact', href: '/contact' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy', href: '/privacy' },
      { label: 'Terms', href: '/terms' },
      { label: 'Cookies', href: '/cookies' },
    ],
  },
]
