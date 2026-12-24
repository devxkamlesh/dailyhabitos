import { Award, BookOpen, Check, Cloud, Droplets, Dumbbell, Frown, Heart, Lock, Meh, Minus, Plus, Smile, Sun } from 'lucide-react'
import { STREAK_BADGES } from '@/lib/badges'

/** Small still pictures of the app for the feature pages. Drawn, not screenshots, so they follow the theme. */

const PANEL = 'rounded-2xl border border-border-hover bg-background p-4 shadow-xl shadow-black/5 sm:p-5'

export function HabitsVisual() {
  return (
    <div aria-hidden className="space-y-3">
      <div className={`${PANEL} flex items-center gap-3`}>
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-success/10 text-accent-success"><Dumbbell size={20} /></span>
        <span className="flex-1 font-medium text-foreground/60 line-through">Ten push-ups</span>
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-success text-white"><Check size={16} strokeWidth={3} /></span>
      </div>
      <div className={PANEL}>
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-cyan/15 text-accent-cyan"><Droplets size={20} /></span>
          <span className="flex-1 font-medium">Drink water</span>
          <span className="flex items-center gap-2">
            <i className="rounded-lg border border-border-hover p-1.5"><Minus size={14} /></i>
            <span className="text-sm tabular-nums">6/8</span>
            <i className="rounded-lg border border-border-hover p-1.5"><Plus size={14} /></i>
          </span>
        </div>
        <div className="mt-4 h-1.5 rounded-full bg-foreground/10"><div className="h-full w-3/4 rounded-full bg-accent-cyan" /></div>
      </div>
    </div>
  )
}

const ROWS = [
  { name: 'Push-ups', cells: '11111011111111' },
  { name: 'Read', cells: '11111..11101..' },
  { name: 'Water', cells: '11011111111111' },
  { name: 'Guitar', cells: '.....11.....11' },
]
export function MonthVisual() {
  return (
    <div aria-hidden className={PANEL}>
      <div className="space-y-2">
        {ROWS.map((r) => (
          <div key={r.name} className="grid grid-cols-[4rem_repeat(14,minmax(0,1fr))] items-center gap-1 text-xs">
            <span className="font-medium">{r.name}</span>
            {[...r.cells].map((c, i) => (
              <i key={i} className={`flex aspect-square items-center justify-center rounded-[4px] ${c === '1' ? 'bg-accent-success' : c === '0' ? 'bg-foreground/10' : ''}`}>
                {c === '.' && <i className="h-1 w-1 rounded-full bg-foreground/30" />}
              </i>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export function FocusVisual() {
  const ring = 2 * Math.PI * 54
  return (
    <div aria-hidden className={`${PANEL} flex flex-col items-center`}>
      <div className="relative w-40">
        <svg viewBox="0 0 120 120" className="-rotate-90">
          <circle cx="60" cy="60" r="54" fill="none" stroke="var(--foreground)" strokeWidth="6" opacity="0.08" />
          <circle cx="60" cy="60" r="54" fill="none" stroke="var(--primary)" strokeWidth="6" strokeLinecap="round" strokeDasharray={ring} strokeDashoffset={ring * 0.34} />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-mono text-3xl font-bold tabular-nums">16:30</span>
      </div>
      <div className="mt-4 flex gap-2 text-xs font-medium">
        {[15, 25, 45, 60].map((m) => (
          <span key={m} className={`rounded-lg border px-2.5 py-1.5 ${m === 25 ? 'border-primary bg-primary/10' : 'border-border-hover text-foreground/65'}`}>{m} min</span>
        ))}
      </div>
    </div>
  )
}

export function JournalVisual() {
  const moods = [Sun, Smile, Meh, Cloud, Frown]
  const tones = ['text-accent-success', 'text-primary', 'text-accent-warning', 'text-orange-500', 'text-accent-error']
  return (
    <div aria-hidden className={PANEL}>
      <div className="flex justify-between gap-2">
        {moods.map((Mood, i) => (
          <span key={i} className={`flex flex-1 justify-center rounded-xl border py-2.5 ${i === 1 ? 'border-primary bg-primary/10' : 'border-border-hover'}`}>
            <Mood size={20} className={tones[i]} />
          </span>
        ))}
      </div>
      <p className="mt-4 flex items-center gap-2 text-xs font-medium"><BookOpen size={14} className="text-primary" />How was your day?</p>
      <p className="mt-1 text-sm leading-relaxed text-foreground/70">Long day, short walk. The walk was the good part.</p>
      <p className="mt-4 flex items-center gap-2 text-xs font-medium"><Heart size={14} className="text-accent-pink" />What are you grateful for?</p>
      <p className="mt-1 text-sm leading-relaxed text-foreground/70">Soup from next door.</p>
    </div>
  )
}

const WEEK = [92, 88, 95, 90, 71, 64, 80]
export function InsightsVisual() {
  return (
    <div aria-hidden className={PANEL}>
      <p className="text-xs font-medium">Days kept, by weekday</p>
      <div className="mt-4 flex h-32 items-end gap-2">
        {WEEK.map((v, i) => (
          <span key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5 text-[11px] text-foreground/65">
            <span className="tabular-nums">{v}%</span>
            <i className={`block w-full max-w-7 rounded-t ${v === 64 ? 'bg-accent-warning' : 'bg-primary'}`} style={{ height: `${v * 0.7}%` }} />
            {'MTWTFSS'[i]}
          </span>
        ))}
      </div>
    </div>
  )
}

export function BadgesVisual() {
  return (
    <div aria-hidden className="grid grid-cols-3 gap-2 sm:gap-3">
      {STREAK_BADGES.map((b, i) => (
        <div key={b.days} className={`rounded-2xl border p-3 text-center ${i < 3 ? 'border-accent-success/40 bg-background' : 'border-border-hover bg-background/60'}`}>
          {i < 3 ? <Award className="mx-auto h-7 w-7 text-accent-success" /> : <Lock className="mx-auto h-7 w-7 text-foreground/40" />}
          <p className="mt-2 text-xl font-bold leading-none tabular-nums">{b.days}</p>
          <p className="mt-1 text-xs text-foreground/65">days</p>
        </div>
      ))}
    </div>
  )
}
