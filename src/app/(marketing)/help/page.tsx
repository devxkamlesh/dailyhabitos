import Link from 'next/link'
import { BookOpen, CheckSquare, Flame, Rocket, Smartphone, Timer, User } from 'lucide-react'
import { HELP } from '@/components/site/help'
import { HelpSections } from '@/components/site/HelpSections'
import { PageShell } from '@/components/site/PageShell'
import { PageHero, SECONDARY } from '@/components/site/ui'
import { pageMeta } from '@/lib/site'

export const metadata = pageMeta({
  title: 'Help',
  description: 'Answers about habits, streaks, badges, the focus timer, the journal and your account in Habitos.',
  path: '/help',
  shareTitle: 'Help with Habitos',
})

const ICONS = { start: Rocket, habits: CheckSquare, phone: Smartphone, streaks: Flame, focus: Timer, journal: BookOpen, account: User }

export default function HelpPage() {
  return (
    <PageShell
      sections={[{ title: 'Topics', items: HELP.map((t) => {
        const Icon = ICONS[t.id as keyof typeof ICONS]
        return { id: t.id, label: t.title, icon: <Icon className="hidden lg:block" aria-hidden /> }
      }) }]}
    >
      <PageHero title="What do you need help with?">
        <p>Type a word, or open a question below.</p>
      </PageHero>
      <HelpSections />
      <section className="rounded-2xl border border-border bg-surface p-6 sm:flex sm:items-center sm:justify-between sm:gap-6">
        <div>
          <h2 className="text-lg font-bold">Your question is not here?</h2>
          <p className="mt-1 text-foreground/70">Write to us. We answer within 24 to 48 hours.</p>
        </div>
        <Link href="/contact?reason=support" className={`${SECONDARY} mt-4 shrink-0 px-5 py-2.5 sm:mt-0`}>Ask a question</Link>
      </section>
    </PageShell>
  )
}
