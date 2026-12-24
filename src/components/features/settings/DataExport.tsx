import { Download } from 'lucide-react'
import { PLAIN_BUTTON, SettingBlock } from './SettingBlock'

const FILES = [
  { href: '/api/settings/export', label: 'Everything (JSON)' },
  { href: '/api/settings/export?file=ticks', label: 'Habits (CSV)' },
  { href: '/api/settings/export?file=journal', label: 'Journal (CSV)' },
]

export function DataExport() {
  return (
    <SettingBlock icon={Download} tone="green" title="Download my data" text="CSV files open in Excel and Google Sheets. The JSON file has every single thing we store about you.">
      <div className="flex flex-wrap gap-3">
        {FILES.map(({ href, label }) => <a key={href} href={href} download className={PLAIN_BUTTON}>{label}</a>)}
      </div>
    </SettingBlock>
  )
}
