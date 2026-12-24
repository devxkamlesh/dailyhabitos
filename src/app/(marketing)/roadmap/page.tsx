import Link from 'next/link'
import {
  Bell, CalendarCheck, Globe, Home, Lightbulb, ListTodo, Mail, Rocket, UserX, Users, WifiOff, type LucideIcon,
} from 'lucide-react'
import { CARD, IconTile, Page, PageHero, PRIMARY, SectionHead, TEXT_LINK, type Tone } from '@/components/site/ui'
import { pageMeta } from '@/lib/site'

export const metadata = pageMeta({
  title: 'Roadmap',
  description: 'What is being built in Habitos now, what comes after it, and what has to wait.',
  path: '/roadmap',
  shareTitle: 'What we are building next',
})

interface Item { icon: LucideIcon; title: string; text: string }
const STAGES: { id: string; title: string; note: string; tone: Tone; items: Item[] }[] = [
  {
    id: 'now',
    title: 'Being built now',
    note: 'The everyday parts, rebuilt so the numbers are always right.',
    tone: 'blue',
    items: [
      { icon: Globe, title: 'Your own time zone', text: 'A day ends at midnight where you are, also when you travel.' },
      { icon: CalendarCheck, title: 'Fix yesterday', text: 'Forgot to tick before bed? Tick it the next morning and the streak follows.' },
      { icon: Rocket, title: 'An easier first day', text: 'Pick a few habits from a short list and start, without a long form.' },
      { icon: Mail, title: 'Account emails', text: 'Password resets that arrive, and a link to confirm your address.' },
      { icon: UserX, title: 'Delete your account', text: 'One button that removes the account and everything in it.' },
    ],
  },
  {
    id: 'next',
    title: 'Next',
    note: 'Habitos on your phone, the way you would expect it.',
    tone: 'green',
    items: [
      { icon: Bell, title: 'Reminders', text: 'At the time you choose for each habit, and silent if it is already done.' },
      { icon: Home, title: 'On your home screen', text: 'Add it from the browser and open it like any other app.' },
      { icon: WifiOff, title: 'Ticking without internet', text: 'Tick on the train. It is saved when you are back online.' },
    ],
  },
  {
    id: 'later',
    title: 'Later',
    note: 'Good ideas that have to wait until the basics are solid.',
    tone: 'purple',
    items: [
      { icon: Users, title: 'Friends', text: 'Share a habit with someone you choose.' },
      { icon: ListTodo, title: 'Tasks', text: 'One-off things to do, next to the habits you repeat.' },
    ],
  },
]

export default function RoadmapPage() {
  return (
    <Page>
      <PageHero title="What we are building next">
        <p>
          In order, without dates. One person builds Habitos, and a promise with a date on it tends to become a rushed feature.
        </p>
      </PageHero>

      {STAGES.map((stage) => (
        <section key={stage.id} aria-labelledby={stage.id}>
          <SectionHead id={stage.id} title={stage.title}>{stage.note}</SectionHead>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stage.items.map((item) => (
              <li key={item.title} className={`p-5 ${stage.id === 'later' ? 'rounded-2xl border border-dashed border-foreground/20' : CARD}`}>
                <IconTile icon={item.icon} tone={stage.tone} />
                <h3 className="mt-4 font-semibold">{item.title}</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-foreground/70">{item.text}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className="rounded-2xl border border-border bg-gradient-to-r from-amber-500/20 via-orange-500/10 to-yellow-500/5 p-6 md:flex md:items-center md:justify-between md:gap-8 md:p-8">
        <div className="flex gap-4">
          <IconTile icon={Lightbulb} tone="orange" />
          <div>
            <h2 className="text-xl font-bold">What should be on this list?</h2>
            <p className="mt-1 max-w-xl text-foreground/75">
              Tell us what you would use, and when. Finished work moves to the <Link href="/changelog" className={TEXT_LINK}>changelog</Link>.
            </p>
          </div>
        </div>
        <Link href="/contact?reason=feedback" className={`${PRIMARY} mt-5 shrink-0 px-5 py-3 md:mt-0`}>Suggest an idea</Link>
      </section>
    </Page>
  )
}
