'use client'

import { Award, BarChart3, BookOpen, CalendarDays, Check, Flame, ListChecks, Lock, Plus, Target, Timer, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState, type ReactNode } from 'react'
import { AnimatedStatCard } from '@/components/features/dashboard/AnimatedStatCard'
import { HabitIcon } from '@/components/features/habits/HabitIcon'
import { moodOf } from '@/components/features/journal/moods'
import { MAIN_BUTTON } from '@/components/features/settings/SettingBlock'
import { useHabits } from '@/components/providers/HabitsProvider'
import { STREAK_BADGES } from '@/lib/badges'
import { addDays } from '@/lib/habits/day'
import { extremes, insights, PERIODS, type FocusDay, type MoodDay, type PeriodId } from '@/lib/habits/insights'
import { dayResult, daySummary, fullDays, streaks, type Consistency, type DayResult } from '@/lib/habits/rules'
import { isPaused, longDay, plural, shortDay, WEEKDAY_NAMES, weekdayName } from '@/lib/habits/words'
import { Columns, Rows } from './bars'

const CARD = 'rounded-2xl border border-border bg-card p-5 sm:p-6'
const percent = ({ percent }: Consistency) => (percent === null ? '–' : `${percent}%`)
const inWords = ({ done, due, percent }: Consistency) => (due ? `${percent}%, ${done} of ${due} done` : 'nothing due')
const hours = (minutes: number) => (minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}`)
/** The top of the scale: a round number that the highest bar fits under, and that halves well. */
const roundUp = (value: number) => [10, 20, 30, 60, 120, 240, 480, 600, 1200, 2400, 4800, 9600].find((top) => top >= value) ?? Math.ceil(value / 6000) * 6000

export function InsightsPage({ focus, moods }: { focus: FocusDay[]; moods: MoodDay[] }) {
  const { habits, today, streak, badges } = useHabits()
  const [period, setPeriod] = useState<PeriodId>('days')
  const shown = useMemo(() => insights(habits, today, period, focus, moods), [habits, today, period, focus, moods])
  const { score, before } = shown
  const change = score.percent !== null && before.percent !== null ? score.percent - before.percent : null
  const weekdays = extremes(shown.weekdays)
  const moodDays = shown.moods.filter((m) => m.days > 0)
  const focusTop = roundUp(Math.max(...shown.focus.bars.map((b) => b.minutes)))
  const { label: periodLabel, before: periodBefore } = PERIODS.find((p) => p.id === period)!

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Insights</h1>
          <p className="text-sm text-foreground-muted">{shortDay(shown.from)} to {shortDay(today)}</p>
        </div>
        <div role="group" aria-label="Period" className="flex rounded-xl bg-surface p-1">
          {PERIODS.map((p) => (
            <button
              key={p.id} type="button" aria-pressed={p.id === period} onClick={() => setPeriod(p.id)}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${p.id === period ? 'bg-card text-foreground shadow-sm' : 'text-foreground-muted hover:text-foreground'}`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {habits.length ? (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <AnimatedStatCard label={`Last ${periodLabel}`} value={score.percent} suffix="%" iconName="target" color="text-primary" bgColor="bg-primary/10" index={0} />
            <AnimatedStatCard label="Streak" value={streak.current} suffix={streak.current === 1 ? ' day' : ' days'} iconName="flame" color="text-accent-warning" bgColor="bg-accent-warning/10" index={1} />
            <AnimatedStatCard label="Longest streak" value={streak.longest} suffix={streak.longest === 1 ? ' day' : ' days'} iconName="trophy" color="text-accent-purple" bgColor="bg-accent-purple/10" index={2} />
            <AnimatedStatCard label="Full days" value={fullDays(habits, today)} suffix=" in all" iconName="check" color="text-accent-success" bgColor="bg-accent-success/10" index={3} />
          </div>

          <Section icon={Target} title="Consistency score" text={score.due ? `${score.done.toLocaleString('en-US')} of ${score.due.toLocaleString('en-US')} done. Rest days do not count.` : 'Nothing was due yet.'}>
            {change !== null && (
              <p className="mb-6 text-sm text-foreground">
                {change === 0 ? `The same as in ${periodBefore}.` : <><strong>{plural(Math.abs(change), 'point')} {change > 0 ? 'higher' : 'lower'}</strong> than in {periodBefore} ({before.percent}%).</>}
              </p>
            )}
            <Columns
              label={`Score for each ${period.slice(0, -1)}`} lines={['100%', '50%', '0%']}
              bars={shown.bars.map((b) => ({ key: b.from, label: b.label, share: b.percent, value: percent(b), text: `${b.name}: ${inWords(b)}` }))}
            />
          </Section>

          <StreakCard />

          <div className="grid items-start gap-6 lg:grid-cols-2">
            <Section
              icon={CalendarDays} title="By day of the week"
              text={weekdays ? `Best on ${WEEKDAY_NAMES[weekdays.best.weekday]}s. Hardest on ${WEEKDAY_NAMES[weekdays.hardest.weekday]}s.` : 'No day stands out yet.'}
            >
              <Rows
                label="Score by day of the week"
                bars={shown.weekdays.map((w) => ({
                  key: String(w.weekday), label: WEEKDAY_NAMES[w.weekday].slice(0, 3), share: w.percent, value: percent(w),
                  text: `${WEEKDAY_NAMES[w.weekday]}s: ${inWords(w)}`, hardest: w.weekday === weekdays?.hardest.weekday,
                }))}
              />
            </Section>
            {shown.groups.length > 1 && (
              <Section icon={BarChart3} title="By group" text="The groups you gave your habits.">
                <Rows label="Score by group" bars={shown.groups.map((g) => ({ key: g.name ?? '', label: g.name ?? 'No group', share: g.percent, value: percent(g), text: `${g.name ?? 'No group'}: ${inWords(g)}` }))} />
              </Section>
            )}
          </div>

          <Section id="habits" icon={ListChecks} title="Habits" text="Open one to see its month and change a day.">
            <HabitTable rows={shown.habits} />
          </Section>
        </>
      ) : (
        <div className={`${CARD} py-12 text-center`}>
          <p className="mb-5 text-sm text-foreground-muted">Your score, streaks and best days show here after your first tick.</p>
          <Link href="/habits/new" className={MAIN_BUTTON}><Plus size={18} aria-hidden /> Add a habit</Link>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Section icon={Timer} title="Focus" text={shown.focus.sessions ? `${hours(shown.focus.minutes)} in ${plural(shown.focus.sessions, 'session')}.` : `No sessions in the last ${periodLabel}.`}>
          {shown.focus.sessions ? (
            <Columns
              label={`Focus minutes for each ${period.slice(0, -1)}`} lines={[hours(focusTop), hours(focusTop / 2), '0']}
              bars={shown.focus.bars.map((b) => ({ key: b.from, label: b.label, share: b.minutes ? (b.minutes / focusTop) * 100 : null, value: '', text: `${b.name}: ${hours(b.minutes)}` }))}
            />
          ) : <Link href="/focus" className="text-sm font-medium text-primary hover:underline">Open the focus timer</Link>}
        </Section>
        <Section icon={BookOpen} title="Moods" text={moodDays.length ? 'How much you did on the days with each mood.' : `No moods in your journal in the last ${periodLabel}.`}>
          {moodDays.length ? (
            <Rows
              label="Score by mood"
              bars={moodDays.map((m) => {
                const { label, icon: Icon, color } = moodOf(m.mood)!
                return {
                  key: String(m.mood), share: m.percent, value: `${percent(m)}, ${plural(m.days, 'day')}`, text: `${label}, ${plural(m.days, 'day')}: ${inWords(m)}`,
                  label: <span className="flex items-center gap-2"><Icon size={16} className={color} aria-hidden /> {label}</span>,
                }
              })}
            />
          ) : <Link href="/journal" className="text-sm font-medium text-primary hover:underline">Open the journal</Link>}
        </Section>
      </div>

      <Section id="badges" icon={Award} title="Badges" text={`${badges.size} of ${STREAK_BADGES.length} earned. They stay yours when a streak ends.`}>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {STREAK_BADGES.map(({ days, name }) => {
            const earnedOn = badges.get(days)
            const Icon = earnedOn ? Award : Lock
            return (
              <li key={days} className={`flex items-start gap-3 rounded-xl border p-4 ${earnedOn ? 'border-accent-success/40 bg-accent-success/5' : 'border-border bg-surface'}`}>
                <Icon className={`h-6 w-6 shrink-0 ${earnedOn ? 'text-accent-success' : 'text-foreground-muted'}`} aria-hidden />
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-foreground">{name}</h3>
                  <p className="text-sm text-foreground-muted">{days} days in a row{earnedOn ? `, on ${longDay(earnedOn)}` : ''}</p>
                </div>
              </li>
            )
          })}
        </ul>
      </Section>
    </div>
  )
}

function Section({ id, icon: Icon, title, text, children }: { id?: string; icon: LucideIcon; title: string; text: string; children: ReactNode }) {
  return (
    <section id={id} aria-label={title} className={`${CARD} min-w-0 scroll-mt-20`}>
      <div className="mb-6 flex items-center gap-3">
        <span className="rounded-xl bg-primary/10 p-2.5 text-primary"><Icon size={20} aria-hidden /></span>
        <div className="min-w-0">
          <h2 className="font-semibold text-foreground">{title}</h2>
          <p className="text-sm text-foreground-muted">{text}</p>
        </div>
      </div>
      {children}
    </section>
  )
}

const RESULT = { kept: 'done', missed: 'not done', rest: 'rest day' }
const lastSeven = (today: string) => Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))

function StreakCard() {
  const { habits, today, streak: { current, longest }, badges } = useHabits()
  const next = STREAK_BADGES.find((b) => !badges.has(b.days))
  return (
    <section id="streak" aria-label="Streak" className="relative scroll-mt-20 overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card via-card to-accent-warning/5 p-5 sm:p-6">
      <div className="grid items-center gap-6 lg:grid-cols-2">
        <div className="flex items-center gap-5">
          <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-accent-warning/15 text-accent-warning sm:h-24 sm:w-24"><Flame size={44} aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-4xl font-bold text-foreground sm:text-5xl">{current}</h2>
            <p className="text-sm text-foreground-muted">
              {current === 1 ? 'day' : 'days'} in a row with everything done{current > 0 && current >= longest && '. Your best so far'}
            </p>
            {next && (
              <div className="mt-3 max-w-xs">
                <div role="progressbar" aria-label={`To the ${next.name} badge`} aria-valuemin={0} aria-valuemax={next.days} aria-valuenow={Math.min(current, next.days)} className="h-2 overflow-hidden rounded-full bg-foreground/10">
                  <i className="block h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (current / next.days) * 100)}%` }} />
                </div>
                <p className="mt-1.5 text-xs text-foreground-muted">{plural(Math.max(0, next.days - current), 'more day', 'more days')} to {next.name}</p>
              </div>
            )}
          </div>
        </div>
        <div>
          <h3 className="mb-3 text-xs font-medium text-foreground-muted">Last 7 days</h3>
          <ol className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {lastSeven(today).map((day) => {
              const result = daySummary(habits, day)
              return (
                <li key={day} className="flex flex-col items-center gap-1.5">
                  <span aria-hidden className="text-xs text-foreground-muted">{weekdayName(day)}</span>
                  <span
                    title={`${shortDay(day)}: ${RESULT[result]}`}
                    className={`flex h-11 w-full max-w-12 items-center justify-center rounded-xl text-xs font-medium ${
                      result === 'kept' ? 'bg-accent-warning text-black' : `bg-foreground/[0.06] text-foreground-muted ${day === today ? 'ring-2 ring-accent-warning/50' : ''}`
                    }`}
                  >
                    <span className="sr-only">{shortDay(day)}: {day === today && result === 'missed' ? 'not done yet' : RESULT[result]}</span>
                    <span aria-hidden>{result === 'kept' ? <Flame size={20} /> : result === 'rest' ? 'Rest' : Number(day.slice(8))}</span>
                  </span>
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </section>
  )
}

function HabitTable({ rows }: { rows: ReturnType<typeof insights>['habits'] }) {
  const { today } = useHabits()
  const days = lastSeven(today)
  return (
    <table className="w-full text-sm">
      <thead className="text-xs text-foreground-muted">
        <tr className="border-b border-border-hover">
          <th scope="col" className="pb-2 text-left font-medium">Habit</th>
          <th scope="col" className="hidden pb-2 font-medium md:table-cell">
            <span className="sr-only">Last 7 days</span>
            <span aria-hidden className="flex justify-center gap-1.5">{days.map((d) => <span key={d} className="w-6 text-center">{weekdayName(d).slice(0, 2)}</span>)}</span>
          </th>
          <th scope="col" className="pb-2 pl-3 text-right font-medium">Score</th>
          <th scope="col" className="pb-2 pl-3 text-right font-medium">Streak</th>
          <th scope="col" className="hidden pb-2 pl-3 text-right font-medium sm:table-cell">Longest</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ habit, score }) => {
          const { current, longest } = streaks([habit], today)
          return (
            <tr key={habit.id} className="border-b border-border last:border-0">
              <th scope="row" className="w-full max-w-0 py-3 text-left font-medium">
                <Link href={`/habits/${habit.id}`} className="flex items-center gap-3 text-foreground hover:text-primary">
                  <HabitIcon icon={habit.icon} color={habit.color} />
                  <span className="min-w-0">
                    <span className="block truncate">{habit.name}</span>
                    {isPaused(habit) && <span className="block text-xs font-normal text-foreground-muted">Paused</span>}
                  </span>
                </Link>
              </th>
              <td className="hidden px-3 md:table-cell"><span className="flex justify-center gap-1.5">{days.map((d) => <Dot key={d} day={d} result={dayResult(habit, d)} />)}</span></td>
              <td className="whitespace-nowrap pl-3 text-right tabular-nums text-foreground" title={inWords(score)}>{percent(score)}</td>
              <td className="whitespace-nowrap pl-3 text-right tabular-nums text-foreground">{plural(current, 'day')}</td>
              <td className="hidden whitespace-nowrap pl-3 text-right tabular-nums text-foreground-muted sm:table-cell">{plural(longest, 'day')}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function Dot({ day, result }: { day: string; result: DayResult }) {
  return (
    <span
      title={`${shortDay(day)}: ${RESULT[result]}`}
      className={`flex h-6 w-6 items-center justify-center rounded-md ${result === 'kept' ? 'bg-primary/15 text-primary' : result === 'missed' ? 'border border-border-hover' : 'text-foreground-muted'}`}
    >
      <span className="sr-only">{shortDay(day)}: {RESULT[result]}</span>
      {result === 'kept' ? <Check size={14} aria-hidden /> : result === 'rest' ? <span aria-hidden>·</span> : null}
    </span>
  )
}
