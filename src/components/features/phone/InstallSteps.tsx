'use client'

import { Download } from 'lucide-react'
import { MAIN_BUTTON } from '@/components/features/settings/SettingBlock'
import { install, usePhone, type Phone } from '@/lib/phone'

const STEPS: Record<Phone['kind'], string[]> = {
  iphone: [
    'Open Habitos in Safari.',
    'Tap the Share button, the square with an arrow up. If you do not see it, tap the three dots first.',
    'Choose “Add to Home Screen”, then “Add”.',
    'Open Habitos from your home screen and log in once more.',
  ],
  android: [
    'Tap the three dots at the top of Chrome.',
    'Choose “Add to Home screen”, then “Install”.',
    'Open Habitos from your home screen.',
  ],
  computer: [
    'In Chrome or Edge, click the install icon at the right end of the address bar.',
    'In Safari on a Mac, choose File, then “Add to Dock”.',
  ],
}

/** A button where the browser has one, and the steps by hand everywhere else. */
export function InstallSteps() {
  const { kind, canAsk } = usePhone()
  if (canAsk) {
    return (
      <button type="button" onClick={install} className={MAIN_BUTTON}>
        <Download className="h-4 w-4" aria-hidden /> {kind === 'computer' ? 'Install Habitos' : 'Add to home screen'}
      </button>
    )
  }
  return (
    <ol className="space-y-3">
      {STEPS[kind].map((step, i) => (
        <li key={step} className="flex gap-3 text-sm text-foreground">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{i + 1}</span>
          <span className="pt-0.5">{step}</span>
        </li>
      ))}
    </ol>
  )
}
