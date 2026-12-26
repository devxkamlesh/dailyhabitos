'use client'

import { useState, memo, useCallback, useEffect, useRef, type ReactNode } from 'react'
import { 
  Download, Plus, X, RotateCcw, 
  Calendar, BarChart3, CalendarRange,
  Circle, Square, CircleDot, CheckSquare, Sparkles,
  Droplets, Dumbbell, Footprints, Bike, HeartPulse, Apple, Salad, Pill, BedDouble, Sunrise,
  BookOpen, PenTool, Target, Trophy, Zap, Clock, Timer, CheckCircle2, ListTodo, Brain,
  Smile, Coffee, Music, Camera, Gamepad2, Phone,
  GraduationCap, Languages, Code, Lightbulb, Newspaper,
  Wallet, PiggyBank, ShoppingCart, Home, Utensils,
  Users, MessageCircle, Mail, Gift, Flower2, TreePine, Mountain,
  Dog, Baby, Wind,
  Award, Briefcase, Clover, Coins, Crown, Diamond,
  Film, Flag, Gem, Hammer, HandHeart, Handshake,
  Infinity, Key, Laptop, Library, Mic, Paintbrush, PartyPopper, 
  Puzzle, Rainbow, Rocket, Scale, Shield, Sprout, Star, Wand2
} from 'lucide-react'

import { Faq, type Question } from '@/components/site/Faq'
import { DAYS, getDaysInMonth, getQuoteForMonth, MONTHS, THEMES, type Habit, type TrackerConfig } from './tracker'
import { CARD, FOCUS, Page as SitePage, PageHero, PRIMARY, SECONDARY, SectionHead } from '@/components/site/ui'

const ICONS: Record<string, { id: string; icon: React.ComponentType<{ size?: number; style?: React.CSSProperties }> }[]> = {
  'Health': [
    { id: 'droplets', icon: Droplets }, { id: 'dumbbell', icon: Dumbbell }, { id: 'footprints', icon: Footprints },
    { id: 'bike', icon: Bike }, { id: 'heart', icon: HeartPulse }, { id: 'apple', icon: Apple },
    { id: 'salad', icon: Salad }, { id: 'pill', icon: Pill }, { id: 'bed', icon: BedDouble },
    { id: 'sunrise', icon: Sunrise }, { id: 'scale', icon: Scale },
  ],
  'Work': [
    { id: 'target', icon: Target }, { id: 'trophy', icon: Trophy }, { id: 'zap', icon: Zap },
    { id: 'clock', icon: Clock }, { id: 'timer', icon: Timer }, { id: 'check', icon: CheckCircle2 },
    { id: 'list', icon: ListTodo }, { id: 'brain', icon: Brain }, { id: 'lightbulb', icon: Lightbulb },
    { id: 'rocket', icon: Rocket }, { id: 'briefcase', icon: Briefcase },
  ],
  'Learn': [
    { id: 'book', icon: BookOpen }, { id: 'pen', icon: PenTool }, { id: 'graduation', icon: GraduationCap },
    { id: 'languages', icon: Languages }, { id: 'code', icon: Code }, { id: 'newspaper', icon: Newspaper },
    { id: 'laptop', icon: Laptop }, { id: 'library', icon: Library },
  ],
  'Life': [
    { id: 'smile', icon: Smile }, { id: 'coffee', icon: Coffee }, { id: 'music', icon: Music },
    { id: 'camera', icon: Camera }, { id: 'flower', icon: Flower2 }, { id: 'tree', icon: TreePine },
    { id: 'mountain', icon: Mountain }, { id: 'wind', icon: Wind }, { id: 'sparkles', icon: Sparkles },
  ],
  'Social': [
    { id: 'users', icon: Users }, { id: 'message', icon: MessageCircle }, { id: 'mail', icon: Mail },
    { id: 'gift', icon: Gift }, { id: 'phone', icon: Phone }, { id: 'handshake', icon: Handshake },
    { id: 'party', icon: PartyPopper }, { id: 'hand-heart', icon: HandHeart },
  ],
  'Other': [
    { id: 'wallet', icon: Wallet }, { id: 'piggy', icon: PiggyBank }, { id: 'shopping', icon: ShoppingCart },
    { id: 'home', icon: Home }, { id: 'utensils', icon: Utensils }, { id: 'dog', icon: Dog },
    { id: 'baby', icon: Baby }, { id: 'hammer', icon: Hammer }, { id: 'sprout', icon: Sprout },
    { id: 'gamepad', icon: Gamepad2 }, { id: 'film', icon: Film }, { id: 'mic', icon: Mic },
    { id: 'paintbrush', icon: Paintbrush }, { id: 'puzzle', icon: Puzzle },
  ],
  'Symbols': [
    { id: 'star', icon: Star }, { id: 'crown', icon: Crown }, { id: 'diamond', icon: Diamond },
    { id: 'award', icon: Award }, { id: 'flag', icon: Flag }, { id: 'infinity', icon: Infinity },
    { id: 'rainbow', icon: Rainbow }, { id: 'wand', icon: Wand2 }, { id: 'shield', icon: Shield },
    { id: 'key', icon: Key }, { id: 'clover', icon: Clover }, { id: 'gem', icon: Gem }, { id: 'coins', icon: Coins },
  ],
}

const ALL_ICONS = Object.values(ICONS).flat()
const getIcon = (id: string) => ALL_ICONS.find(i => i.id === id)?.icon || Target

const DEFAULT_HABITS: Habit[] = [
  { id: '1', name: 'Drink Water', icon: 'droplets' },
  { id: '2', name: 'Exercise', icon: 'dumbbell' },
  { id: '3', name: 'Read', icon: 'book' },
  { id: '4', name: 'Meditate', icon: 'wind' },
  { id: '5', name: 'Sleep 8h', icon: 'bed' },
]

// Main Component
export default function PrintableHabitTrackerPage() {
  const [iconPicker, setIconPicker] = useState<string | null>(null)
  const [iconTab, setIconTab] = useState('Health')
  const [pdf, setPdf] = useState<'ready' | 'making' | 'failed'>('ready')

  const [config, setConfig] = useState<TrackerConfig>({
    template: 'monthly',
    month: new Date().getMonth(),
    year: new Date().getFullYear(),
    habits: DEFAULT_HABITS,
    theme: 'minimal',
    gridStyle: 'box',
    showWeekends: true,
    showGraph: true,
    showNotes: true,
    customTitle: '',
    showQuote: false,
    showGoal: false,
    showReflection: false,
    showMiniCalendar: false,
    selectedHabitIndex: 0,
    instagramId: '',
  })

  const theme = THEMES[config.theme]
  const daysInMonth = getDaysInMonth(config.month, config.year)

  const update = useCallback((changes: Partial<TrackerConfig>) => setConfig(prev => ({ ...prev, ...changes })), [])
  const addHabit = useCallback(() => {
    if (config.habits.length >= 10) return
    setConfig(prev => ({ ...prev, habits: [...prev.habits, { id: Date.now().toString(), name: '', icon: 'target' }] }))
  }, [config.habits.length])
  const removeHabit = useCallback((id: string) => setConfig(prev => ({ ...prev, habits: prev.habits.filter(h => h.id !== id) })), [])
  const updateHabit = useCallback((id: string, changes: Partial<Habit>) => {
    setConfig(prev => ({ ...prev, habits: prev.habits.map(h => h.id === id ? { ...h, ...changes } : h) }))
  }, [])

  const PreviewCell = memo(({ weekend }: { weekend: boolean }) => {
    const bg = config.showWeekends && weekend ? theme.light : 'transparent'
    const size = 14
    const common: React.CSSProperties = { width: size, height: size, backgroundColor: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }
    if (config.gridStyle === 'circle') return <div style={common}><div style={{ width: 10, height: 10, borderRadius: '50%', border: `1px solid ${theme.border}` }} /></div>
    if (config.gridStyle === 'dot') return <div style={common}><div style={{ width: 4, height: 4, borderRadius: '50%', backgroundColor: theme.border }} /></div>
    return <div style={common}><div style={{ width: 10, height: 10, border: `1px solid ${theme.border}`, borderRadius: 2 }} /></div>
  })
  PreviewCell.displayName = 'PreviewCell'

  const MonthlyPreview = memo(() => (
    <div style={{ width: 842, height: 595, backgroundColor: theme.bg, color: theme.text, padding: 24, fontFamily: 'system-ui', boxSizing: 'border-box', position: 'relative' }}>
      {/* Instagram ID - Top Right */}
      {config.instagramId && (
        <div style={{ position: 'absolute', top: 24, right: 24, fontSize: 8, color: theme.accent, opacity: 0.7 }}>
          @{config.instagramId.replace('@', '')}
        </div>
      )}
      
      <div style={{ textAlign: 'center', marginBottom: 8, borderBottom: `1px solid ${theme.accent}`, paddingBottom: 8 }}>
        <div style={{ fontSize: 22, fontWeight: 700, color: theme.accent }}>{config.customTitle || `${MONTHS[config.month]} ${config.year}`}</div>
        <div style={{ fontSize: 9, opacity: 0.5, marginTop: 2 }}>Habit Tracker</div>
      </div>
      
      {/* Motivational Quote */}
      {config.showQuote && (
        <div style={{ marginBottom: 8, padding: 6, backgroundColor: theme.light, borderRadius: 4, borderLeft: `3px solid ${theme.accent}` }}>
          <span style={{ fontSize: 8, fontStyle: 'italic', opacity: 0.7 }}>"{getQuoteForMonth(config.month)}"</span>
        </div>
      )}
      
      {/* Monthly Goal */}
      {config.showGoal && (
        <div style={{ marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 8, fontWeight: 600, color: theme.accent }}>Monthly Goal:</span>
          <div style={{ flex: 1, borderBottom: `1px solid ${theme.border}`, height: 12 }} />
        </div>
      )}
      
      {/* Mini Calendar */}
      {config.showMiniCalendar && (
        <div style={{ position: 'absolute', top: 60, right: 24, width: 70, border: `0.5px solid ${theme.border}`, borderRadius: 3, overflow: 'hidden', fontSize: 5 }}>
          <div style={{ backgroundColor: theme.accent, padding: 2, textAlign: 'center', color: theme.bg, fontWeight: 600, fontSize: 6 }}>{MONTHS[(config.month + 1) % 12]}</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', backgroundColor: theme.light }}>
            {DAYS.map((d, i) => <div key={i} style={{ textAlign: 'center', padding: 1, fontSize: 4 }}>{d}</div>)}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', padding: 1 }}>
            {Array.from({ length: new Date(config.year, (config.month + 1) % 12, 1).getDay() }, (_, i) => <div key={`e${i}`} />)}
            {Array.from({ length: getDaysInMonth((config.month + 1) % 12, config.year) }, (_, i) => (
              <div key={i} style={{ textAlign: 'center', padding: 0.5, fontSize: 4 }}>{i + 1}</div>
            ))}
          </div>
        </div>
      )}
      
      <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed', fontSize: 8 }}>
        <thead>
          <tr style={{ backgroundColor: theme.light }}>
            <th style={{ width: 70, textAlign: 'left', padding: 4, borderBottom: `1px solid ${theme.border}` }}>Habit</th>
            {Array.from({ length: daysInMonth }, (_, i) => {
              const d = new Date(config.year, config.month, i + 1)
              const isWknd = d.getDay() === 0 || d.getDay() === 6
              return (
                <th key={i} style={{ padding: 2, textAlign: 'center', borderBottom: `1px solid ${theme.border}`, backgroundColor: isWknd && config.showWeekends ? theme.light : theme.bg, fontSize: 7 }}>
                  <div style={{ opacity: 0.4, fontSize: 5 }}>{DAYS[d.getDay()]}</div>
                  <div>{i + 1}</div>
                </th>
              )
            })}
            <th style={{ width: 20, borderBottom: `1px solid ${theme.border}` }}>✓</th>
          </tr>
        </thead>
        <tbody>
          {config.habits.map((habit, idx) => {
            const Icon = getIcon(habit.icon)
            return (
              <tr key={habit.id} style={{ borderBottom: `0.5px solid ${theme.border}` }}>
                <td style={{ padding: 4, display: 'flex', alignItems: 'center', gap: 3 }}>
                  <Icon size={10} style={{ color: theme.accent }} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 7 }}>{habit.name || `Habit ${idx + 1}`}</span>
                </td>
                {Array.from({ length: daysInMonth }, (_, i) => {
                  const d = new Date(config.year, config.month, i + 1)
                  return <td key={i} style={{ padding: 1, textAlign: 'center' }}><PreviewCell weekend={d.getDay() === 0 || d.getDay() === 6} /></td>
                })}
                <td style={{ textAlign: 'center' }}><div style={{ width: 14, height: 8, border: `0.5px solid ${theme.border}`, borderRadius: 2, margin: '0 auto' }} /></td>
              </tr>
            )
          })}
          {config.showGraph && (
            <tr style={{ borderTop: `1px solid ${theme.accent}` }}>
              <td style={{ padding: 0, verticalAlign: 'top', borderLeft: `0.5px solid ${theme.border}`, borderBottom: `0.5px solid ${theme.border}`, width: 70 }}>
                <div style={{ display: 'flex', flexDirection: 'column', height: (config.habits.length + 1) * 8 }}>
                  {Array.from({ length: config.habits.length + 1 }, (_, i) => (
                    <div key={i} style={{ height: 8, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 6 }}>
                      <span style={{ fontSize: 6, opacity: 0.6 }}>{config.habits.length - i}</span>
                    </div>
                  ))}
                </div>
              </td>
              {Array.from({ length: daysInMonth }, (_, i) => (
                <td key={i} style={{ padding: 0, verticalAlign: 'top', borderLeft: `0.5px solid ${theme.border}`, borderBottom: `0.5px solid ${theme.border}` }}>
                  <div style={{ display: 'flex', flexDirection: 'column', height: (config.habits.length + 1) * 8 }}>
                    {Array.from({ length: config.habits.length + 1 }, (_, j) => (
                      <div key={j} style={{ height: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <div style={{ width: 3, height: 3, borderRadius: '50%', backgroundColor: theme.text, opacity: 0.5 }} />
                      </div>
                    ))}
                  </div>
                </td>
              ))}
              <td style={{ fontSize: 5, textAlign: 'center', opacity: 0.5, borderLeft: `0.5px solid ${theme.border}`, borderRight: `0.5px solid ${theme.border}`, borderBottom: `0.5px solid ${theme.border}`, verticalAlign: 'bottom', paddingBottom: 4, width: 20 }}>Peak</td>
            </tr>
          )}
          {config.showGraph && (
            <tr>
              <td colSpan={daysInMonth + 2} style={{ padding: '4px 0', textAlign: 'center' }}>
                <span style={{ fontSize: 6, opacity: 0.5, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                  <BarChart3 size={8} style={{ color: theme.accent }} /> Daily Progress Graph
                </span>
              </td>
            </tr>
          )}
        </tbody>
      </table>
      <div style={{ marginTop: 8, display: 'flex', gap: 8, fontSize: 7 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '3px 6px', backgroundColor: theme.light, border: `1px solid ${theme.border}`, borderRadius: 3 }}>
          <span style={{ fontWeight: 500 }}>Legend:</span>
          <div style={{ width: 6, height: 6, backgroundColor: theme.accent, borderRadius: 1 }} /> Done
          <div style={{ width: 6, height: 6, border: `1px solid ${theme.border}`, borderRadius: 1 }} /> Not Done
        </div>
      </div>
      {config.showNotes && (
        <div style={{ marginTop: 6, padding: 6, backgroundColor: theme.light, border: `1px solid ${theme.border}`, borderRadius: 3, fontSize: 7 }}>
          <div style={{ fontWeight: 500, marginBottom: 3 }}>Notes</div>
          <div style={{ height: 10, borderBottom: `1px solid ${theme.border}` }} />
        </div>
      )}
      
      {/* Reflection Section */}
      {config.showReflection && (
        <div style={{ marginTop: 6, padding: 6, backgroundColor: theme.light, border: `1px solid ${theme.border}`, borderRadius: 3 }}>
          <div style={{ fontSize: 8, fontWeight: 600, marginBottom: 4, color: theme.accent }}>Monthly Reflection</div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 6, marginBottom: 2 }}>What went well?</div>
              <div style={{ height: 8, borderBottom: `1px solid ${theme.border}` }} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 6, marginBottom: 2 }}>What to improve?</div>
              <div style={{ height: 8, borderBottom: `1px solid ${theme.border}` }} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 6, marginBottom: 2 }}>Next month focus?</div>
              <div style={{ height: 8, borderBottom: `1px solid ${theme.border}` }} />
            </div>
          </div>
        </div>
      )}
      
      <div style={{ marginTop: 6, textAlign: 'center', fontSize: 7, opacity: 0.4, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
        <CheckSquare size={10} style={{ color: theme.accent }} />
        <span>dailyhabitos.online</span>
      </div>
    </div>
  ))
  MonthlyPreview.displayName = 'MonthlyPreview'

  const YearlyPreview = memo(() => {
    const habit = config.habits[config.selectedHabitIndex] || config.habits[0]
    const isMinimal = config.theme === 'minimal'
    
    const GridCell = ({ day, isWknd }: { day: number; isWknd: boolean }) => {
      const bg = config.showWeekends && isWknd ? theme.light : 'transparent'
      if (config.gridStyle === 'circle') {
        return (
          <div style={{ aspectRatio: '1', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: bg }}>
            <div style={{ width: 12, height: 12, borderRadius: '50%', border: `0.5px solid ${theme.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 5 }}>{day}</div>
          </div>
        )
      }
      if (config.gridStyle === 'dot') {
        return (
          <div style={{ aspectRatio: '1', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: bg, gap: 1 }}>
            <span style={{ fontSize: 5 }}>{day}</span>
            <div style={{ width: 4, height: 4, borderRadius: '50%', backgroundColor: theme.border }} />
          </div>
        )
      }
      return (
        <div style={{ aspectRatio: '1', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: bg }}>
          <div style={{ width: 12, height: 12, border: `0.5px solid ${theme.border}`, borderRadius: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 5 }}>{day}</div>
        </div>
      )
    }
    
    return (
      <div style={{ width: 595, height: 842, backgroundColor: theme.bg, color: theme.text, padding: 24, fontFamily: 'system-ui', boxSizing: 'border-box', position: 'relative' }}>
        {/* Instagram ID - Top Right */}
        {config.instagramId && (
          <div style={{ position: 'absolute', top: 24, right: 24, fontSize: 8, color: theme.accent, opacity: 0.7 }}>
            @{config.instagramId.replace('@', '')}
          </div>
        )}
        
        <div style={{ textAlign: 'center', marginBottom: 12, borderBottom: `1px solid ${theme.accent}`, paddingBottom: 8 }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: theme.accent }}>{config.customTitle || config.year}</div>
          <div style={{ fontSize: 10, opacity: 0.6, marginTop: 2 }}>{habit?.name || 'Yearly Habit Tracker'}</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          {MONTHS.map((monthName, monthIdx) => {
            const days = getDaysInMonth(monthIdx, config.year)
            const firstDay = new Date(config.year, monthIdx, 1).getDay()
            return (
              <div key={monthName} style={{ border: `0.5px solid ${theme.border}`, borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ backgroundColor: isMinimal ? theme.light : theme.accent, padding: 4, textAlign: 'center' }}>
                  <span style={{ fontSize: 9, fontWeight: 600, color: isMinimal ? theme.text : theme.bg }}>{monthName}</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', backgroundColor: theme.light }}>
                  {DAYS.map((d, i) => (
                    <div key={i} style={{ fontSize: 5, textAlign: 'center', padding: 2, color: i === 0 || i === 6 ? theme.accent : theme.text, opacity: 0.6 }}>{d}</div>
                  ))}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', padding: 2, gap: 1 }}>
                  {Array.from({ length: firstDay }, (_, i) => <div key={`e${i}`} />)}
                  {Array.from({ length: days }, (_, i) => {
                    const d = new Date(config.year, monthIdx, i + 1)
                    const isWknd = d.getDay() === 0 || d.getDay() === 6
                    return <GridCell key={i} day={i + 1} isWknd={isWknd} />
                  })}
                </div>
              </div>
            )
          })}
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 12, fontSize: 8 }}>
          <div style={{ padding: '4px 10px', backgroundColor: theme.light, border: `0.5px solid ${theme.border}`, borderRadius: 3 }}>Total: ____ / 365</div>
          <div style={{ padding: '4px 10px', backgroundColor: theme.light, border: `0.5px solid ${theme.border}`, borderRadius: 3 }}>Best Streak: ____</div>
          <div style={{ padding: '4px 10px', backgroundColor: theme.light, border: `0.5px solid ${theme.border}`, borderRadius: 3 }}>Rate: ____%</div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 8, fontSize: 7 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <div style={{ width: 10, height: 10, border: `1px solid ${theme.border}`, borderRadius: 1 }} /> Not Done
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <div style={{ width: 10, height: 10, backgroundColor: theme.accent, borderRadius: 1 }} /> Done
          </div>
        </div>
        <div style={{ marginTop: 10, textAlign: 'center', fontSize: 7, opacity: 0.4, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
          <CheckSquare size={10} style={{ color: theme.accent }} />
          <span>dailyhabitos.online</span>
        </div>
      </div>
    )
  })
  YearlyPreview.displayName = 'YearlyPreview'

  const fileName = `habit-tracker-${config.template === 'monthly' ? `${MONTHS[config.month].toLowerCase()}-` : ''}${config.year}.pdf`
  const download = async () => {
    setPdf('making')
    try {
      const { makePdf } = await import('./pdf')
      const address = URL.createObjectURL(await makePdf(config))
      const link = Object.assign(document.createElement('a'), { href: address, download: fileName })
      link.click()
      setTimeout(() => URL.revokeObjectURL(address), 60_000)
      setPdf('ready')
    } catch (error) {
      console.error('The PDF could not be made', error)
      setPdf('failed')
    }
  }
  const choice = (selected: boolean) =>
    `rounded-xl border p-3 text-center text-sm font-medium transition-colors ${FOCUS} ${
      selected ? 'border-primary bg-primary/10' : 'border-border-hover text-foreground/70 hover:border-primary/40 hover:text-foreground'
    }`

  return (
    <SitePage>
      <PageHero title="Print a tracker with your own habits on it" tone="morning">
        <p>Fill in the form, check the preview, and save it as an A4 PDF. Free, and you do not need an account.</p>
      </PageHero>

      <section aria-label="Tracker maker" className="grid gap-6 lg:grid-cols-[21rem_minmax(0,1fr)]">
        <div className={`${CARD} min-w-0 space-y-7 p-5`}>
          <fieldset>
            <legend className={LEGEND}>Page</legend>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" aria-pressed={config.template === 'monthly'} onClick={() => update({ template: 'monthly' })} className={choice(config.template === 'monthly')}>
                <Calendar size={20} className="mx-auto mb-1.5" aria-hidden />One month
              </button>
              <button type="button" aria-pressed={config.template === 'yearly'} onClick={() => update({ template: 'yearly' })} className={choice(config.template === 'yearly')}>
                <CalendarRange size={20} className="mx-auto mb-1.5" aria-hidden />Whole year
              </button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {config.template === 'monthly' && (
                <select aria-label="Month" value={config.month} onChange={e => update({ month: parseInt(e.target.value) })} className={INPUT}>
                  {MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}
                </select>
              )}
              <select aria-label="Year" value={config.year} onChange={e => update({ year: parseInt(e.target.value) })} className={`${INPUT} ${config.template === 'yearly' ? 'col-span-2' : ''}`}>
                {Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - 2 + i).map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <label className="mt-3 block text-sm text-foreground/70">
              Title
              <input type="text" value={config.customTitle} onChange={e => update({ customTitle: e.target.value })} placeholder={config.template === 'monthly' ? `${MONTHS[config.month]} ${config.year}` : `${config.year}`} className={`${INPUT} mt-1.5`} />
            </label>
          </fieldset>

          <fieldset>
            <legend className={LEGEND}>{config.template === 'monthly' ? `Habits, ${config.habits.length} of 10` : 'Which habit is this year for?'}</legend>
            <ul className="space-y-2">
              {config.habits.map((habit, idx) => {
                const Icon = getIcon(habit.icon)
                const selected = config.template === 'yearly' && config.selectedHabitIndex === idx
                return (
                  <li key={habit.id} className={`flex items-center gap-2 rounded-xl border p-2 ${selected ? 'border-primary bg-primary/10' : 'border-border-hover'}`}>
                    <button type="button" aria-label={`Change the icon of ${habit.name || `habit ${idx + 1}`}`} onClick={() => setIconPicker(habit.id)} className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ${FOCUS}`}>
                      <Icon size={18} />
                    </button>
                    <input type="text" aria-label={`Habit ${idx + 1}`} value={habit.name} onChange={e => updateHabit(habit.id, { name: e.target.value })} placeholder={`Habit ${idx + 1}`} className="min-w-0 flex-1 rounded bg-transparent px-1 py-1.5 text-sm font-medium outline-none placeholder:text-foreground/70 focus:ring-2 focus:ring-primary/40" />
                    {config.template === 'yearly' ? (
                      <button type="button" aria-pressed={selected} onClick={() => update({ selectedHabitIndex: idx })} className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${selected ? 'bg-primary text-white' : 'bg-surface hover:bg-surface-secondary'} ${FOCUS}`}>
                        {selected ? 'Used' : 'Use'}
                      </button>
                    ) : (
                      <button type="button" aria-label={`Remove ${habit.name || `habit ${idx + 1}`}`} onClick={() => removeHabit(habit.id)} className={`rounded-lg p-2 text-foreground/70 hover:bg-surface hover:text-foreground ${FOCUS}`}>
                        <X size={16} />
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
            {config.habits.length < 10 && (
              <button type="button" onClick={addHabit} className={`mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-foreground/25 p-3 text-sm font-medium text-foreground/70 hover:border-primary hover:text-foreground ${FOCUS}`}>
                <Plus size={16} aria-hidden />Add a habit
              </button>
            )}
          </fieldset>

          <fieldset>
            <legend className={LEGEND}>Look</legend>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(THEMES) as Array<keyof typeof THEMES>).map(t => (
                <button key={t} type="button" aria-pressed={config.theme === t} onClick={() => update({ theme: t })} className={`rounded-xl border p-2.5 text-xs font-medium capitalize ${FOCUS} ${config.theme === t ? 'border-primary ring-2 ring-primary/40' : 'border-foreground/15'}`} style={{ backgroundColor: THEMES[t].bg, color: THEMES[t].text }}>
                  <i className="mx-auto mb-1.5 block h-2 w-8 rounded-full" style={{ backgroundColor: THEMES[t].accent }} aria-hidden />
                  {t}
                </button>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {([['box', Square], ['circle', Circle], ['dot', CircleDot]] as const).map(([value, Icon]) => (
                <button key={value} type="button" aria-pressed={config.gridStyle === value} onClick={() => update({ gridStyle: value })} className={`${choice(config.gridStyle === value)} capitalize`}>
                  <Icon size={16} className="mx-auto mb-1" aria-hidden />{value}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className={LEGEND}>Also show</legend>
            <div className="space-y-1">
              {(config.template === 'monthly' ? OPTIONS : OPTIONS.slice(0, 1)).map(([key, label]) => (
                <label key={key} className="flex cursor-pointer items-center gap-3 rounded-lg px-1 py-1.5 text-sm">
                  <input type="checkbox" checked={config[key]} onChange={e => update({ [key]: e.target.checked })} className="h-4 w-4 accent-[var(--primary)]" />
                  {label}
                </label>
              ))}
            </div>
            <label className="mt-3 block text-sm text-foreground/70">
              Your Instagram name, in the corner
              <input type="text" value={config.instagramId} onChange={e => update({ instagramId: e.target.value })} placeholder="Leave empty for none" className={`${INPUT} mt-1.5`} />
            </label>
          </fieldset>
        </div>

        <div className="min-w-0">
          <div className="space-y-4 lg:sticky lg:top-20">
            <div className="rounded-2xl border border-border bg-surface p-3 sm:p-6">
              <FitToWidth width={config.template === 'monthly' ? 842 : 595} height={config.template === 'monthly' ? 595 : 842}>
                {config.template === 'monthly' ? <MonthlyPreview /> : <YearlyPreview />}
              </FitToWidth>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={download} disabled={pdf === 'making'} className={`${PRIMARY} px-5 py-3 disabled:opacity-60`}>
                <Download size={18} aria-hidden />{pdf === 'making' ? 'Making the PDF' : 'Download PDF'}
              </button>
              <button type="button" onClick={() => setConfig({ ...config, habits: DEFAULT_HABITS, customTitle: '', selectedHabitIndex: 0 })} className={`${SECONDARY} px-5 py-3`}>
                <RotateCcw size={16} aria-hidden />Start over
              </button>
              <p className="text-sm text-foreground/65">A4, {config.template === 'monthly' ? 'landscape' : 'portrait'}. Print it from the PDF.</p>
              {pdf === 'failed' && <p role="alert" className="w-full text-sm text-accent-error">The PDF could not be made. Check your internet and try again.</p>}
            </div>
          </div>
        </div>
      </section>

      {iconPicker && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" onClick={() => setIconPicker(null)}>
          <div role="dialog" aria-modal="true" aria-label="Choose an icon" onClick={e => e.stopPropagation()} onKeyDown={e => { if (e.key === 'Escape') setIconPicker(null) }} className="w-full max-w-md rounded-2xl border border-border-hover bg-background p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold">Choose an icon</h2>
              <button type="button" autoFocus aria-label="Close" onClick={() => setIconPicker(null)} className={`rounded-lg p-2 hover:bg-surface ${FOCUS}`}><X size={18} /></button>
            </div>
            <div className="mb-4 flex flex-wrap gap-1.5">
              {Object.keys(ICONS).map(cat => (
                <button key={cat} type="button" aria-pressed={iconTab === cat} onClick={() => setIconTab(cat)} className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${FOCUS} ${iconTab === cat ? 'bg-primary text-white' : 'bg-surface hover:bg-surface-secondary'}`}>{cat}</button>
              ))}
            </div>
            <div className="grid max-h-56 grid-cols-7 gap-1.5 overflow-y-auto">
              {ICONS[iconTab]?.map(({ id, icon: Icon }) => (
                <button key={id} type="button" aria-label={id} onClick={() => { updateHabit(iconPicker, { icon: id }); setIconPicker(null) }} className={`flex aspect-square items-center justify-center rounded-lg hover:bg-surface ${FOCUS}`}>
                  <Icon size={20} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <section aria-labelledby="how">
        <SectionHead id="how" title="How to use a paper habit tracker" />
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className={`${CARD} p-5`}>
              <span className="text-2xl font-bold text-primary" aria-hidden>{i + 1}</span>
              <h3 className="mt-2 font-semibold">{title}</h3>
              <p className="mt-1 text-[15px] leading-relaxed text-foreground/70">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="questions">
        <SectionHead id="questions" title="Questions about the printable" />
        <div className="mt-6"><Faq items={QUESTIONS} /></div>
      </section>
    </SitePage>
  )
}

const LEGEND = 'mb-3 text-sm font-semibold'
const INPUT = 'w-full rounded-xl border border-border-hover bg-background px-3 py-2.5 text-sm placeholder:text-foreground/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30'

const OPTIONS = [
  ['showWeekends', 'Weekends shaded'],
  ['showGraph', 'A graph to draw your progress'],
  ['showNotes', 'Room for notes'],
  ['showQuote', 'A quote'],
  ['showGoal', 'A goal for the month'],
  ['showReflection', 'Questions for the last day'],
  ['showMiniCalendar', 'Next month, small'],
] as const

const STEPS = [
  ['Hang it where it happens', 'Next to the kettle, inside the wardrobe door, above the desk. You should see it without looking for it.'],
  ['Colour one square a day', 'Do it at the same moment each evening. If you were away, leave the square empty and carry on.'],
  ['Read it on the last day', 'Look for empty rows and empty columns. Change one thing, then print the next month.'],
]

const QUESTIONS: Question[] = [
  { q: 'Is the PDF really free?', a: 'Yes. There is no account, no email address and no limit on how many you make.' },
  { q: 'Which paper size is it?', a: 'A4. The month is landscape, with a row for each habit. The year is portrait, with all twelve months for one habit. On US Letter paper, choose "fit to page" when you print.' },
  { q: 'Can I use it in a bullet journal?', a: 'Yes. Print it at 70% to get an A5 page, which fits most dotted notebooks. The dot and circle styles look closest to a hand-drawn spread.' },
  { q: 'Can I make a 30-day tracker?', a: 'Choose a month with 30 days, or simply stop after day 30 in any other month.' },
  { q: 'Do you see what I type?', a: 'No. The PDF is made in your browser, and your habits are not sent to us.' },
]

/** Scales a page of a fixed size down to the space there is. */
function FitToWidth({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)

  useEffect(() => {
    const el = box.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setScale(Math.min(1, entry.contentRect.width / width)))
    observer.observe(el)
    return () => observer.disconnect()
  }, [width])

  return (
    <div ref={box} style={{ height: height * scale }} className="overflow-hidden">
      <div style={{ width, height, transform: `scale(${scale})`, transformOrigin: 'top left', marginLeft: `max(0px, calc((100% - ${width * scale}px) / 2))` }} className="shadow-lg">
        {children}
      </div>
    </div>
  )
}
