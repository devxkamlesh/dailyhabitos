'use client'

import { Globe, ChevronDown } from 'lucide-react'

interface TimezoneSettingsProps {
  timezone: string
  onUpdate: (timezone: string) => void
  saving: boolean
}

const TIMEZONES = [
  { value: 'UTC', label: 'UTC', region: 'Coordinated Universal Time' },
  { value: 'America/New_York', label: 'Eastern', region: 'US & Canada' },
  { value: 'America/Chicago', label: 'Central', region: 'US & Canada' },
  { value: 'America/Denver', label: 'Mountain', region: 'US & Canada' },
  { value: 'America/Los_Angeles', label: 'Pacific', region: 'US & Canada' },
  { value: 'Europe/London', label: 'London', region: 'GMT' },
  { value: 'Europe/Paris', label: 'Paris', region: 'CET' },
  { value: 'Europe/Berlin', label: 'Berlin', region: 'CET' },
  { value: 'Asia/Tokyo', label: 'Tokyo', region: 'JST' },
  { value: 'Asia/Shanghai', label: 'Shanghai', region: 'CST' },
  { value: 'Asia/Kolkata', label: 'India', region: 'IST' },
  { value: 'Asia/Dubai', label: 'Dubai', region: 'GST' },
  { value: 'Australia/Sydney', label: 'Sydney', region: 'AEST' },
]

export function TimezoneSettings({ timezone, onUpdate, saving }: TimezoneSettingsProps) {
  const currentTz = TIMEZONES.find(tz => tz.value === timezone) || TIMEZONES[0]

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10">
          <Globe className="h-5 w-5 text-blue-500" />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-medium text-foreground">Timezone</h3>
          <p className="text-xs text-foreground-muted mt-0.5">Set your local timezone for accurate habit tracking</p>
        </div>
      </div>

      <div className="relative">
        <select
          value={timezone}
          onChange={(e) => onUpdate(e.target.value)}
          disabled={saving}
          className="w-full appearance-none rounded-xl border border-border bg-surface px-4 py-3 pr-10 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50 cursor-pointer"
        >
          {TIMEZONES.map((tz) => (
            <option key={tz.value} value={tz.value}>
              {tz.label} ({tz.region})
            </option>
          ))}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-foreground-muted pointer-events-none" />
      </div>

      <p className="text-xs text-foreground-muted">
        Current: {currentTz.label} ({currentTz.region})
      </p>
    </div>
  )
}
