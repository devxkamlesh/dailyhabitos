import type { ReactNode } from 'react'
import Link from 'next/link'
import { Award, BookOpen, CalendarDays, CheckSquare, MoreHorizontal, Timer, TrendingUp } from 'lucide-react'
import { PageShell } from '@/components/site/PageShell'
import { CARD, CtaBand, PageHero, PRIMARY, SECONDARY, SectionHead, TEXT_LINK } from '@/components/site/ui'
import { BadgesVisual, FocusVisual, HabitsVisual, InsightsVisual, JournalVisual, MonthVisual } from '@/components/site/visuals'
import { pageMeta } from '@/lib/site'

export const metadata = pageMeta({
  title: 'Features: Habits, Focus Timer, Journal and Insights',
  description: 'Everything in Habitos: yes-or-no and numeric habits, month view, focus timer, journal with moods, insights and six streak badges. All free.',
  path: '/features',
  shareTitle: 'Everything in Habitos',
  keywords: ['habit tracker features', 'focus timer', 'habit journal', 'monthly habit tracker', 'streak badges'],
})

interface Feature { id: string; title: string; text: string; points: string[]; visual: ReactNode; tint: string; more?: { label: string; href: string } }

const FEATURES: Feature[] = [
  {
    id: 'habits',
    title: 'Habits that fit the way you count',
    text: 'Some things you either do or you do not. Others add up during the day. Habitos has a kind of habit for each.',
    points: ['Tick it once, or count up to a number', 'Every day, weekdays, weekends, or days you pick', 'Your own icon and colour', 'A note when you want to remember why'],
    visual: <HabitsVisual />,
    tint: 'from-blue-500/20 to-cyan-500/5',
    more: { label: 'More about habits', href: '/features/habits' },
  },
  {
    id: 'month',
    title: 'A month you can read in one look',
    text: 'One row for each habit, one square for each day. Gaps are easy to spot, and so is everything around them.',
    points: ['Rest days are marked, so they do not look like misses', 'A total for each habit', 'A bar for each day', 'History going back to your first tick'],
    visual: <MonthVisual />,
    tint: 'from-green-500/20 to-emerald-500/5',
  },
  {
    id: 'focus',
    title: 'A timer for the habits that need quiet',
    text: 'Pick a length, press play, and put the phone face down. The timer goes on when you close the app.',
    points: ['15, 25, 45 or 60 minutes', 'Counts for a habit when it is over, or just focus', 'Pause and carry on', 'A list of your last sessions'],
    visual: <FocusVisual />,
    tint: 'from-purple-500/20 to-blue-500/5',
  },
  {
    id: 'journal',
    title: 'A journal that asks for two minutes',
    text: 'Pick a mood and answer as many of the four questions as you like. An empty box is fine.',
    points: ['Five moods', 'How the day went, and what you are grateful for', 'What went well, and what was hard', 'Search old entries, and change them'],
    visual: <JournalVisual />,
    tint: 'from-amber-500/20 to-orange-500/5',
  },
  {
    id: 'insights',
    title: 'Insights you can act on',
    text: 'If most of your misses are on Saturdays, the habit is probably fine and the plan for Saturdays is not.',
    points: ['Your score for 30 days, 12 weeks or 12 months', 'Which days of the week slip', 'How each habit and each group is doing', 'How much you did on good days and bad days'],
    visual: <InsightsVisual />,
    tint: 'from-cyan-500/20 to-sky-500/5',
  },
  {
    id: 'badges',
    title: 'Six badges, and that is all',
    text: 'One for each long streak. There is nothing to buy with them, and nobody can take one back.',
    points: ['7, 14 and 30 days', '60 and 100 days', 'A full year', 'Yours to keep when a streak ends'],
    visual: <BadgesVisual />,
    tint: 'from-pink-500/20 to-orange-500/5',
  },
]

const REST = [
  ['Reminders', 'At the times you choose, and silent once it is done.'],
  ['Without internet', 'Tick on the train. It is sent when you are back online.'],
  ['On your home screen', 'Add it from the browser and open it like any other app.'],
  ['Light and dark', 'Or let it follow your phone.'],
  ['Export', 'All your data as CSV or JSON.'],
  ['Two-step login', 'With any authenticator app.'],
  ['Google login', 'If you would rather not have another password.'],
  ['Every screen size', 'Phone, tablet and computer, in the browser.'],
  ['Printable tracker', 'An A4 PDF for the fridge, no account needed.'],
]

const ICONS = { habits: CheckSquare, month: CalendarDays, focus: Timer, journal: BookOpen, insights: TrendingUp, badges: Award }
const LABELS = { habits: 'Habits', month: 'Month', focus: 'Focus timer', journal: 'Journal', insights: 'Insights', badges: 'Badges' }

export default function FeaturesPage() {
  return (
    <PageShell
      sections={[
        { title: 'Features', items: FEATURES.map((f) => {
          const Icon = ICONS[f.id as keyof typeof ICONS]
          return { id: f.id, label: LABELS[f.id as keyof typeof LABELS], icon: <Icon className="hidden lg:block" aria-hidden /> }
        }) },
        { title: 'And also', items: [{ id: 'rest', label: 'Everything else', icon: <MoreHorizontal className="hidden lg:block" aria-hidden /> }] },
      ]}
    >
      <PageHero title="Six tools, one small routine">
        <p>Tick your habits, sit down to focus, write two lines before bed. Every tool is in every account, and all of it is free.</p>
        <div className="flex flex-wrap gap-3 text-base">
          <Link href="/signup" className={`${PRIMARY} px-6 py-3`}>Start free</Link>
          <Link href="/#today" className={`${SECONDARY} px-6 py-3`}>Try the sample account</Link>
        </div>
      </PageHero>

      {FEATURES.map((f) => (
        <section key={f.id} id={f.id} aria-labelledby={`${f.id}-title`} className={`${CARD} grid scroll-mt-32 overflow-hidden md:grid-cols-2 lg:scroll-mt-24`}>
          <div className="p-5 sm:p-8">
            <h2 id={`${f.id}-title`} className="text-balance text-2xl font-bold tracking-tight md:text-3xl">{f.title}</h2>
            <p className="mt-3 leading-relaxed text-foreground/75">{f.text}</p>
            <ul className="mt-6 space-y-2.5">
              {f.points.map((p) => (
                <li key={p} className="flex gap-3 text-[15px] leading-snug">
                  <i className="mt-0.5 h-4 w-4 shrink-0 rounded-[4px] bg-accent-success" aria-hidden />{p}
                </li>
              ))}
            </ul>
            {f.more && <p className="mt-6"><Link href={f.more.href} className={`${TEXT_LINK} font-medium`}>{f.more.label}</Link></p>}
          </div>
          <div className={`flex items-center bg-gradient-to-br p-5 sm:p-8 ${f.tint}`}><div className="mx-auto w-full max-w-sm">{f.visual}</div></div>
        </section>
      ))}

      <section id="rest" aria-labelledby="rest-title" className="scroll-mt-32 lg:scroll-mt-24">
        <SectionHead id="rest-title" title="Everything else" />
        <dl className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
          {REST.map(([name, text]) => (
            <div key={name} className="border-t border-border-hover pt-4">
              <dt className="font-semibold">{name}</dt>
              <dd className="mt-1 text-[15px] text-foreground/70">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <CtaBand title="Start with one habit">You can add the other five tools when you need them.</CtaBand>
    </PageShell>
  )
}
