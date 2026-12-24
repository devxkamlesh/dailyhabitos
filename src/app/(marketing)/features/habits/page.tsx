import Link from 'next/link'
import {
  BedDouble, BookOpen, CheckCircle2, Dumbbell, Footprints, GraduationCap, Hash, Languages, Leaf, Moon, PenLine, Salad, Smartphone, Sunrise,
  Droplets, Music, Phone, Wallet, Sparkles, type LucideIcon,
} from 'lucide-react'
import { CARD, CtaBand, IconTile, Page, PageHero, PRIMARY, SectionHead, TEXT_LINK, type Tone } from '@/components/site/ui'
import { HabitsVisual } from '@/components/site/visuals'
import { pageMeta } from '@/lib/site'

export const metadata = pageMeta({
  title: 'Habit Tracking: Types, Schedules and Rest Days',
  description: 'How habits work in Habitos: yes-or-no or a number, due on the days you choose, with rest days that do not break a streak. Plus sixteen habits to start from.',
  path: '/features/habits',
  shareTitle: 'Habits, and the days between them',
  keywords: ['daily habit tracker', 'habit ideas', 'habit schedule', 'rest days', 'numeric habits'],
})

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const SCHEDULES = [
  { name: 'Every day', example: 'Make the bed', due: '1111111' },
  { name: 'Weekdays', example: 'Plan the day', due: '1111100' },
  { name: 'Weekends', example: 'Practise guitar', due: '0000011' },
  { name: 'Days you pick', example: 'Go to the gym', due: '1010100' },
]

const IDEAS: { group: string; tone: Tone; items: [LucideIcon, string][] }[] = [
  { group: 'Morning', tone: 'orange', items: [[Sunrise, 'Open the curtains before the phone'], [Droplets, 'A glass of water'], [BedDouble, 'Make the bed'], [PenLine, 'Write down one plan for the day']] },
  { group: 'Body', tone: 'green', items: [[Footprints, 'Walk around the block'], [Dumbbell, 'Ten push-ups'], [Salad, 'Something green with dinner'], [Leaf, 'Two minutes of stretching']] },
  { group: 'Mind', tone: 'purple', items: [[BookOpen, 'Read ten pages'], [Languages, 'Five new words'], [Music, 'Play one song'], [GraduationCap, 'One lesson of a course']] },
  { group: 'Evening', tone: 'blue', items: [[Smartphone, 'Phone out of the bedroom'], [Phone, 'Call or text someone you miss'], [Wallet, 'Write down what you spent'], [Moon, 'Lights out by eleven']] },
]

export default function HabitsFeaturePage() {
  return (
    <Page>
      <PageHero title="Habits, and the days between them" aside={<div className="mx-auto w-full max-w-md"><HabitsVisual /></div>}>
        <p>Not every habit is for every day, and not every habit is a yes or a no. Set each one up the way you do it.</p>
        <Link href="/signup" className={`${PRIMARY} px-6 py-3 text-base`}>Start free</Link>
      </PageHero>

      <section aria-labelledby="kinds">
        <SectionHead id="kinds" title="Two kinds of habit" />
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className={`${CARD} p-5 md:p-6`}>
            <IconTile icon={CheckCircle2} tone="green" />
            <h3 className="mt-4 text-lg font-semibold">Yes or no</h3>
            <p className="mt-2 leading-relaxed text-foreground/70">One tick and it is done. For things like making the bed, taking vitamins or locking the phone away.</p>
          </div>
          <div className={`${CARD} p-5 md:p-6`}>
            <IconTile icon={Hash} tone="purple" />
            <h3 className="mt-4 text-lg font-semibold">A number to reach</h3>
            <p className="mt-2 leading-relaxed text-foreground/70">
              Set a target and count towards it: glasses, pages, minutes, steps, reps, litres, kilometres, or a unit you type in yourself.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="days">
        <SectionHead id="days" title="Due when you say so">
          On a rest day the habit is not on your list. It does not add to your streak, and it does not end it.
        </SectionHead>
        <div className={`${CARD} relative mt-6 p-4 md:p-6`}>
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                <th scope="col" className="pb-4 font-medium text-foreground/65">Schedule</th>
                {DAYS.map((d) => <th key={d} scope="col" className="w-8 pb-4 text-center text-xs font-medium text-foreground/65 sm:w-12 sm:text-sm">{d}</th>)}
              </tr>
            </thead>
            <tbody>
              {SCHEDULES.map((s) => (
                <tr key={s.name}>
                  <th scope="row" className="py-2 pr-2 font-semibold">
                    {s.name}
                    <span className="block font-normal text-foreground/65">{s.example}</span>
                  </th>
                  {[...s.due].map((on, i) => (
                    <td key={i} className="py-2">
                      <span className={`mx-auto flex h-7 w-7 items-center justify-center rounded-md sm:h-9 sm:w-9 sm:rounded-lg ${on === '1' ? 'bg-accent-success' : 'border border-dashed border-foreground/20'}`}>
                        <span className="sr-only">{on === '1' ? 'Due' : 'Rest day'}</span>
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="ideas">
        <SectionHead id="ideas" title="Sixteen habits to start from">
          All small enough for a bad day. Pick two, not sixteen. <Link href="/blog/daily-habit-tracker-guide" className={TEXT_LINK}>Here is how to choose</Link>.
        </SectionHead>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {IDEAS.map((g) => (
            <div key={g.group} className={`${CARD} p-5`}>
              <h3 className="font-semibold">{g.group}</h3>
              <ul className="mt-4 space-y-3">
                {g.items.map(([Icon, text]) => (
                  <li key={text} className="flex items-center gap-3 text-[15px] leading-snug">
                    <IconTile icon={Icon} tone={g.tone} size="sm" />{text}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="look" className={`${CARD} gap-8 p-5 md:flex md:items-center md:p-8`}>
        <IconTile icon={Sparkles} tone="pink" />
        <div className="mt-4 md:mt-0">
          <h2 id="look" className="text-xl font-bold">Make it yours</h2>
          <p className="mt-1 max-w-2xl leading-relaxed text-foreground/70">
            Give each habit an icon and a colour, and sort it into a group such as Morning, Health or Learning. Then a glance at the
            list is enough to know what is left.
          </p>
        </div>
      </section>

      <CtaBand title="What will you do tomorrow morning?">Add it now, while you remember.</CtaBand>
    </Page>
  )
}
