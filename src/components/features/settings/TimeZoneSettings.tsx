'use client'

import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, Globe } from 'lucide-react'
import { browserTimeZone, cityOf, sameClock, zonesByRegion } from '@/lib/time-zones'
import { INPUT, SettingBlock } from './SettingBlock'

export function TimeZoneSettings({ timeZone, saving, onChange }: { timeZone: string; saving: boolean; onChange: (timeZone: string) => void }) {
  // Read after the page is shown: the server does not know the time or zone of this device, nor which zones it knows.
  const [here, setHere] = useState<{ now: Date; zone?: string }>()
  useEffect(() => {
    const tick = () => setHere({ now: new Date(), zone: browserTimeZone() })
    tick()
    const timer = setInterval(tick, 30_000)
    return () => clearInterval(timer)
  }, [])

  const ready = here !== undefined
  const regions = useMemo(() => (ready ? zonesByRegion(timeZone) : []), [ready, timeZone])

  const time = here?.now.toLocaleString('en-GB', { timeZone, weekday: 'long', hour: 'numeric', minute: '2-digit' })
  const suggestion = here?.zone && !sameClock(here.zone, timeZone, here.now) ? here.zone : null

  return (
    <SettingBlock icon={Globe} tone="blue" title="Time zone" text="Decides when your day starts and ends, and when reminders arrive.">
      <div className="relative">
        <select
          aria-label="Time zone"
          value={timeZone}
          disabled={saving}
          onChange={(event) => onChange(event.target.value)}
          className={`${INPUT} cursor-pointer appearance-none pr-10`}
        >
          {!ready && <option value={timeZone}>{cityOf(timeZone)}</option>}
          {regions.map(([region, zones]) => (
            <optgroup key={region} label={region}>
              {zones.map((zone) => <option key={zone} value={zone}>{cityOf(zone)}</option>)}
            </optgroup>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-foreground-muted" aria-hidden="true" />
      </div>
      <p className="min-h-5 text-sm text-foreground-muted">
        {time && <>It is {time} there.</>}
        {suggestion && (
          <>
            {' '}This device is set to {cityOf(suggestion)}.{' '}
            <button type="button" disabled={saving} onClick={() => onChange(suggestion)} className="font-medium text-primary hover:underline">
              Use that
            </button>
          </>
        )}
      </p>
    </SettingBlock>
  )
}
