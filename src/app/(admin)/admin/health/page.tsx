import { CheckCircle2, CircleSlash, TriangleAlert } from 'lucide-react'
import { ActionLog } from '@/components/admin/ActionLog'
import { PageHead, Section } from '@/components/admin/parts'
import { TestEmail } from '@/components/admin/TestEmail'
import { checkHealth, type Check } from '@/lib/admin/health'
import { latestActions } from '@/lib/admin/log'
import { adminPage } from '@/lib/admin/page'
import { APP_VERSION } from '@/lib/app-version'

export const metadata = { title: 'System health' }

const STATES: Record<Check['state'], { icon: typeof CheckCircle2; color: string; word: string }> = {
  good: { icon: CheckCircle2, color: 'text-accent-success', word: 'Works' },
  off: { icon: CircleSlash, color: 'text-foreground-muted', word: 'Off' },
  bad: { icon: TriangleAlert, color: 'text-accent-error', word: 'Needs you' },
}

export default async function HealthPage() {
  const { user } = await adminPage('health')
  const [checks, actions] = await Promise.all([checkHealth(), latestActions(50).catch(() => [])])
  const bad = checks.filter((check) => check.state === 'bad').length
  const hours = Math.floor(process.uptime() / 3600)

  return (
    <>
      <PageHead
        title="System health"
        text={`${bad ? `${bad} of ${checks.length} need you.` : 'Everything works.'} Version ${APP_VERSION}, running for ${hours < 1 ? 'less than an hour' : hours < 48 ? `${hours} hours` : `${Math.floor(hours / 24)} days`}.`}
      />
      <Section title="Checks">
        <ul className="divide-y divide-border">
          {checks.map((check) => {
            const { icon: Icon, color, word } = STATES[check.state]
            return (
              <li key={check.name} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${color}`} aria-hidden />
                <div className="min-w-0 text-sm">
                  <p className="font-medium text-foreground">{check.name}<span className="sr-only">: {word}</span></p>
                  <p className="text-foreground-muted [overflow-wrap:anywhere]">{check.text}</p>
                </div>
              </li>
            )
          })}
        </ul>
      </Section>
      <Section title="Test email" text={`Sends one to ${user.email}.`}><TestEmail /></Section>
      <Section title="What admins did" text="The last 50 things. This list cannot be changed.">
        {actions.length ? <ActionLog entries={actions} timeZone={user.timeZone} /> : <p className="text-sm text-foreground-muted">Nothing yet.</p>}
      </Section>
    </>
  )
}
