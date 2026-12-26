import Link from 'next/link'
import { Activity, ArrowRight, CheckCircle2, Mail, MessageSquare, TriangleAlert, Users, type LucideIcon } from 'lucide-react'
import { CARD, PageHead, Section } from '@/components/admin/parts'
import { Columns } from '@/components/features/insights/bars'
import { checkHealth } from '@/lib/admin/health'
import { loadOverview } from '@/lib/admin/overview'
import { adminPage } from '@/lib/admin/page'
import { may, type Area } from '@/lib/admin/roles'
import { plural, shortDay } from '@/lib/habits/words'

export const metadata = { title: 'Overview' }

/** The top of the scale: an even number, so the middle is a whole one. */
const roundUp = (value: number) => [2, 4, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find((top) => top >= value) ?? Math.ceil(value / 10_000) * 10_000

export default async function OverviewPage() {
  const { admin, user } = await adminPage('overview')
  const mayOpen = (area: Area) => may(admin.role, area)
  const [numbers, health] = await Promise.all([loadOverview(user.timeZone), mayOpen('health') ? checkHealth() : null])
  const bad = (health?.checks ?? []).filter((check) => check.state === 'bad')
  const top = roundUp(Math.max(...numbers.days.map((day) => day.count)))
  const joined = numbers.days.reduce((sum, day) => sum + day.count, 0)

  return (
    <>
      <PageHead title="Overview" text={`Hello ${user.fullName.split(' ')[0]}.`} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={Users} label="People" value={numbers.people} text={`${numbers.newThisWeek.toLocaleString('en-US')} new this week`} href={mayOpen('users') && '/admin/users'} />
        <Stat icon={Activity} label="Active" value={numbers.active} text="in the last 7 days" />
        <Stat icon={MessageSquare} label="Messages" value={numbers.open} text="waiting for an answer" href={mayOpen('messages') && '/admin/messages'} />
        <Stat icon={Mail} label="Newsletter" value={numbers.members} text="said yes" href={mayOpen('newsletter') && '/admin/newsletter'} />
      </div>

      {(mayOpen('messages') || mayOpen('health')) && (
        <Section title="Needs you">
          {!bad.length && !numbers.open ? (
            <p className="flex items-center gap-2 text-sm text-foreground"><CheckCircle2 className="h-5 w-5 text-accent-success" aria-hidden />Nothing right now.</p>
          ) : (
            <ul className="space-y-2">
              {bad.map((check) => <Todo key={check.name} href="/admin/health" icon={TriangleAlert} title={check.name}>{check.text}</Todo>)}
              {numbers.open > 0 && mayOpen('messages') && (
                <Todo href="/admin/messages" icon={MessageSquare} title={plural(numbers.open, 'message')}>{numbers.open === 1 ? 'waits' : 'wait'} for an answer.</Todo>
              )}
            </ul>
          )}
        </Section>
      )}

      <Section title="New accounts" text={`${joined.toLocaleString('en-US')} in the last 30 days`}>
        <Columns
          label="New accounts for each day" lines={[top.toLocaleString('en-US'), (top / 2).toLocaleString('en-US'), '0']}
          bars={numbers.days.map(({ day, count }) => ({
            key: day, label: shortDay(day).split(', ')[1], share: (count / top) * 100, value: String(count), text: `${shortDay(day)}: ${plural(count, 'new account')}`,
          }))}
        />
      </Section>
    </>
  )
}

function Stat({ icon: Icon, label, value, text, href }: { icon: LucideIcon; label: string; value: number; text: string; href?: string | false }) {
  const inside = (
    <>
      <span className="flex items-center justify-between">
        <span className="text-xs font-medium text-foreground-muted">{label}</span>
        <span className="rounded-lg bg-primary/10 p-1.5"><Icon className="h-3.5 w-3.5 text-primary" aria-hidden /></span>
      </span>
      <span className="mt-1 block text-2xl font-bold tabular-nums text-foreground">{value.toLocaleString('en-US')}</span>
      <span className="text-xs text-foreground-muted">{text}</span>
    </>
  )
  const style = `${CARD} block p-4`
  return href
    ? <Link href={href} className={`${style} transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`}>{inside}</Link>
    : <div className={style}>{inside}</div>
}

function Todo({ href, icon: Icon, title, children }: { href: string; icon: LucideIcon; title: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 rounded-xl border border-border bg-surface/50 p-4 text-sm transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        <Icon className="h-5 w-5 shrink-0 text-accent-warning" aria-hidden />
        <span className="min-w-0 flex-1"><strong className="font-semibold text-foreground">{title}</strong> <span className="text-foreground-muted">{children}</span></span>
        <ArrowRight className="h-4 w-4 shrink-0 text-foreground-muted" aria-hidden />
      </Link>
    </li>
  )
}
