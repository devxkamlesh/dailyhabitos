'use client'

import { ArrowDown, ArrowUp, Award, BarChart3, BookOpen, Check, Flame, Lock, Plus, Timer } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState, type ReactNode } from 'react'
import { DayRing } from '@/components/features/habits/DayRing'
import { HabitIcon } from '@/components/features/habits/HabitIcon'
import { moodOf } from '@/components/features/journal/moods'
import { MAIN_BUTTON, PLAIN_BUTTON } from '@/components/features/settings/SettingBlock'
import { useHabits } from '@/components/providers/HabitsProvider'
import { STREAK_BADGES } from '@/lib/badges'
import { addDays } from '@/lib/habits/day'
import { extremes, insights, PERIODS, type FocusDay, type MoodDay, type PeriodId } from '@/lib/habits/insights'
import { dayResult, daySummary, fullDays, streaks, type Consistency, type DayResult } from '@/lib/habits/rules'
import { hours, isPaused, longDay, plural, shortDay, WEEKDAY_NAMES, weekdayName } from '@/lib/habits/words'
import { Columns, Posts, Rows } from './bars'

const CARD = 'rounded-2xl border border-border bg-card p-5 sm:p-6'
const percent = ({ percent }: Consistency) => (percent === null ? '–' : `${percent}%`)
const inWords = ({ done, due, percent }: Consistency) => (due ? `${percent}%, ${done} of ${due} done` : 'nothing due')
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

  const byGroup = shown.groups.length > 1

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8 @container">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Insights</h1>
          <p className="text-sm text-foreground-muted">{shortDay(shown.from)} to {shortDay(today)}</p>
        </div>
        <div role="group" aria-label="Period" className="flex w-full rounded-xl bg-surface p-1 sm:w-auto">
          {PERIODS.map((p) => (
            <button
              key={p.id} type="button" aria-pressed={p.id === period} onClick={() => setPeriod(p.id)}
              className={`min-h-10 flex-1 whitespace-nowrap rounded-lg px-4 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${p.id === period ? 'bg-primary text-white' : 'text-foreground-muted hover:text-foreground'}`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {habits.length ? (
        <>
          {/* The answer first, and how it came about beside it. */}
          <section aria-label="Consistency score" className={`${CARD} grid grid-cols-1 items-center gap-8 @3xl:grid-cols-[15rem_minmax(0,1fr)]`}>
            <div className="flex items-center gap-5 @3xl:flex-col @3xl:gap-4 @3xl:text-center">
              <DayRing done={score.done} due={score.due} size={132} width={11}>
                <span className="text-3xl font-bold tabular-nums text-foreground">{percent(score)}</span>
              </DayRing>
              <div className="min-w-0">
                <h2 className="font-semibold text-foreground">Consistency score</h2>
                <p className="mt-0.5 text-sm text-foreground-muted">
                  {score.due ? `${score.done.toLocaleString('en-US')} of ${score.due.toLocaleString('en-US')} done. Rest days do not count.` : 'Nothing was due yet.'}
                </p>
                {change !== null && (
                  <p className="mt-2 text-sm text-foreground">
                    {change === 0 ? `The same as in ${periodBefore}.` : (
                      <>
                        <strong className={`font-semibold ${change > 0 ? 'text-accent-success' : ''}`}>
                          {change > 0 ? <ArrowUp size={15} className="-mt-0.5 mr-0.5 inline" aria-hidden /> : <ArrowDown size={15} className="-mt-0.5 mr-0.5 inline" aria-hidden />}{plural(Math.abs(change), 'point')} {change > 0 ? 'higher' : 'lower'}
                        </strong>{' '}
                        than in {periodBefore} ({before.percent}%).
                      </>
                    )}
                  </p>
                )}
              </div>
            </div>
            <Columns
              label={`Score for each ${period.slice(0, -1)}`} lines={['100%', '50%', '0%']}
              bars={shown.bars.map((b) => ({ key: b.from, label: b.label, share: b.percent, value: percent(b), text: `${b.name}: ${inWords(b)}` }))}
            />
          </section>

          <div className="grid grid-cols-1 gap-6 @3xl:grid-cols-2">
            <StreakCard />
            <Section
              title="By day of the week"
              text={weekdays ? `Best on ${WEEKDAY_NAMES[weekdays.best.weekday]}s. Hardest on ${WEEKDAY_NAMES[weekdays.hardest.weekday]}s.` : 'No day stands out yet.'}
            >
              <Posts
                label="Score by day of the week"
                bars={shown.weekdays.map((w) => ({
                  key: String(w.weekday), label: WEEKDAY_NAMES[w.weekday].slice(0, 3), share: w.percent, value: percent(w),
                  text: `${WEEKDAY_NAMES[w.weekday]}s: ${inWords(w)}`, hardest: w.weekday === weekdays?.hardest.weekday,
                }))}
              />
            </Section>
          </div>

          <Section id="habits" title="Habits" text="The highest score first. Open one to see its month and change a day.">
            <HabitTable rows={shown.habits} />
          </Section>
        </>
      ) : (
        <div className={CARD}>
          <Nothing icon={BarChart3} text="Your score, streaks and best days show here after your first tick.">
            <Link href="/habits/new" className={MAIN_BUTTON}><Plus size={18} aria-hidden /> Add a habit</Link>
          </Nothing>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 @3xl:grid-cols-2">
        <Section title="Focus" text={shown.focus.sessions ? `${hours(shown.focus.minutes)} in ${plural(shown.focus.sessions, 'session')}.` : `The last ${periodLabel}.`} wide={byGroup}>
          {shown.focus.sessions ? (
            <Columns
              label={`Focus minutes for each ${period.slice(0, -1)}`} lines={[hours(focusTop), hours(focusTop / 2), '0']}
              bars={shown.focus.bars.map((b) => ({ key: b.from, label: b.label, share: b.minutes ? (b.minutes / focusTop) * 100 : null, value: '', text: `${b.name}: ${hours(b.minutes)}` }))}
            />
          ) : <Nothing icon={Timer} text="No focus sessions yet in this time."><Link href="/focus" className={PLAIN_BUTTON}>Open the focus timer</Link></Nothing>}
        </Section>
        {byGroup && (
          <Section title="By group" text="The groups you gave your habits.">
            <Rows label="Score by group" bars={shown.groups.map((g) => ({ key: g.name ?? '', label: g.name ?? 'No group', share: g.percent, value: percent(g), text: `${g.name ?? 'No group'}: ${inWords(g)}` }))} />
          </Section>
        )}
        <Section title="Moods" text={moodDays.length ? 'How much you did on the days with each mood.' : `The last ${periodLabel}.`}>
          {moodDays.length ? (
            <Rows
              label="Score by mood"
              bars={moodDays.map((m) => {
                const { label, icon: Icon, color } = moodOf(m.mood)!
                return {
                  key: String(m.mood), share: m.percent, value: `${percent(m)}, ${plural(m.days, 'day')}`, text: `${label}, ${plural(m.days, 'day')}: ${inWords(m)}`,
                  label: <span className="flex items-center gap-2"><Icon size={18} className={color} aria-hidden /> {label}</span>,
                }
              })}
            />
          ) : <Nothing icon={BookOpen} text="No moods in your journal yet in this time."><Link href="/journal" className={PLAIN_BUTTON}>Open the journal</Link></Nothing>}
        </Section>
      </div>

      <Section id="badges" title="Badges" text={`${badges.size} of ${STREAK_BADGES.length} earned. They stay yours when a streak ends.`}>
        <ul className="grid grid-cols-2 gap-3 @xl:grid-cols-3 @4xl:grid-cols-6">
          {STREAK_BADGES.map(({ days, name }) => {
            const earnedOn = badges.get(days)
            return (
              <li key={days} className={`flex flex-col items-center rounded-xl border px-3 py-5 text-center ${earnedOn ? 'border-accent-warning/40 bg-accent-warning/5' : 'border-dashed border-border-hover'}`}>
                <span className={`flex h-14 w-14 items-center justify-center rounded-full ${earnedOn ? 'bg-accent-warning/15 text-accent-warning ring-4 ring-accent-warning/10' : 'bg-foreground/[0.06] text-foreground-muted'}`}>
                  {earnedOn ? <Award size={28} aria-hidden /> : <Lock size={20} aria-hidden />}
                </span>
                <h3 className="mt-3 text-sm font-semibold text-foreground">{name}</h3>
                <p className="text-xs text-foreground-muted">{days} days in a row</p>
                {earnedOn && <p className="mt-1 text-xs text-foreground-muted">{longDay(earnedOn).replace(/^\w+, /, '')}</p>}
              </li>
            )
          })}
        </ul>
      </Section>
    </div>
  )
}

function Section({ id, title, text, wide, children }: { id?: string; title: string; text: string; wide?: boolean; children: ReactNode }) {
  return (
    <section id={id} aria-label={title} className={`${CARD} min-w-0 scroll-mt-4 ${wide ? '@3xl:col-span-2' : ''}`}>
      <h2 className="font-semibold text-foreground">{title}</h2>
      <p className="mb-6 text-sm text-foreground-muted">{text}</p>
      {children}
    </section>
  )
}

function Nothing({ icon: Icon, text, children }: { icon: typeof Timer; text: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 py-6 text-center text-sm text-foreground-muted">
      <Icon size={28} aria-hidden />
      <p>{text}</p>
      {children}
    </div>
  )
}

const RESULT = { kept: 'done', missed: 'not done', rest: 'rest day' }
const lastSeven = (today: string) => Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))

function StreakCard() {
  const { habits, today, streak: { current, longest }, badges } = useHabits()
  const next = STREAK_BADGES.find((b) => !badges.has(b.days))
  return (
    <section id="streak" aria-label="Streak" className={`${CARD} flex min-w-0 scroll-mt-4 flex-col justify-between gap-6`}>
      <div className="flex items-center gap-4">
        <span className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full ${current ? 'bg-accent-warning/15 text-accent-warning' : 'bg-foreground/[0.06] text-foreground-muted'}`}><Flame size={32} aria-hidden /></span>
        <div className="min-w-0">
          <h2 className="text-4xl font-bold leading-tight tabular-nums text-foreground">{current}</h2>
          <p className="text-sm text-foreground-muted">
            {current === 1 ? 'day' : 'days'} in a row with everything done{current > 0 && current >= longest && '. Your best so far'}
          </p>
        </div>
      </div>

      <ol aria-label="Last 7 days" className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {lastSeven(today).map((day) => {
          const result = daySummary(habits, day)
          return (
            <li key={day} className="flex flex-col items-center gap-1.5">
              <span
                title={`${shortDay(day)}: ${RESULT[result]}`}
                className={`flex h-10 w-full items-center justify-center rounded-lg text-xs font-medium ${
                  result === 'kept' ? 'bg-accent-warning text-black' : `bg-foreground/[0.06] text-foreground-muted ${day === today ? 'ring-2 ring-accent-warning/50' : ''}`
                }`}
              >
                <span className="sr-only">{shortDay(day)}: {day === today && result === 'missed' ? 'not done yet' : RESULT[result]}</span>
                <span aria-hidden>{result === 'kept' ? <Flame size={18} /> : result === 'rest' ? 'Rest' : Number(day.slice(8))}</span>
              </span>
              <span aria-hidden className={`text-xs ${day === today ? 'font-semibold text-foreground' : 'text-foreground-muted'}`}>{weekdayName(day)}</span>
            </li>
          )
        })}
      </ol>

      {next && (
        <div>
          <p className="mb-2 flex justify-between gap-3 text-xs text-foreground-muted"><span>{plural(Math.max(0, next.days - current), 'more day', 'more days')} to {next.name}</span> <span className="tabular-nums">{Math.min(current, next.days)} of {next.days}</span></p>
          <div role="progressbar" aria-label={`To the ${next.name} badge`} aria-valuemin={0} aria-valuemax={next.days} aria-valuenow={Math.min(current, next.days)} className="h-2 overflow-hidden rounded-full bg-foreground/10">
            <i className="block h-full rounded-full bg-accent-warning" style={{ width: `${Math.min(100, (current / next.days) * 100)}%` }} />
          </div>
        </div>
      )}

      <dl className="grid grid-cols-2 gap-4 border-t border-border pt-4">
        <Total label="Longest streak" value={plural(longest, 'day')} />
        <Total label="Full days in all" value={plural(fullDays(habits, today), 'day')} />
      </dl>
    </section>
  )
}

const Total = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-col">
    <dt className="order-last text-xs text-foreground-muted">{label}</dt>
    <dd className="text-lg font-bold tabular-nums text-foreground">{value}</dd>
  </div>
)

function HabitTable({ rows }: { rows: ReturnType<typeof insights>['habits'] }) {
  const { today } = useHabits()
  const days = lastSeven(today)
  // Paused ones and those without a score yet come last.
  const rank = ({ habit, score }: (typeof rows)[number]) => (isPaused(habit) ? -2 : score.percent ?? -1)
  const sorted = [...rows].sort((a, b) => rank(b) - rank(a))
  return (
    <table className="w-full text-sm">
      <thead className="text-xs text-foreground-muted">
        <tr className="border-b border-border-hover">
          <th scope="col" className="pb-2 text-left font-medium">Habit</th>
          <th scope="col" className="hidden pb-2 font-medium @3xl:table-cell">
            <span className="sr-only">Last 7 days</span>
            <span aria-hidden className="flex justify-center gap-1.5">{days.map((d) => <span key={d} className="w-6 text-center">{weekdayName(d).slice(0, 2)}</span>)}</span>
          </th>
          <th scope="col" className="pb-2 pl-3 text-right font-medium @xl:text-left">Score</th>
          <th scope="col" className="pb-2 pl-4 text-right font-medium">Streak</th>
          <th scope="col" className="hidden pb-2 pl-4 text-right font-medium @xl:table-cell">Longest</th>
        </tr>
      </thead>
      <tbody>
        {sorted.map(({ habit, score }) => {
          const { current, longest } = streaks([habit], today)
          return (
            <tr key={habit.id} className="border-b border-border last:border-0">
              <th scope="row" className="w-full max-w-0 py-3 text-left font-medium">
                <Link href={`/habits/${habit.id}`} className="flex items-center gap-3 rounded-lg text-foreground hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                  <HabitIcon icon={habit.icon} color={habit.color} />
                  <span className="min-w-0">
                    <span className="block truncate">{habit.name}</span>
                    {isPaused(habit) && <span className="block text-xs font-normal text-foreground-muted">Paused</span>}
                  </span>
                </Link>
              </th>
              <td className="hidden px-4 @3xl:table-cell"><span className="flex justify-center gap-1.5">{days.map((d) => <Dot key={d} day={d} result={dayResult(habit, d)} />)}</span></td>
              <td className="whitespace-nowrap pl-3 tabular-nums text-foreground" title={inWords(score)}>
                <span className="flex items-center justify-end gap-3 @xl:justify-start">
                  <span aria-hidden className="hidden h-2 w-28 overflow-hidden rounded-full bg-foreground/10 @xl:block"><i className="block h-full rounded-full bg-primary" style={{ width: `${score.percent ?? 0}%` }} /></span>
                  <span className="w-10 text-right font-semibold">{percent(score)}</span>
                </span>
              </td>
              <td className="whitespace-nowrap pl-4 text-right tabular-nums text-foreground">{plural(current, 'day')}</td>
              <td className="hidden whitespace-nowrap pl-4 text-right tabular-nums text-foreground-muted @xl:table-cell">{plural(longest, 'day')}</td>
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
