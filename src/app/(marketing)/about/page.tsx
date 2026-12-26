import Link from 'next/link'
import { BadgeCheck, CalendarRange, FileDown, MessageSquare } from 'lucide-react'
import { CARD, CtaBand, FOCUS, IconTile, Page, PageHero, SectionHead, TEXT_LINK } from '@/components/site/ui'
import { pageMeta } from '@/lib/site'

export const metadata = pageMeta({
  title: 'About Habitos',
  description: 'Habitos is a free habit tracker made by one independent developer in India. Why it exists, and the rules it is built by.',
  path: '/about',
  shareTitle: 'One missed day should not cost you the year',
})

const RULES = [
  { icon: CalendarRange, tone: 'green', title: 'Count the days you did', text: 'The streak is one number on the page. How much you kept overall sits right next to it.' },
  { icon: BadgeCheck, tone: 'orange', title: 'No tricks to bring you back', text: 'No coins, no shop, no adverts, no public ranking. If you tick your habits and close the tab, the app has done its job.' },
  { icon: FileDown, tone: 'purple', title: 'Easy to leave', text: 'You can download everything you put in, at any time, without asking us.' },
  { icon: MessageSquare, tone: 'blue', title: 'Read every message', text: 'There is no support department. What you write goes to the person who writes the code.' },
] as const

const LINKS = [
  {
    label: 'LinkedIn',
    href: 'https://linkedin.com/in/devxkamlesh',
    path: 'M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45z',
  },
  {
    label: 'GitHub',
    href: 'https://github.com/devxkamlesh',
    path: 'M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.75 2.69 1.25 3.34.95.1-.74.4-1.25.73-1.53-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.2.67.79.56A11.5 11.5 0 0 0 12 .5z',
  },
]

export default function AboutPage() {
  return (
    <Page>
      <PageHero title="One missed day should not cost you the year">
        <p>
          Most habit trackers are built around a streak. Miss a day and the big number goes to zero, however good the last
          three months were. Habitos keeps the streak, and puts the rest of the year next to it.
        </p>
      </PageHero>

      <section aria-labelledby="why" className="grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-12">
        <div>
          <h2 id="why" className="text-2xl font-bold tracking-tight md:text-3xl">Two people, same year</h2>
          <p className="mt-3 max-w-xl leading-relaxed text-foreground/75">
            Both did their habit on 340 days out of 365. The first missed 25 days in January and has been perfect since. The
            second missed one day every two weeks. The effort is the same, but one streak says 340 and the other says 13.
          </p>
          <p className="mt-4 max-w-xl leading-relaxed text-foreground/75">
            A streak only tells you when you last slipped. The squares tell you what you did.
          </p>
          <div className="mt-7 space-y-6">
            <TwoYears label="Slipped in January" streak={340} missed={(d) => d < 25} />
            <TwoYears label="Slipped now and then" streak={13} missed={(d) => d % 14 === 1 && d > 1 && d < 352} />
          </div>
        </div>

        <section aria-label="Who makes it" className={`${CARD} self-start p-6`}>
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent-purple text-2xl font-bold text-white" aria-hidden>KC</span>
          <h2 className="mt-4 text-xl font-bold">Kamlesh Choudhary</h2>
          <p className="text-foreground/70">Founder and developer</p>
          <p className="mt-4 text-[15px] leading-relaxed text-foreground/75">
            Kamlesh designs, builds and looks after Habitos alone, from Jaipur, India. Habitos started on 8 January 2026. It is an
            independent project, not a registered company.
          </p>
          <ul className="mt-5 flex gap-2">
            {LINKS.map((l) => (
              <li key={l.label}>
                <a href={l.href} target="_blank" rel="noopener noreferrer" className={`flex items-center gap-2 rounded-xl border border-border-hover px-3 py-2 text-sm font-medium transition-colors hover:bg-surface ${FOCUS}`}>
                  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden><path d={l.path} /></svg>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      </section>

      <section aria-labelledby="rules">
        <SectionHead id="rules" title="Four rules we build by" />
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {RULES.map((r) => (
            <li key={r.title} className={`${CARD} flex gap-4 p-5 md:p-6`}>
              <IconTile icon={r.icon} tone={r.tone} />
              <div>
                <h3 className="font-semibold">{r.title}</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-foreground/70">{r.text}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-foreground/70">
          See <Link href="/roadmap" className={TEXT_LINK}>what is being built next</Link>, or{' '}
          <Link href="/contact" className={TEXT_LINK}>tell us what is missing</Link>.
        </p>
      </section>

      <CtaBand title="Try it for a week">It is free, and there is nothing to install.</CtaBand>
    </Page>
  )
}

function TwoYears({ label, streak, missed }: { label: string; streak: number; missed: (day: number) => boolean }) {
  return (
    <figure>
      <figcaption className="mb-2 flex justify-between gap-4 text-sm">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums text-foreground/70">Streak {streak}. Year kept 93%.</span>
      </figcaption>
      <div aria-hidden className="grid grid-flow-col grid-rows-[repeat(7,minmax(0,1fr))] gap-[2px] sm:gap-[3px]">
        {Array.from({ length: 365 }, (_, d) => (
          <i key={d} className={`aspect-square rounded-[2px] ${missed(d) ? 'bg-foreground/15' : 'bg-accent-success'}`} />
        ))}
      </div>
    </figure>
  )
}
