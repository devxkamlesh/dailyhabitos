import Link from 'next/link'
import { ArticleLayout } from '@/components/site/ArticleLayout'
import { Callout } from '@/components/site/Callout'
import { GUIDES } from '@/components/site/guides'
import { pageMeta } from '@/lib/site'

const GUIDE = GUIDES[1]

export const metadata = pageMeta({
  title: 'Monthly Habit Tracker Guide: Layouts and Setup',
  description: 'How to set up a monthly habit tracker: grid, circle and mandala layouts, paper or digital, a realistic target, and what to look for at the end of the month.',
  path: `/blog/${GUIDE.slug}`,
  shareTitle: GUIDE.title,
  publishedTime: GUIDE.published,
  keywords: ['monthly habit tracker', '30 day habit tracker', 'bullet journal habit tracker', 'habit tracker template', 'habit tracker printable'],
})

const TOC = [
  { id: 'why-month', label: 'Why a month' },
  { id: 'layouts', label: 'Three layouts' },
  { id: 'paper-or-screen', label: 'Paper or screen' },
  { id: 'set-up', label: 'Set it up in ten minutes' },
  { id: 'read', label: 'Read it on the last day' },
]

const FILLED = '111011110111101111011111101110'

export default function MonthlyHabitTrackerGuidePage() {
  return (
    <ArticleLayout {...GUIDE} lead={GUIDE.excerpt} toc={TOC}>
      <p>
        A day tells you whether you did it. A month tells you how you live. You see that Fridays are hard, that the second week
        always sags, and that you did far more than you remember.
      </p>

      <h2 id="why-month">Why a month</h2>
      <p>
        A week is too short to show a pattern, because one bad night changes everything. A year is too long to act on. A month fits
        on one page, ends soon, and gives you a clean sheet twelve times a year.
      </p>

      <h2 id="layouts">Three layouts</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <figure className="rounded-2xl border border-border bg-card p-4">
          <GridPicture />
          <figcaption className="mt-3 text-sm"><strong>Grid.</strong> Habits down the side, days along the top. Quick to draw, easiest to read.</figcaption>
        </figure>
        <figure className="rounded-2xl border border-border bg-card p-4">
          <CirclePicture />
          <figcaption className="mt-3 text-sm"><strong>Circle.</strong> One ring for each habit, one slice for each day. Best with four habits or fewer.</figcaption>
        </figure>
        <figure className="rounded-2xl border border-border bg-card p-4">
          <MandalaPicture />
          <figcaption className="mt-3 text-sm"><strong>Mandala.</strong> A pattern with a petal for each day. Lovely to colour in, and only good for one habit.</figcaption>
        </figure>
      </div>
      <p className="mt-6">If this is your first one, draw the grid. You can make it pretty next month.</p>

      <h2 id="paper-or-screen">Paper or screen</h2>
      <table>
        <thead><tr><th scope="col">Paper</th><th scope="col">Screen</th></tr></thead>
        <tbody>
          <tr><td>Hangs where you see it</td><td>Is with you when you are out</td></tr>
          <tr><td>No screen before bed</td><td>Counts for you</td></tr>
          <tr><td>Looks the way you draw it</td><td>Nothing to draw each month</td></tr>
          <tr><td>One copy, so do not spill coffee on it</td><td>Needs an account and a charged phone</td></tr>
        </tbody>
      </table>
      <p>
        Plenty of people use both: paper on the fridge for the family, an app for the rest. Our{' '}
        <Link href="/tools/habit-tracker-printable">printable tracker</Link> makes an A4 grid with your own habits on it.
      </p>

      <h2 id="set-up">Set it up in ten minutes</h2>
      <ol>
        <li><strong>Pick five to seven habits at most.</strong> Three if you are new to this.</li>
        <li><strong>Say what counts.</strong> &quot;Twenty minutes of movement&quot; is easier to judge than &quot;exercise&quot;.</li>
        <li><strong>Cross out the rest days first.</strong> If the gym is on Monday, Wednesday and Friday, the other squares should not look empty.</li>
        <li><strong>Aim for eight out of ten.</strong> That is 24 days in a 30-day month, and leaves room for a weekend away.</li>
        <li><strong>Choose a moment to fill it in.</strong> Right after brushing your teeth in the evening works for most people.</li>
      </ol>

      <h2 id="read">Read it on the last day</h2>
      <p>Before you turn the page, look for three things:</p>
      <ul>
        <li><strong>Empty columns.</strong> A day on which everything went wrong. What happened?</li>
        <li><strong>Empty rows.</strong> A habit you do not do. Make it smaller or let it go.</li>
        <li><strong>The longest full stretch.</strong> What made those days easy?</li>
      </ul>
      <Callout title="Carry one change into next month.">
        <p>Only one. If you change everything at once, next month&apos;s page cannot tell you what helped.</p>
      </Callout>
      <p>Then colour in the last square and start a new page.</p>
    </ArticleLayout>
  )
}

function GridPicture() {
  return (
    <div aria-hidden className="grid aspect-square grid-cols-6 content-center gap-1">
      {[...FILLED].map((c, i) => <i key={i} className={`aspect-square rounded-[3px] ${c === '1' ? 'bg-accent-success' : 'bg-foreground/10'}`} />)}
    </div>
  )
}

function CirclePicture() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="aspect-square w-full -rotate-90">
      {[44, 34, 24].map((r, ring) => {
        const step = (2 * Math.PI * r) / 30
        return Array.from({ length: 30 }, (_, d) => (
          <circle
            key={`${r}-${d}`} cx="50" cy="50" r={r} fill="none" strokeWidth="7"
            stroke={['var(--primary)', 'var(--accent-success)', 'var(--accent-purple)'][ring]}
            opacity={FILLED[(d + ring * 7) % 30] === '1' ? 1 : 0.15}
            strokeDasharray={`${step * 0.82} ${2 * Math.PI * r}`} transform={`rotate(${d * 12} 50 50)`}
          />
        ))
      })}
    </svg>
  )
}

function MandalaPicture() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="aspect-square w-full">
      {Array.from({ length: 30 }, (_, d) => {
        const outer = d % 2 === 0
        return (
          <ellipse
            key={d} cx="50" cy={outer ? 16 : 29} rx={outer ? 4.4 : 2.8} ry={outer ? 13 : 9} transform={`rotate(${d * 12} 50 50)`}
            fill={outer ? 'var(--accent-pink)' : 'var(--accent-warning)'} opacity={FILLED[d] === '1' ? 0.85 : 0.15}
          />
        )
      })}
      <circle cx="50" cy="50" r="7" fill="var(--accent-pink)" />
    </svg>
  )
}
