import Link from 'next/link'
import { Page, PageHero, TEXT_LINK } from '@/components/site/ui'
import { pageMeta } from '@/lib/site'

export const metadata = pageMeta({
  title: 'Changelog',
  description: 'What has been added, changed and removed in Habitos, newest first.',
  path: '/changelog',
  shareTitle: 'What has changed in Habitos',
})

type Kind = 'Added' | 'Changed' | 'Removed'
const KIND: Record<Kind, string> = {
  Added: 'bg-accent-success/15',
  Changed: 'bg-primary/15',
  Removed: 'bg-foreground/10',
}

const RELEASES: { date: string; iso: string; title: string; intro: string; changes: [Kind, string][] }[] = [
  {
    date: 'December 2026',
    iso: '2026-12',
    title: 'Less to look at',
    intro: 'We took out everything that was not about your habits, and started rebuilding what was left.',
    changes: [
      ['Removed', 'The shop, coins, inventory, level rewards and the daily bonus'],
      ['Removed', 'Adverts and coupons'],
      ['Removed', 'Public leaderboards'],
      ['Removed', 'Friends, tasks and paid plans. Friends and tasks may come back later'],
      ['Changed', 'Badges: six of them, one for each long streak, from 7 days to 365'],
      ['Changed', 'A new website, with a sample account you can try before you sign up'],
      ['Changed', 'The focus timer goes on when you close the app, and counts for a habit'],
      ['Changed', 'The journal saves while you write, can be searched, and old entries can be changed'],
      ['Changed', 'One Insights page with your score, streaks, best days and badges'],
      ['Added', 'A help page with answers you can search'],
    ],
  },
  {
    date: '29 December 2025',
    iso: '2025-12-29',
    title: 'Version 1.0',
    intro: 'The first version.',
    changes: [
      ['Added', 'Yes-or-no habits and habits with a number'],
      ['Added', 'Streaks for each habit, with your longest one'],
      ['Added', 'Focus timer'],
      ['Added', 'Journal with moods, wins and challenges'],
      ['Added', 'Monthly view'],
      ['Added', 'Light, dark and system themes'],
    ],
  },
]

export default function ChangelogPage() {
  return (
    <Page>
      <PageHero title="What has changed">
        <p>Newest first. For what is still to come, see the <Link href="/roadmap" className={TEXT_LINK}>roadmap</Link>.</p>
      </PageHero>
      <div className="divide-y divide-border-hover">
        {RELEASES.map((r) => (
          <article key={r.iso} className="grid gap-4 py-10 first:pt-0 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-10">
            <p className="text-sm font-medium text-foreground/70 md:pt-1.5"><time dateTime={r.iso}>{r.date}</time></p>
            <div>
              <h2 className="text-2xl font-bold tracking-tight">{r.title}</h2>
              <p className="mt-2 max-w-xl text-foreground/70">{r.intro}</p>
              <ul className="mt-6 space-y-3">
                {r.changes.map(([kind, text]) => (
                  <li key={text} className="flex items-start gap-4">
                    <span className={`w-20 shrink-0 rounded-md py-0.5 text-center text-xs font-medium ${KIND[kind]}`}>{kind}</span>
                    <span className="text-[15px] leading-snug">{text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>
    </Page>
  )
}
