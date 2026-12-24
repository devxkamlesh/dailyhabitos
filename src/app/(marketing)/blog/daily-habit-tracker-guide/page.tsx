import Link from 'next/link'
import { ArticleLayout } from '@/components/site/ArticleLayout'
import { Callout } from '@/components/site/Callout'
import { GUIDES } from '@/components/site/guides'
import { pageMeta } from '@/lib/site'

const GUIDE = GUIDES[0]

export const metadata = pageMeta({
  title: 'Daily Habit Tracker Guide: How to Keep Going',
  description: 'How to use a daily habit tracker without giving up: choose fewer habits, make them smaller, plan for bad days and review once a week.',
  path: `/blog/${GUIDE.slug}`,
  shareTitle: GUIDE.title,
  publishedTime: GUIDE.published,
  keywords: ['daily habit tracker', 'habit tracker guide', 'how to build habits', 'habit stacking', 'daily routine tracker'],
})

const TOC = [
  { id: 'why-stop', label: 'Why people stop' },
  { id: 'choose', label: 'Choose two or three' },
  { id: 'smaller', label: 'Make them smaller' },
  { id: 'attach', label: 'Attach them to something' },
  { id: 'bad-days', label: 'Plan for bad days' },
  { id: 'review', label: 'Look back on Sunday' },
  { id: 'first-week', label: 'Your first week' },
]

export default function DailyHabitTrackerGuidePage() {
  return (
    <ArticleLayout {...GUIDE} lead={GUIDE.excerpt} toc={TOC}>
      <p>
        The first week with a habit tracker is easy. Everything is new, every box gets a tick, and it feels like this time will be
        different. Then a late night or a cold comes along, and there is a gap. What happens next decides whether you are still
        tracking in March.
      </p>

      <h2 id="why-stop">Why people stop</h2>
      <p>Usually it is not the habit. It is the tracker, and how it was set up:</p>
      <ul>
        <li><strong>Too many at once.</strong> Ten new habits is ten chances to fail before lunch.</li>
        <li><strong>Too big.</strong> &quot;Exercise for an hour&quot; works on a good day. Most days are ordinary.</li>
        <li><strong>All or nothing.</strong> If the only number you see is a streak, one missed day looks like the end of it.</li>
      </ul>

      <h2 id="choose">Choose two or three</h2>
      <p>
        Write down everything you would like to do every day. Then cross out all but three. The others are not gone. They are waiting
        until these three are boring, which is when a habit has started to work.
      </p>
      <p>
        If you cannot choose, ask which one would make the others easier. Going to bed on time often wins.
      </p>

      <h2 id="smaller">Make them smaller than feels useful</h2>
      <p>
        A habit should fit into your worst Tuesday. Take the version you have in mind and shrink it until you would do it tired,
        busy and slightly ill:
      </p>
      <table>
        <thead><tr><th scope="col">Instead of</th><th scope="col">Track</th></tr></thead>
        <tbody>
          <tr><td>Exercise for an hour</td><td>Put on workout clothes</td></tr>
          <tr><td>Read more</td><td>Read two pages</td></tr>
          <tr><td>Meditate</td><td>Sit down and take five slow breaths</td></tr>
          <tr><td>Learn Spanish</td><td>Learn three words</td></tr>
        </tbody>
      </table>
      <p>You can always do more. The tick is for showing up.</p>

      <h2 id="attach">Attach them to something you already do</h2>
      <p>
        You do not need to remember a habit that follows another one. BJ Fogg, who runs the Behavior Design Lab at Stanford, builds
        his Tiny Habits method around this. The recipe is one sentence:
      </p>
      <Callout title="After I pour my coffee, I will write one line in my journal.">
        <p>After something you never skip, do the small new thing.</p>
      </Callout>
      <p>Brushing your teeth, locking the front door and sitting down for lunch are all good hooks.</p>

      <h2 id="bad-days">Decide now what a bad day looks like</h2>
      <p>You will miss one. Decide what happens then before it happens:</p>
      <ul>
        <li>One missed day is a day. Do nothing about it, except the habit tomorrow.</li>
        <li>If you miss two in a row, make the habit smaller for a week.</li>
        <li>If you keep missing the same weekday, drop that day from the schedule.</li>
      </ul>
      <p>
        It also helps to look at more than the streak. If you kept 27 days out of 30, you did well, whichever three days were
        missing.
      </p>

      <h2 id="review">Look back on Sunday</h2>
      <p>Ten minutes, three questions:</p>
      <ol>
        <li>Which habit was easy? Leave it alone.</li>
        <li>Which one did I keep putting off? Make it smaller, or move it to another time of day.</li>
        <li>Is there one I do not care about any more? Delete it. That is allowed.</li>
      </ol>

      <h2 id="first-week">Your first week</h2>
      <ol>
        <li>Today: pick two habits and shrink them.</li>
        <li>Write each one as &quot;after I..., I will...&quot;.</li>
        <li>Put them in a tracker. <Link href="/tools/habit-tracker-printable">Paper</Link> is fine, and so is <Link href="/features/habits">Habitos</Link>.</li>
        <li>Tick them for seven days, and change nothing.</li>
        <li>On day seven, ask the three questions.</li>
      </ol>
    </ArticleLayout>
  )
}
