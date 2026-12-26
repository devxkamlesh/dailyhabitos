import { Check, Palette } from 'lucide-react'
import { SettingBlock } from './SettingBlock'

type Theme = 'light' | 'dark' | 'system'

const THEMES: { id: Theme; label: string; text: string }[] = [
  { id: 'light', label: 'Light', text: 'Bright and clean' },
  { id: 'dark', label: 'Dark', text: 'Easy on the eyes' },
  { id: 'system', label: 'System', text: 'Like this device' },
]

export function ThemeSettings({ theme, saving, onUpdate }: { theme: Theme; saving: boolean; onUpdate: (theme: Theme) => void }) {
  return (
    <SettingBlock icon={Palette} tone="blue" title="Theme" text="How Habitos looks, on every device you use.">
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {THEMES.map(({ id, label, text }) => {
          const chosen = theme === id
          return (
            <button
              key={id} type="button" aria-pressed={chosen} disabled={saving} onClick={() => onUpdate(id)}
              className={`rounded-xl border-2 p-1.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-card sm:p-2 ${chosen ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}
            >
              <span className="relative block h-20 overflow-hidden rounded-lg sm:h-28" aria-hidden>
                <Sketch dark={id === 'dark'} />
                {id === 'system' && <span className="absolute inset-0 [clip-path:polygon(100%_0,100%_100%,0_100%)]"><Sketch dark /></span>}
                {chosen && <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-white"><Check size={14} strokeWidth={3} /></span>}
              </span>
              <span className="mt-2 block px-1 text-sm font-medium text-foreground">{label}</span>
              <span className="block px-1 pb-1 text-xs text-foreground-muted">{text}</span>
            </button>
          )
        })}
      </div>
    </SettingBlock>
  )
}

/** The app in a few lines: a page, a card, and three habits of which two are done. */
function Sketch({ dark }: { dark: boolean }) {
  const line = dark ? 'bg-white/25' : 'bg-black/15'
  return (
    <span className={`flex h-full w-full flex-col justify-center gap-1.5 px-3 sm:gap-2 sm:px-4 ${dark ? 'bg-[#111113]' : 'bg-[#eef0f3]'}`}>
      {[true, true, false].map((done, i) => (
        <span key={i} className={`flex h-4 items-center gap-1.5 rounded px-1.5 sm:h-6 sm:rounded-md sm:px-2 ${dark ? 'bg-[#242427]' : 'bg-white shadow-sm'}`}>
          <i className={`h-2 w-2 shrink-0 rounded-full sm:h-3 sm:w-3 ${done ? 'bg-[#0a84ff]' : line}`} />
          <i className={`h-1 rounded-full sm:h-1.5 ${line} ${['w-3/5', 'w-2/5', 'w-1/2'][i]}`} />
        </span>
      ))}
    </span>
  )
}
