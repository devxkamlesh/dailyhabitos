import Link from 'next/link'
import { Clock, HelpCircle, Mail } from 'lucide-react'
import { ContactForm } from '@/components/site/ContactForm'
import { CARD, IconTile, Page, PageHero, TEXT_LINK } from '@/components/site/ui'
import { pageMeta } from '@/lib/site'

export const metadata = pageMeta({
  title: 'Contact',
  description: 'Ask a question, report a problem or suggest an idea for Habitos. We answer within 24 to 48 hours.',
  path: '/contact',
  shareTitle: 'Write to Habitos',
})

const INFO = [
  { icon: Mail, tone: 'blue', title: 'By email', body: <a href="mailto:hello@dailyhabitos.online" className={`${TEXT_LINK} [overflow-wrap:anywhere]`}>hello@dailyhabitos.online</a> },
  { icon: Clock, tone: 'orange', title: 'When you will hear back', body: 'Within 24 to 48 hours. Weekends can take a little longer.' },
  { icon: HelpCircle, tone: 'green', title: 'Quicker still', body: <>Most questions are answered on the <Link href="/help" className={TEXT_LINK}>help page</Link>.</> },
] as const

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const { reason } = await searchParams
  return (
    <Page>
      <PageHero title="Write to the person who builds it" tone="morning">
        <p>Questions, problems, half-formed ideas. Every message is read.</p>
      </PageHero>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <div className={`${CARD} p-5 md:p-8`}><ContactForm initialReason={reason} /></div>
        <ul className="grid content-start gap-4 sm:grid-cols-3 lg:grid-cols-1">
          {INFO.map((i) => (
            <li key={i.title} className={`${CARD} p-5`}>
              <IconTile icon={i.icon} tone={i.tone} size="sm" />
              <h2 className="mt-3 font-semibold">{i.title}</h2>
              <p className="mt-1 text-[15px] leading-relaxed text-foreground/70">{i.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </Page>
  )
}
