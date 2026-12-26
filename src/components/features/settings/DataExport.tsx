import { Download } from 'lucide-react'
import { SettingBlock } from './SettingBlock'

const FILES = [
  { href: '/api/settings/export?file=ticks', label: 'Habits (CSV)', text: 'Every tick, for Excel or Google Sheets' },
  { href: '/api/settings/export?file=journal', label: 'Journal (CSV)', text: 'Every entry, for Excel or Google Sheets' },
  { href: '/api/settings/export', label: 'Everything (JSON)', text: 'Every single thing we store about you' },
]

export function DataExport() {
  return (
    <SettingBlock icon={Download} tone="green" title="Download my data" text="It is yours. Take a copy whenever you like.">
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
        {FILES.map(({ href, label, text }) => (
          <li key={href} className="relative flex items-center gap-4 p-4 transition-colors hover:bg-foreground/[0.04]">
            <div className="min-w-0 flex-1">
              {/* The whole row can be tapped. */}
              <a href={href} download className="text-sm font-medium text-foreground after:absolute after:inset-0 focus:outline-none focus-visible:underline">{label}</a>
              <p className="text-sm text-foreground-muted">{text}</p>
            </div>
            <Download className="h-5 w-5 shrink-0 text-primary" aria-hidden />
          </li>
        ))}
      </ul>
    </SettingBlock>
  )
}
