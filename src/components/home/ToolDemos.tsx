'use client'

import { useEffect, useState } from 'react'
import { Award, BookOpen, Clock, Cloud, Flame, Frown, Heart, Lock, Meh, Pause, Play, RotateCcw, Smile, Sun } from 'lucide-react'
import { badgesFor } from '@/lib/badges'
import { useDemo } from './DemoContext'

const FOCUS_CHOICES = [15, 25, 45, 60]
const RING = 2 * Math.PI * 130

const MOODS = [
  { label: 'Great', icon: Sun, color: 'text-accent-success' },
  { label: 'Good', icon: Smile, color: 'text-primary' },
  { label: 'Okay', icon: Meh, color: 'text-accent-warning' },
  { label: 'Bad', icon: Cloud, color: 'text-orange-500' },
  { label: 'Terrible', icon: Frown, color: 'text-accent-error' },
]

const chip = (selected: boolean) =>
  `rounded-xl border text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
    selected ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-surface text-foreground/70 hover:border-primary/30 hover:text-foreground'
  }`

export function FocusDemo() {
  const { addFocus } = useDemo()
  const [minutes, setMinutes] = useState(25)
  const [left, setLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!running) return
    // Measured against the clock, because background tabs slow timers down.
    const end = Date.now() + left * 1000
    const id = setInterval(() => {
      const remaining = Math.max(0, Math.round((end - Date.now()) / 1000))
      setLeft(remaining)
      if (remaining === 0) {
        clearInterval(id)
        setRunning(false)
        addFocus(minutes)
      }
    }, 250)
    return () => clearInterval(id)
    // `left` is only the starting point; the interval owns it from then on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running])

  const choose = (m: number) => {
    setRunning(false)
    setMinutes(m)
    setLeft(m * 60)
  }

  const total = minutes * 60
  const status = running ? 'Focusing...' : left === 0 ? 'Session done' : left < total ? 'Paused' : 'Ready to start'

  return (
    <section id="focus" aria-labelledby="focus-title" className="flex scroll-mt-20 flex-col rounded-2xl border border-border bg-gradient-to-br from-card to-surface p-5 md:p-6">
      <h2 id="focus-title" className="text-2xl font-bold">Focus Timer</h2>
      <p className="mt-2 leading-relaxed text-foreground/70">
        Give one thing your whole attention. A session can stand alone or belong to one of your habits.
      </p>

      <div role="group" aria-label="Session length" className="mt-5 flex flex-wrap justify-center gap-2">
        {FOCUS_CHOICES.map((m) => (
          <button key={m} type="button" aria-pressed={minutes === m} onClick={() => choose(m)} className={`${chip(minutes === m)} px-3 py-2 sm:px-4`}>
            {m} min
          </button>
        ))}
      </div>

      <div className="relative mx-auto my-6 w-full max-w-[260px]">
        <svg viewBox="0 0 280 280" className="-rotate-90" aria-hidden>
          <circle cx="140" cy="140" r="130" fill="none" stroke="var(--foreground)" strokeWidth="12" opacity="0.08" />
          <circle
            cx="140" cy="140" r="130" fill="none" stroke="var(--primary)" strokeWidth="12" strokeLinecap="round"
            strokeDasharray={RING} strokeDashoffset={RING * (left / total)}
            opacity={left === total ? 0 : 1}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span role="timer" className={`font-mono text-5xl font-bold tabular-nums ${running ? 'text-primary' : ''}`}>
            {String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}
          </span>
          <span className="mt-2 flex items-center gap-2 text-sm font-medium text-foreground/65">
            {running ? <Flame size={16} className="text-accent-warning" aria-hidden /> : <Clock size={16} aria-hidden />}
            {status}
          </span>
        </div>
      </div>

      <div className="mt-auto flex items-center justify-center gap-4">
        <button
          type="button"
          aria-label="Reset timer"
          disabled={left === total}
          onClick={() => choose(minutes)}
          className="rounded-xl border border-border bg-surface p-4 transition-all hover:bg-card disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <RotateCcw size={22} />
        </button>
        <button
          type="button"
          aria-label={running ? 'Pause timer' : 'Start timer'}
          onClick={() => {
            if (left === 0) setLeft(total)
            setRunning(!running)
          }}
          className={`flex h-20 w-20 items-center justify-center rounded-full transition-all hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
            running ? 'border-4 border-primary text-primary' : 'bg-gradient-to-br from-primary to-primary/80 text-white shadow-lg shadow-primary/30'
          }`}
        >
          {running ? <Pause size={32} /> : <Play size={32} className="ml-1" />}
        </button>
        {/* Keeps the play button centred. */}
        <span className="w-[56px]" aria-hidden />
      </div>
    </section>
  )
}

export function JournalDemo() {
  const [mood, setMood] = useState('Okay')
  const box = 'mt-2 h-24 w-full resize-none rounded-xl border border-border bg-surface p-3 text-sm leading-relaxed focus:border-primary focus:outline-none'

  return (
    <section id="journal" aria-labelledby="journal-title" className="scroll-mt-20 rounded-2xl border border-border bg-card p-5 md:p-6">
      <h2 id="journal-title" className="text-2xl font-bold">Journal</h2>
      <p className="mt-2 leading-relaxed text-foreground/70">
        A mood, a few lines, one thing you were grateful for. It takes two minutes at the end of the day.
      </p>

      <div role="group" aria-label="How was today?" className="mt-5 flex flex-wrap gap-2">
        {MOODS.map(({ label, icon: Icon, color }) => (
          <button key={label} type="button" aria-pressed={mood === label} onClick={() => setMood(label)} className={`${chip(mood === label)} flex items-center gap-2 px-3 py-2.5`}>
            <Icon size={18} className={mood === label ? 'text-primary' : color} aria-hidden />
            {label}
          </button>
        ))}
      </div>

      <label className="mt-5 block text-sm font-medium">
        <span className="flex items-center gap-2"><BookOpen size={16} className="text-primary" aria-hidden />How was your day?</span>
        <textarea className={box} defaultValue="Skipped the run. Walked to the library instead. Counting it." />
      </label>
      <label className="mt-4 block text-sm font-medium">
        <span className="flex items-center gap-2"><Heart size={16} className="text-accent-pink" aria-hidden />What are you grateful for?</span>
        <textarea className={box} defaultValue="Rain on the way back, and no umbrella." />
      </label>
    </section>
  )
}

export function BadgesDemo() {
  const { longestStreak } = useDemo()
  const badges = badgesFor(longestStreak)

  return (
    <section id="badges" aria-labelledby="badges-title" className="scroll-mt-20">
      <h2 id="badges-title" className="text-2xl font-bold">Badges</h2>
      <p className="mt-1 text-foreground/70">
        Six of them, one for each long streak. You keep a badge once you earn it, even if the streak ends.
      </p>
      <ul className="mt-5 grid grid-cols-2 gap-4 xl:grid-cols-3">
        {badges.map((badge) => (
          <li key={badge.days} className={`rounded-2xl border p-4 md:p-5 ${badge.earned ? 'border-accent-success/40 bg-accent-success/5' : 'border-border bg-card'}`}>
            {badge.earned ? <Award className="h-8 w-8 text-accent-success" aria-hidden /> : <Lock className="h-8 w-8 text-foreground-muted" aria-hidden />}
            <h3 className="mt-3 font-semibold">{badge.name}</h3>
            <p className="text-sm text-foreground/65">
              {badge.earned ? `Earned for a ${badge.days}-day streak` : `${badge.days - longestStreak} more days in a row`}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
