import {
  Bell, CheckCircle2, Clock, Cpu, Database, Globe, HardDrive, KeyRound, LogIn, Mail, Smartphone, Table2, Timer, TriangleAlert, Zap, type LucideIcon,
} from 'lucide-react'
import { CheckAgain } from '@/components/admin/CheckAgain'
import { History } from '@/components/admin/History'
import { CARD, Section, Tag, type Tone } from '@/components/admin/parts'
import { TestEmail } from '@/components/admin/TestEmail'
import { checkHealth, type Check } from '@/lib/admin/health'
import { latestActions } from '@/lib/admin/log'
import { adminPage } from '@/lib/admin/page'
import { timeIn } from '@/lib/admin/words'
import { APP_VERSION } from '@/lib/app-version'
import { plural } from '@/lib/habits/words'

export const metadata = { title: 'System health' }

const STATES: Record<Check['state'], { tone: Tone; word: string; patch: string }> = {
  good: { tone: 'green', word: 'Works', patch: 'bg-accent-success/10 text-accent-success' },
  off: { tone: 'plain', word: 'Off', patch: 'bg-foreground/5 text-foreground-muted' },
  bad: { tone: 'red', word: 'Needs you', patch: 'bg-accent-error/10 text-accent-error' },
}
const ICONS: Record<string, LucideIcon> = {
  Database, 'Database tables': Table2, 'Timed work': Timer, Secrets: KeyRound, 'Address of the website': Globe,
  Email: Mail, 'Phone notifications': Smartphone, 'Login with Google': LogIn, Reminders: Bell,
}
const PARTS = [
  { part: 'app', title: 'The app', text: 'Without these, Habitos does not work.' },
  { part: 'people', title: 'Reaching people', text: 'How emails, reminders and logins get through.' },
] as const

function howLong(seconds: number): [number, string] {
  const [value, unit] = seconds < 3600 ? [seconds / 60, 'minute'] : seconds < 172_800 ? [seconds / 3600, 'hour'] : [seconds / 86_400, 'day']
  return [Math.floor(value), value < 2 ? unit : `${unit}s`]
}

export default async function HealthPage() {
  const { user } = await adminPage('health')
  const [{ checks, database }, actions] = await Promise.all([checkHealth(), latestActions(50).catch(() => [])])
  const bad = checks.filter((check) => check.state === 'bad')
  const off = checks.filter((check) => check.state === 'off')
  const [ran, unit] = howLong(process.uptime())

  return (
    <>
      <section className={`relative overflow-hidden rounded-2xl border bg-gradient-to-r p-5 sm:p-6 ${bad.length ? 'border-accent-error/30 from-accent-error/15 to-transparent' : 'border-accent-success/30 from-accent-success/15 to-transparent'}`}>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${STATES[bad.length ? 'bad' : 'good'].patch}`}>
            {bad.length ? <TriangleAlert className="h-7 w-7" aria-hidden /> : <CheckCircle2 className="h-7 w-7" aria-hidden />}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-sm font-medium text-foreground-muted">System health</h1>
            <p className="text-2xl font-bold text-foreground">{bad.length ? `${plural(bad.length, 'thing')} ${bad.length === 1 ? 'needs' : 'need'} you` : 'Everything works'}</p>
            <p className="mt-0.5 text-sm text-foreground-muted">
              {plural(checks.length, 'check')} at {timeIn(new Date().toISOString(), user.timeZone)}{off.length > 0 && `, ${off.length} turned off`}. Version {APP_VERSION}.
            </p>
          </div>
          <CheckAgain />
        </div>
        {bad.length > 0 && (
          <ul className="mt-5 space-y-2">
            {bad.map((check) => (
              <li key={check.name} className="rounded-xl border border-accent-error/20 bg-card p-3.5 text-sm text-foreground-muted [overflow-wrap:anywhere]">
                <strong className="font-semibold text-foreground">{check.name}</strong> {check.text}
              </li>
            ))}
          </ul>
        )}
      </section>

      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Number icon={Zap} label="Database answers in" value={database ? String(database.took) : '–'} unit={database ? 'ms' : ''} />
        <Number icon={HardDrive} label="Data stored" value={database ? database.megabytes.toLocaleString('en-US', { maximumFractionDigits: database.megabytes < 100 ? 1 : 0 }) : '–'} unit={database ? 'MB' : ''} />
        <Number icon={Clock} label="Running for" value={ran ? String(ran) : '<1'} unit={unit} />
        <Number icon={Cpu} label="Memory in use" value={String(Math.round(process.memoryUsage().rss / 1_048_576))} unit="MB" />
      </dl>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {PARTS.map(({ part, title, text }) => (
          <Section key={part} title={title} text={text}>
            <ul className="divide-y divide-border">
              {checks.filter((check) => check.part === part).map((check) => (
                <Row key={check.name} check={check}>
                  {check.name === 'Email' && check.state === 'good' && <TestEmail to={user.email} />}
                </Row>
              ))}
            </ul>
          </Section>
        ))}
      </div>

      <Section title="What admins did" text="The last 50 things. Nobody can change this list.">
        {actions.length ? <History entries={actions} timeZone={user.timeZone} /> : <p className="text-sm text-foreground-muted">Nothing yet.</p>}
      </Section>
    </>
  )
}

function Number({ icon: Icon, label, value, unit }: { icon: LucideIcon; label: string; value: string; unit: string }) {
  return (
    <div className={`${CARD} p-4`}>
      <dt className="flex items-center justify-between gap-2 text-xs font-medium text-foreground-muted">
        {label}<span className="rounded-lg bg-primary/10 p-1.5"><Icon className="h-3.5 w-3.5 text-primary" aria-hidden /></span>
      </dt>
      <dd className="mt-1 text-2xl font-bold tabular-nums text-foreground">{value} <span className="text-sm font-normal text-foreground-muted">{unit}</span></dd>
    </div>
  )
}

function Row({ check, children }: { check: Check; children?: React.ReactNode }) {
  const Icon = ICONS[check.name] ?? CheckCircle2
  const { tone, word, patch } = STATES[check.state]
  return (
    <li className="flex gap-3.5 py-4 first:pt-0 last:pb-0">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${patch}`}><Icon className="h-5 w-5" aria-hidden /></span>
      <div className="min-w-0 flex-1 text-sm">
        <div className="flex items-start justify-between gap-3">
          <p className="pt-0.5 font-medium text-foreground">{check.name}</p>
          <Tag tone={tone}>{word}</Tag>
        </div>
        <p className="mt-0.5 text-foreground-muted [overflow-wrap:anywhere]">{check.text}</p>
        {children}
      </div>
    </li>
  )
}
