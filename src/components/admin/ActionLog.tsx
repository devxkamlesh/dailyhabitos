import Link from 'next/link'
import type { LogEntry } from '@/lib/admin/log'
import { momentIn } from '@/lib/admin/words'

const details = (detail: Record<string, unknown>) => Object.entries(detail).map(([name, value]) => `${name}: ${value}`).join(', ')

export function ActionLog({ entries, timeZone }: { entries: LogEntry[]; timeZone: string }) {
  return (
    <ol className="divide-y divide-border text-sm">
      {entries.map((entry) => (
        <li key={entry.id} className="flex flex-col gap-x-4 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:justify-between">
          <span className="min-w-0 text-foreground [overflow-wrap:anywhere]">
            {entry.action}
            {entry.about && <>: {entry.href ? <Link href={entry.href} className="underline decoration-foreground/30 underline-offset-4 hover:text-primary">{entry.about}</Link> : entry.about}</>}
            {details(entry.detail) && <span className="text-foreground-muted"> ({details(entry.detail)})</span>}
          </span>
          <span className="shrink-0 text-foreground-muted">{entry.admin ?? 'A former admin'}, {momentIn(entry.at, timeZone)}</span>
        </li>
      ))}
    </ol>
  )
}
