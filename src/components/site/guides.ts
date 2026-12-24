/** Guides written as pages. Posts from the admin area are listed next to them on the blog. */
export const GUIDES = [
  {
    slug: 'daily-habit-tracker-guide',
    title: 'How to track daily habits without giving up in week two',
    excerpt: 'Pick fewer habits, make them smaller, and decide in advance what a bad day looks like.',
    category: 'Habit Building',
    published: '2026-01-02',
    minutes: 5,
  },
  {
    slug: 'monthly-habit-tracker-guide',
    title: 'Monthly habit trackers: grid, circle or mandala?',
    excerpt: 'Three layouts for a month on paper, how to set one up, and how to read it on the last day.',
    category: 'Productivity',
    published: '2026-01-01',
    minutes: 5,
  },
] as const

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
