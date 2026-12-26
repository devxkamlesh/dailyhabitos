'use client'

import { Bell, BellOff, Moon, Smartphone } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { InstallSteps } from '@/components/features/phone/InstallSteps'
import { ReminderSwitch } from '@/components/features/phone/ReminderSwitch'
import { useHabits } from '@/components/providers/HabitsProvider'
import { usePhone } from '@/lib/phone'
import type { QuietHours } from '@/lib/reminders/times'
import { INPUT, MAIN_BUTTON, PLAIN_BUTTON, SettingBlock, Status } from './SettingBlock'

export interface ReminderSettings { reminders: boolean; quiet: QuietHours | null }

interface PhoneSettingsProps extends ReminderSettings {
  saving: boolean
  onUpdate: (changes: Partial<ReminderSettings>) => void
}

export function PhoneSettings({ reminders, quiet, saving, onUpdate }: PhoneSettingsProps) {
  const phone = usePhone()
  const { habits } = useHabits()
  const [hours, setHours] = useState<QuietHours>(quiet ?? { from: '22:00', until: '07:00' })
  const withTimes = habits.filter((habit) => habit.reminders.length)

  return (
    <>
      <SettingBlock
        icon={Smartphone} tone="blue" title={phone.kind === 'computer' ? 'As an app' : 'On your home screen'}
        text={phone.installed ? 'Done. You have opened Habitos as an app.' : 'It opens like any other app, and works without internet.'}
      >
        {!phone.installed && <InstallSteps />}
      </SettingBlock>

      <SettingBlock
        icon={Bell} tone="green" title="Reminders on this device"
        text={phone.reminders === 'on' ? 'This device shows your reminders until you log out.' : 'Each phone, tablet or computer has its own switch.'}
      >
        <ReminderSwitch />
        <p className="text-sm text-foreground-muted">
          {withTimes.length
            ? <>Set for {withTimes.map((habit) => `${habit.name} (${habit.reminders.join(', ')})`).join(', ')}. Change the times in <Link href="/habits" className="text-primary underline underline-offset-4">your habits</Link>.</>
            : <>No habit has a time yet. Open <Link href="/habits" className="text-primary underline underline-offset-4">your habits</Link>, edit one and add a time.</>}
        </p>
      </SettingBlock>

      <SettingBlock icon={Moon} tone="cyan" title={<>Quiet hours {quiet && <Status good>{quiet.from} to {quiet.until}</Status>}</>} text="No reminders between these times, on any device.">
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            onUpdate({ quiet: hours })
          }}
        >
          {([['From', 'from'], ['Until', 'until']] as const).map(([label, key]) => (
            <label key={key} className="block w-32 space-y-2">
              <span className="text-sm font-medium text-foreground">{label}</span>
              <input type="time" required value={hours[key]} onChange={(event) => setHours({ ...hours, [key]: event.target.value })} className={INPUT} />
            </label>
          ))}
          <button className={MAIN_BUTTON} disabled={saving || (quiet?.from === hours.from && quiet.until === hours.until) || hours.from === hours.until}>
            {quiet ? 'Save' : 'Turn on'}
          </button>
          {quiet && <button type="button" className={PLAIN_BUTTON} disabled={saving} onClick={() => onUpdate({ quiet: null })}>Turn off</button>}
        </form>
      </SettingBlock>

      <SettingBlock
        icon={BellOff} tone="amber" title={<>All reminders {!reminders && <Status good={false}>Stopped</Status>}</>}
        text={reminders ? 'Stop them all for a while, for example on holiday. The times are kept.' : 'Stopped on every device. The times are kept.'}
        action={
          <button type="button" className={PLAIN_BUTTON} disabled={saving} onClick={() => onUpdate({ reminders: !reminders })}>
            {reminders ? 'Stop all reminders' : 'Start them again'}
          </button>
        }
      />
    </>
  )
}
