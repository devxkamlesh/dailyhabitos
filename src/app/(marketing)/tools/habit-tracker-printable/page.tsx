'use client'

import { useState, memo, useCallback } from 'react'
import dynamic from 'next/dynamic'
import { 
  Download, Printer, Plus, X, RotateCcw, ZoomIn, ZoomOut,
  Calendar, BarChart3, CalendarRange,
  Circle, Square, CircleDot, Settings2, Palette, FileText, Info, Sparkles, CheckSquare,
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

const PDFDownloadLink = dynamic(
  () => import('@react-pdf/renderer').then(mod => mod.PDFDownloadLink),
  { ssr: false, loading: () => <span className="px-4 py-2 text-sm bg-primary/50 text-white rounded-lg">Loading...</span> }
)

interface Habit {
  id: string
  name: string
  icon: string
}

interface TrackerConfig {
  template: 'monthly' | 'yearly'
  month: number
  year: number
  habits: Habit[]
  theme: 'minimal' | 'pastel' | 'nature' | 'ocean' | 'warm' | 'dark'
  gridStyle: 'box' | 'circle' | 'dot'
  showWeekends: boolean
  showGraph: boolean
  showNotes: boolean
  customTitle: string
  showQuote: boolean
  showGoal: boolean
  showReflection: boolean
  showMiniCalendar: boolean
  selectedHabitIndex: number
  instagramId: string
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 
                'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

const THEMES = {
  minimal: { bg: '#ffffff', text: '#111111', accent: '#000000', border: '#dddddd', light: '#f5f5f5' },
  pastel: { bg: '#fefefe', text: '#333333', accent: '#8b5cf6', border: '#e9d5ff', light: '#faf5ff' },
  nature: { bg: '#fefefe', text: '#166534', accent: '#22c55e', border: '#bbf7d0', light: '#f0fdf4' },
  ocean: { bg: '#fefefe', text: '#1e40af', accent: '#3b82f6', border: '#bfdbfe', light: '#eff6ff' },
  warm: { bg: '#fffbeb', text: '#92400e', accent: '#f59e0b', border: '#fde68a', light: '#fef3c7' },
  dark: { bg: '#1a1a1a', text: '#f5f5f5', accent: '#a855f7', border: '#404040', light: '#262626' },
}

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

const MOTIVATIONAL_QUOTES = [
  "Small daily improvements lead to stunning results.",
  "Consistency is the key to success.",
  "Your habits shape your future.",
  "Progress, not perfection.",
  "One day at a time.",
  "Build habits, build life.",
  "Every day is a fresh start.",
  "Discipline equals freedom.",
]

const getQuoteForMonth = (month: number) => MOTIVATIONAL_QUOTES[month % MOTIVATIONAL_QUOTES.length]

const DEFAULT_HABITS: Habit[] = [
  { id: '1', name: 'Drink Water', icon: 'droplets' },
  { id: '2', name: 'Exercise', icon: 'dumbbell' },
  { id: '3', name: 'Read', icon: 'book' },
  { id: '4', name: 'Meditate', icon: 'wind' },
  { id: '5', name: 'Sleep 8h', icon: 'bed' },
]

const getDaysInMonth = (month: number, year: number) => new Date(year, month + 1, 0).getDate()

// PDF Components
import { Document, Page, View, Text, StyleSheet, Svg, Circle as SvgCircle, Rect, Line } from '@react-pdf/renderer'

const createPDFStyles = (theme: typeof THEMES.minimal) => StyleSheet.create({
  page: { padding: 30, backgroundColor: theme.bg, fontFamily: 'Helvetica' },
  title: { fontSize: 24, fontWeight: 'bold', color: theme.accent, textAlign: 'center', marginBottom: 4 },
  subtitle: { fontSize: 9, color: theme.text, opacity: 0.5, textAlign: 'center', marginBottom: 16 },
  table: { width: '100%', marginBottom: 12 },
  headerRow: { flexDirection: 'row', backgroundColor: theme.light, borderBottomWidth: 1, borderBottomColor: theme.border },
  row: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: theme.border, minHeight: 22 },
  habitCell: { width: 80, padding: 4, fontSize: 8, fontWeight: 'bold' },
  dayCell: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 2 },
  dayHeader: { fontSize: 7, textAlign: 'center' },
  dayNum: { fontSize: 8, textAlign: 'center' },
  totalCell: { width: 24, alignItems: 'center', justifyContent: 'center' },
  footer: { flexDirection: 'row', gap: 8, marginTop: 12 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: '4 8', backgroundColor: theme.light, borderWidth: 0.5, borderColor: theme.border, borderRadius: 4 },
  legendText: { fontSize: 7 },
  notes: { marginTop: 10, padding: 8, backgroundColor: theme.light, borderWidth: 0.5, borderColor: theme.border, borderRadius: 4 },
  notesTitle: { fontSize: 8, fontWeight: 'bold', marginBottom: 4 },
  notesLine: { height: 12, borderBottomWidth: 0.5, borderBottomColor: theme.border },
  branding: { marginTop: 10, fontSize: 6, color: theme.text, opacity: 0.3, textAlign: 'center' },
  graphRow: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: theme.accent, minHeight: 70 },
  graphLabel: { width: 80, padding: 4 },
  graphLabelTitle: { fontSize: 8, fontWeight: 'bold', marginBottom: 4 },
  graphLabelNum: { fontSize: 6, color: theme.text, opacity: 0.5 },
  graphCell: { flex: 1, borderLeftWidth: 0.5, borderLeftColor: theme.border },
})

const PDFCell = ({ style, theme }: { style: 'box' | 'circle' | 'dot'; theme: typeof THEMES.minimal }) => {
  if (style === 'circle') return <Svg width={12} height={12}><SvgCircle cx={6} cy={6} r={5} stroke={theme.border} strokeWidth={1} fill="none" /></Svg>
  if (style === 'dot') return <Svg width={12} height={12}><SvgCircle cx={6} cy={6} r={2} fill={theme.border} /></Svg>
  return <Svg width={12} height={12}><Rect x={1} y={1} width={10} height={10} stroke={theme.border} strokeWidth={1} fill="none" rx={1} /></Svg>
}


const MonthlyPDF = ({ config }: { config: TrackerConfig }) => {
  const theme = THEMES[config.theme]
  const styles = createPDFStyles(theme)
  const daysInMonth = getDaysInMonth(config.month, config.year)
  
  return (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <Text style={styles.title}>{config.customTitle || `${MONTHS[config.month]} ${config.year}`}</Text>
        <Text style={styles.subtitle}>Habit Tracker</Text>
        
        {/* Instagram ID - Top Right */}
        {config.instagramId && (
          <View style={{ position: 'absolute', top: 30, right: 30 }}>
            <Text style={{ fontSize: 7, color: theme.accent, opacity: 0.7 }}>@{config.instagramId.replace('@', '')}</Text>
          </View>
        )}
        
        {/* Motivational Quote */}
        {config.showQuote && (
          <View style={{ marginBottom: 10, padding: 6, backgroundColor: theme.light, borderRadius: 4, borderLeftWidth: 3, borderLeftColor: theme.accent }}>
            <Text style={{ fontSize: 8, fontStyle: 'italic', color: theme.text, opacity: 0.7 }}>"{getQuoteForMonth(config.month)}"</Text>
          </View>
        )}
        
        {/* Monthly Goal */}
        {config.showGoal && (
          <View style={{ marginBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ fontSize: 8, fontWeight: 'bold', color: theme.accent }}>Monthly Goal:</Text>
            <View style={{ flex: 1, borderBottomWidth: 1, borderBottomColor: theme.border, height: 12 }} />
          </View>
        )}
        
        <View style={styles.table}>
          <View style={styles.headerRow}>
            <View style={styles.habitCell}><Text>Habit</Text></View>
            {Array.from({ length: daysInMonth }, (_, i) => {
              const d = new Date(config.year, config.month, i + 1)
              const isWknd = d.getDay() === 0 || d.getDay() === 6
              return (
                <View key={i} style={[styles.dayCell, isWknd && config.showWeekends ? { backgroundColor: theme.light } : {}]}>
                  <Text style={[styles.dayHeader, { opacity: 0.4 }]}>{DAYS[d.getDay()]}</Text>
                  <Text style={styles.dayNum}>{i + 1}</Text>
                </View>
              )
            })}
            <View style={styles.totalCell}><Text style={{ fontSize: 8 }}>✓</Text></View>
          </View>
          
          {config.habits.map((habit, idx) => (
            <View key={habit.id} style={styles.row}>
              <View style={styles.habitCell}>
                <Text style={{ fontSize: 8 }}>{habit.name || `Habit ${idx + 1}`}</Text>
              </View>
              {Array.from({ length: daysInMonth }, (_, i) => {
                const d = new Date(config.year, config.month, i + 1)
                const isWknd = d.getDay() === 0 || d.getDay() === 6
                return (
                  <View key={i} style={[styles.dayCell, isWknd && config.showWeekends ? { backgroundColor: theme.light } : {}]}>
                    <PDFCell style={config.gridStyle} theme={theme} />
                  </View>
                )
              })}
              <View style={styles.totalCell}>
                <Svg width={16} height={10}><Rect x={0} y={0} width={16} height={10} stroke={theme.border} strokeWidth={1} fill="none" rx={2} /></Svg>
              </View>
            </View>
          ))}
          
          {config.showGraph && (
            <View style={[styles.graphRow, { borderWidth: 0.5, borderColor: theme.border, borderTopWidth: 1, borderTopColor: theme.accent, minHeight: (config.habits.length + 1) * 8 + 10 }]}>
              <View style={{ width: 50, borderRightWidth: 0.5, borderRightColor: theme.border }}>
                {Array.from({ length: config.habits.length + 1 }, (_, i) => (
                  <View key={i} style={{ height: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 4 }}>
                    <Text style={{ fontSize: 5, opacity: 0.6 }}>{config.habits.length - i}</Text>
                  </View>
                ))}
              </View>
              {Array.from({ length: daysInMonth }, (_, i) => (
                <View key={i} style={{ flex: 1, borderRightWidth: 0.5, borderRightColor: theme.border }}>
                  {Array.from({ length: config.habits.length + 1 }, (_, j) => (
                    <View key={j} style={{ height: 8, alignItems: 'center', justifyContent: 'center' }}>
                      <Svg width={4} height={4}>
                        <SvgCircle cx={2} cy={2} r={1.5} fill={theme.text} opacity={0.5} />
                      </Svg>
                    </View>
                  ))}
                </View>
              ))}
              <View style={{ width: 20, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 4 }}>
                <Text style={{ fontSize: 5, opacity: 0.5 }}>Peak</Text>
              </View>
            </View>
          )}
          
          {config.showGraph && (
            <View style={{ alignItems: 'center', marginTop: 6, marginBottom: 4 }}>
              <Text style={{ fontSize: 6, opacity: 0.5 }}>Daily Progress Graph</Text>
            </View>
          )}
        </View>
        
        <View style={styles.footer}>
          <View style={styles.legend}>
            <Text style={styles.legendText}>Legend:</Text>
            <Svg width={8} height={8}><Rect x={0} y={0} width={8} height={8} fill={theme.accent} rx={1} /></Svg>
            <Text style={styles.legendText}>Done</Text>
            <Svg width={8} height={8}><Rect x={0} y={0} width={8} height={8} stroke={theme.border} strokeWidth={1} fill="none" rx={1} /></Svg>
            <Text style={styles.legendText}>Not Done</Text>
          </View>
        </View>
        
        {/* Mini Calendar for Next Month */}
        {config.showMiniCalendar && (
          <View style={{ position: 'absolute', top: 50, right: 30, width: 70, borderWidth: 0.5, borderColor: theme.border, borderRadius: 3 }}>
            <View style={{ backgroundColor: theme.accent, padding: 2 }}>
              <Text style={{ fontSize: 5, fontWeight: 'bold', color: theme.bg, textAlign: 'center' }}>{MONTHS[(config.month + 1) % 12]}</Text>
            </View>
            <View style={{ flexDirection: 'row', backgroundColor: theme.light }}>
              {DAYS.map((d, i) => <View key={i} style={{ flex: 1 }}><Text style={{ fontSize: 3, textAlign: 'center' }}>{d}</Text></View>)}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', padding: 1 }}>
              {Array.from({ length: new Date(config.year, (config.month + 1) % 12, 1).getDay() }, (_, i) => <View key={`e${i}`} style={{ width: '14.28%' }} />)}
              {Array.from({ length: getDaysInMonth((config.month + 1) % 12, config.year) }, (_, i) => (
                <View key={i} style={{ width: '14.28%', alignItems: 'center', padding: 0.5 }}>
                  <Text style={{ fontSize: 3 }}>{i + 1}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
        
        {config.showNotes && (
          <View style={styles.notes}>
            <Text style={styles.notesTitle}>Notes</Text>
            <View style={styles.notesLine} />
          </View>
        )}
        
        {/* Reflection Section */}
        {config.showReflection && (
          <View style={{ marginTop: 8, padding: 8, backgroundColor: theme.light, borderWidth: 1, borderColor: theme.border, borderRadius: 4 }}>
            <Text style={{ fontSize: 8, fontWeight: 'bold', marginBottom: 6, color: theme.accent }}>Monthly Reflection</Text>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 6, marginBottom: 2 }}>What went well?</Text>
                <View style={{ height: 10, borderBottomWidth: 1, borderBottomColor: theme.border }} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 6, marginBottom: 2 }}>What to improve?</Text>
                <View style={{ height: 10, borderBottomWidth: 1, borderBottomColor: theme.border }} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 6, marginBottom: 2 }}>Next month focus?</Text>
                <View style={{ height: 10, borderBottomWidth: 1, borderBottomColor: theme.border }} />
              </View>
            </View>
          </View>
        )}
        
        <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
          <Svg width={10} height={10} viewBox="0 0 24 24">
            <Rect x={3} y={5} width={18} height={14} rx={2} stroke={theme.accent} strokeWidth={2} fill="none" />
            <Line x1={9} y1={12} x2={11} y2={14} stroke={theme.accent} strokeWidth={2} />
            <Line x1={11} y1={14} x2={15} y2={10} stroke={theme.accent} strokeWidth={2} />
          </Svg>
          <Text style={{ fontSize: 7, color: theme.text, opacity: 0.4 }}>dailyhabitos.online</Text>
        </View>
      </Page>
    </Document>
  )
}

const YearlyPDF = ({ config }: { config: TrackerConfig }) => {
  const theme = THEMES[config.theme]
  const styles = createPDFStyles(theme)
  const habit = config.habits[config.selectedHabitIndex] || config.habits[0]
  const isMinimal = config.theme === 'minimal'
  
  // Grid cell based on style
  const GridCell = ({ day }: { day: number }) => {
    if (config.gridStyle === 'circle') {
      return (
        <View style={{ width: 12, height: 12, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={12} height={12}><SvgCircle cx={6} cy={6} r={5} stroke={theme.border} strokeWidth={0.5} fill="none" /></Svg>
          <Text style={{ fontSize: 4, position: 'absolute' }}>{day}</Text>
        </View>
      )
    }
    if (config.gridStyle === 'dot') {
      return (
        <View style={{ width: 12, height: 12, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={12} height={12}><SvgCircle cx={6} cy={6} r={2} fill={theme.border} /></Svg>
          <Text style={{ fontSize: 4, position: 'absolute', marginTop: -8 }}>{day}</Text>
        </View>
      )
    }
    return (
      <View style={{ width: 12, height: 12, borderWidth: 0.5, borderColor: theme.border, borderRadius: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 5 }}>{day}</Text>
      </View>
    )
  }
  
  return (
    <Document>
      <Page size="A4" orientation="portrait" style={styles.page}>
        <Text style={[styles.title, { fontSize: 28 }]}>{config.customTitle || config.year}</Text>
        <Text style={[styles.subtitle, { marginBottom: 12 }]}>{habit?.name || 'Yearly Habit Tracker'}</Text>
        
        {/* Instagram ID - Top Right */}
        {config.instagramId && (
          <View style={{ position: 'absolute', top: 30, right: 30 }}>
            <Text style={{ fontSize: 7, color: theme.accent, opacity: 0.7 }}>@{config.instagramId.replace('@', '')}</Text>
          </View>
        )}
        
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {MONTHS.map((monthName, monthIdx) => {
            const days = getDaysInMonth(monthIdx, config.year)
            const firstDay = new Date(config.year, monthIdx, 1).getDay()
            return (
              <View key={monthName} style={{ width: '31%', borderWidth: 0.5, borderColor: theme.border, borderRadius: 4, marginBottom: 8 }}>
                <View style={{ backgroundColor: isMinimal ? theme.light : theme.accent, padding: 4 }}>
                  <Text style={{ fontSize: 9, fontWeight: 'bold', color: isMinimal ? theme.text : theme.bg, textAlign: 'center' }}>{monthName}</Text>
                </View>
                <View style={{ flexDirection: 'row', backgroundColor: theme.light }}>
                  {DAYS.map((d, i) => (
                    <View key={i} style={{ flex: 1, padding: 2 }}>
                      <Text style={{ fontSize: 5, textAlign: 'center', color: i === 0 || i === 6 ? theme.accent : theme.text, opacity: 0.6 }}>{d}</Text>
                    </View>
                  ))}
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', padding: 2 }}>
                  {Array.from({ length: firstDay }, (_, i) => <View key={`e${i}`} style={{ width: '14.28%', aspectRatio: 1 }} />)}
                  {Array.from({ length: days }, (_, i) => {
                    const d = new Date(config.year, monthIdx, i + 1)
                    const isWknd = d.getDay() === 0 || d.getDay() === 6
                    return (
                      <View key={i} style={{ width: '14.28%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: isWknd && config.showWeekends ? theme.light : 'transparent' }}>
                        <GridCell day={i + 1} />
                      </View>
                    )
                  })}
                </View>
              </View>
            )
          })}
        </View>
        
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12, marginTop: 8 }}>
          <View style={[styles.legend, { padding: '4 10' }]}><Text style={{ fontSize: 8 }}>Total: ____ / 365</Text></View>
          <View style={[styles.legend, { padding: '4 10' }]}><Text style={{ fontSize: 8 }}>Best Streak: ____</Text></View>
          <View style={[styles.legend, { padding: '4 10' }]}><Text style={{ fontSize: 8 }}>Rate: ____%</Text></View>
        </View>
        
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10, marginTop: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Svg width={10} height={10}><Rect x={0} y={0} width={10} height={10} stroke={theme.border} strokeWidth={1} fill="none" rx={1} /></Svg>
            <Text style={{ fontSize: 7 }}>Not Done</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Svg width={10} height={10}><Rect x={0} y={0} width={10} height={10} fill={theme.accent} rx={1} /></Svg>
            <Text style={{ fontSize: 7 }}>Done</Text>
          </View>
        </View>
        
        <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
          <Svg width={10} height={10} viewBox="0 0 24 24">
            <Rect x={3} y={5} width={18} height={14} rx={2} stroke={theme.accent} strokeWidth={2} fill="none" />
            <Line x1={9} y1={12} x2={11} y2={14} stroke={theme.accent} strokeWidth={2} />
            <Line x1={11} y1={14} x2={15} y2={10} stroke={theme.accent} strokeWidth={2} />
          </Svg>
          <Text style={{ fontSize: 7, color: theme.text, opacity: 0.4 }}>dailyhabitos.online</Text>
        </View>
      </Page>
    </Document>
  )
}


// Main Component
export default function PrintableHabitTrackerPage() {
  const [zoom, setZoom] = useState(100)
  const [iconPicker, setIconPicker] = useState<string | null>(null)
  const [iconTab, setIconTab] = useState('Health')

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

  const IconPickerModal = ({ habitId }: { habitId: string }) => (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setIconPicker(null)}>
      <div className="bg-card border border-border rounded-xl p-4 w-96 max-h-96 overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-3">
          <span className="font-semibold">Choose Icon</span>
          <button onClick={() => setIconPicker(null)} className="p-1 hover:bg-surface rounded"><X size={16} /></button>
        </div>
        <div className="flex flex-wrap gap-1 mb-3">
          {Object.keys(ICONS).map(cat => (
            <button key={cat} onClick={() => setIconTab(cat)} className={`px-2 py-1 text-xs rounded ${iconTab === cat ? 'bg-primary text-white' : 'bg-surface hover:bg-surface-secondary'}`}>{cat}</button>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-2 max-h-48 overflow-y-auto">
          {ICONS[iconTab]?.map(item => {
            const IconComp = item.icon
            return (
              <button key={item.id} onClick={() => { updateHabit(habitId, { icon: item.id }); setIconPicker(null) }} className="p-2 rounded hover:bg-surface">
                <IconComp size={18} />
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )


  return (
    <div className="min-h-screen bg-surface">
      {/* Top Bar */}
      <div className="h-14 bg-card border-b border-border flex items-center justify-between px-4 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <FileText size={20} className="text-primary" />
          <h1 className="font-semibold">Printable Habit Tracker</h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-surface rounded-lg px-2 py-1">
            <button onClick={() => setZoom(Math.max(50, zoom - 25))} className="p-1 hover:bg-card rounded" disabled={zoom <= 50}>
              <ZoomOut size={16} className={zoom <= 50 ? 'opacity-30' : ''} />
            </button>
            <span className="text-sm w-12 text-center font-medium">{zoom}%</span>
            <button onClick={() => setZoom(Math.min(200, zoom + 25))} className="p-1 hover:bg-card rounded" disabled={zoom >= 200}>
              <ZoomIn size={16} className={zoom >= 200 ? 'opacity-30' : ''} />
            </button>
          </div>
          <button onClick={() => setZoom(100)} className="text-xs px-2 py-1 hover:bg-surface rounded">Reset</button>
        </div>
      </div>

      <div className="flex">
        {/* Left Sidebar - Template & Habits */}
        <div className="w-72 border-r border-border bg-card h-[calc(100vh-56px)] overflow-y-auto sticky top-14">
          <div className="p-4 space-y-4">
            {/* Template Selection */}
            <div>
              <div className="flex items-center gap-2 text-sm font-medium mb-2 text-muted">
                <Calendar size={14} /> Template
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => update({ template: 'monthly' })} className={`p-3 rounded-lg border text-xs font-medium transition-all ${config.template === 'monthly' ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-surface'}`}>
                  <Calendar size={20} className="mx-auto mb-1" />Monthly
                </button>
                <button onClick={() => update({ template: 'yearly' })} className={`p-3 rounded-lg border text-xs font-medium transition-all ${config.template === 'yearly' ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-surface'}`}>
                  <CalendarRange size={20} className="mx-auto mb-1" />Yearly
                </button>
              </div>
            </div>

            {/* Date Selection */}
            <div>
              <div className="flex items-center gap-2 text-sm font-medium mb-2 text-muted">
                <Settings2 size={14} /> Date
              </div>
              <div className="grid grid-cols-2 gap-2">
                {config.template === 'monthly' && (
                  <select value={config.month} onChange={e => update({ month: parseInt(e.target.value) })} className="p-2 rounded-lg border border-border bg-surface text-sm">
                    {MONTHS.map((m, i) => <option key={i} value={i}>{m}</option>)}
                  </select>
                )}
                <select value={config.year} onChange={e => update({ year: parseInt(e.target.value) })} className={`p-2 rounded-lg border border-border bg-surface text-sm ${config.template === 'yearly' ? 'col-span-2' : ''}`}>
                  {Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - 2 + i).map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
            </div>

            {/* Custom Title */}
            <div>
              <label className="text-xs text-muted mb-1 block">Custom Title</label>
              <input type="text" value={config.customTitle} onChange={e => update({ customTitle: e.target.value })} placeholder={config.template === 'monthly' ? `${MONTHS[config.month]} ${config.year}` : `${config.year}`} className="w-full p-2 rounded-lg border border-border bg-surface text-sm" />
            </div>

            {/* Habits */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <span className="text-sm font-medium">Habits</span>
                  <p className="text-xs text-muted mt-0.5">Click icon to customize</p>
                </div>
                <span className="text-xs font-medium text-primary bg-primary/10 px-2.5 py-1 rounded-full">{config.habits.length}/10</span>
              </div>
              
              {/* Habit selector for yearly view */}
              {config.template === 'yearly' && config.habits.length > 0 && (
                <div className="mb-4 p-3 bg-primary/5 border border-primary/20 rounded-xl">
                  <label className="text-xs font-medium text-primary mb-2 block">🎯 Track for the year</label>
                  <select 
                    value={config.selectedHabitIndex} 
                    onChange={e => update({ selectedHabitIndex: parseInt(e.target.value) })}
                    className="w-full p-2.5 rounded-lg border border-border bg-card text-sm font-medium"
                  >
                    {config.habits.map((h, i) => (
                      <option key={h.id} value={i}>{h.name || `Habit ${i + 1}`}</option>
                    ))}
                  </select>
                </div>
              )}
              
              <div className="space-y-2">
                {config.habits.map((habit, idx) => {
                  const Icon = getIcon(habit.icon)
                  const isSelected = config.template === 'yearly' && config.selectedHabitIndex === idx
                  return (
                    <div 
                      key={habit.id} 
                      className={`flex items-center gap-3 p-3 rounded-xl group transition-all ${
                        isSelected 
                          ? 'bg-primary/10 border-2 border-primary/30 shadow-sm' 
                          : 'bg-surface border border-transparent hover:border-border hover:shadow-sm'
                      }`}
                    >
                      <button 
                        onClick={() => setIconPicker(habit.id)} 
                        className="w-10 h-10 flex items-center justify-center bg-card rounded-xl hover:bg-primary/10 transition-all border border-border hover:border-primary hover:scale-105 shrink-0"
                        title="Change icon"
                      >
                        <Icon size={18} className="text-primary" />
                      </button>
                      <div className="flex-1 min-w-0">
                        <input 
                          type="text" 
                          value={habit.name} 
                          onChange={e => updateHabit(habit.id, { name: e.target.value })} 
                          placeholder={`Habit ${idx + 1}`} 
                          className="w-full bg-transparent text-sm font-medium outline-none placeholder:text-muted"
                        />
                        {config.template === 'yearly' && isSelected && (
                          <span className="text-xs text-primary">Selected for yearly tracker</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {config.template === 'yearly' && (
                          <button 
                            onClick={() => update({ selectedHabitIndex: idx })}
                            className={`w-7 h-7 flex items-center justify-center rounded-lg transition-all text-xs font-bold ${
                              isSelected 
                                ? 'bg-primary text-white' 
                                : 'bg-card border border-border text-muted hover:border-primary hover:text-primary'
                            }`}
                            title="Use for yearly tracker"
                          >
                            {isSelected ? '✓' : idx + 1}
                          </button>
                        )}
                        <button 
                          onClick={() => removeHabit(habit.id)} 
                          className="w-7 h-7 flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-red-500/10 text-muted hover:text-red-500 rounded-lg transition-all"
                          title="Remove habit"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
              
              {config.habits.length < 10 && (
                <button 
                  onClick={addHabit} 
                  className="w-full mt-3 p-3 border-2 border-dashed border-border rounded-xl text-sm text-muted hover:text-primary hover:border-primary hover:bg-primary/5 transition-all flex items-center justify-center gap-2 font-medium"
                >
                  <Plus size={16} /> Add New Habit
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Center - Preview */}
        <div className="flex-1 p-6 overflow-auto h-[calc(100vh-56px)]">
          <div className="flex justify-center">
            <div style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center', transition: 'transform 0.2s ease' }} className="shadow-2xl rounded-lg overflow-hidden">
              {config.template === 'monthly' ? <MonthlyPreview /> : <YearlyPreview />}
            </div>
          </div>
        </div>

        {/* Right Sidebar - Style & Export */}
        <div className="w-72 border-l border-border bg-card h-[calc(100vh-56px)] overflow-y-auto sticky top-14">
          <div className="p-4 space-y-4">
            {/* Theme */}
            <div>
              <div className="flex items-center gap-2 text-sm font-medium mb-2 text-muted">
                <Palette size={14} /> Theme
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(THEMES) as Array<keyof typeof THEMES>).map(t => (
                  <button key={t} onClick={() => update({ theme: t })} className={`p-2 rounded-lg border text-xs capitalize transition-all ${config.theme === t ? 'ring-2 ring-primary ring-offset-1' : 'border-border hover:border-primary/50'}`} style={{ backgroundColor: THEMES[t].bg, color: THEMES[t].text }}>
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Grid Style */}
            <div>
              <div className="flex items-center gap-2 text-sm font-medium mb-2 text-muted">
                <Settings2 size={14} /> Grid Style
              </div>
              <div className="flex gap-2">
                {(['box', 'circle', 'dot'] as const).map(s => (
                  <button key={s} onClick={() => update({ gridStyle: s })} className={`flex-1 p-2 rounded-lg border text-xs capitalize transition-all ${config.gridStyle === s ? 'border-primary bg-primary/10' : 'border-border hover:bg-surface'}`}>
                    {s === 'box' && <Square size={16} className="mx-auto mb-1" />}
                    {s === 'circle' && <Circle size={16} className="mx-auto mb-1" />}
                    {s === 'dot' && <CircleDot size={16} className="mx-auto mb-1" />}
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Options */}
            <div>
              <div className="flex items-center gap-2 text-sm font-medium mb-2 text-muted">
                <Settings2 size={14} /> Options
              </div>
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm cursor-pointer p-2 rounded-lg hover:bg-surface transition-colors">
                  <input type="checkbox" checked={config.showWeekends} onChange={e => update({ showWeekends: e.target.checked })} className="rounded border-border" />
                  Highlight Weekends
                </label>
                {config.template === 'monthly' && (
                  <>
                    <label className="flex items-center gap-2 text-sm cursor-pointer p-2 rounded-lg hover:bg-surface transition-colors">
                      <input type="checkbox" checked={config.showGraph} onChange={e => update({ showGraph: e.target.checked })} className="rounded border-border" />
                      Progress Graph
                    </label>
                    <label className="flex items-center gap-2 text-sm cursor-pointer p-2 rounded-lg hover:bg-surface transition-colors">
                      <input type="checkbox" checked={config.showNotes} onChange={e => update({ showNotes: e.target.checked })} className="rounded border-border" />
                      Notes Section
                    </label>
                  </>
                )}
              </div>
            </div>

            {/* Extra Features (Monthly only) */}
            {config.template === 'monthly' && (
              <div>
                <div className="flex items-center gap-2 text-sm font-medium mb-2 text-muted">
                  <Sparkles size={14} /> Extras
                </div>
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-sm cursor-pointer p-2 rounded-lg hover:bg-surface transition-colors">
                    <input type="checkbox" checked={config.showQuote} onChange={e => update({ showQuote: e.target.checked })} className="rounded border-border" />
                    Motivational Quote
                  </label>
                  <label className="flex items-center gap-2 text-sm cursor-pointer p-2 rounded-lg hover:bg-surface transition-colors">
                    <input type="checkbox" checked={config.showGoal} onChange={e => update({ showGoal: e.target.checked })} className="rounded border-border" />
                    Monthly Goal
                  </label>
                  <label className="flex items-center gap-2 text-sm cursor-pointer p-2 rounded-lg hover:bg-surface transition-colors">
                    <input type="checkbox" checked={config.showReflection} onChange={e => update({ showReflection: e.target.checked })} className="rounded border-border" />
                    Reflection Section
                  </label>
                  <label className="flex items-center gap-2 text-sm cursor-pointer p-2 rounded-lg hover:bg-surface transition-colors">
                    <input type="checkbox" checked={config.showMiniCalendar} onChange={e => update({ showMiniCalendar: e.target.checked })} className="rounded border-border" />
                    Next Month Calendar
                  </label>
                </div>
              </div>
            )}

            {/* Personalization */}
            <div>
              <div className="flex items-center gap-2 text-sm font-medium mb-2 text-muted">
                <span>@</span> Personalize
              </div>
              <div>
                <label className="text-xs text-muted mb-1 block">Instagram ID (optional)</label>
                <input 
                  type="text" 
                  value={config.instagramId} 
                  onChange={e => update({ instagramId: e.target.value })} 
                  placeholder="your_username" 
                  className="w-full p-2 rounded-lg border border-border bg-surface text-sm"
                />
                <p className="text-xs text-muted mt-1 opacity-60">Shows in top-right corner</p>
              </div>
            </div>

            {/* Info */}
            <div className="p-3 bg-surface rounded-lg border border-border">
              <div className="flex items-center gap-2 text-sm font-medium mb-1">
                <Info size={14} className="text-primary" /> Format
              </div>
              <p className="text-xs text-muted">
                {config.template === 'monthly' ? 'A4 Landscape (297×210mm)' : 'A4 Portrait (210×297mm)'}
              </p>
            </div>

            {/* Export Actions */}
            <div className="pt-4 border-t border-border space-y-2">
              <PDFDownloadLink
                document={config.template === 'monthly' ? <MonthlyPDF config={config} /> : <YearlyPDF config={config} />}
                fileName={`habit-tracker-${config.template}-${config.template === 'monthly' ? `${MONTHS[config.month].toLowerCase()}-` : ''}${config.year}.pdf`}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-medium"
              >
                {({ loading }) => loading ? 'Generating...' : <><Download size={16} /> Download PDF</>}
              </PDFDownloadLink>
              <button onClick={() => window.print()} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-border rounded-lg hover:bg-surface transition-colors">
                <Printer size={16} /> Print
              </button>
              <button onClick={() => setConfig({ ...config, habits: DEFAULT_HABITS, customTitle: '' })} className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm text-muted hover:text-foreground transition-colors">
                <RotateCcw size={14} /> Reset
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Icon Picker Modal */}
      {iconPicker && <IconPickerModal habitId={iconPicker} />}

      {/* SEO Content Section */}
      <div className="bg-card border-t border-border">
        <div className="max-w-5xl mx-auto px-6 py-12">
          <h2 className="text-2xl font-bold mb-6">Free Printable Habit Tracker Templates</h2>
          
          <div className="grid md:grid-cols-2 gap-8 text-sm text-muted leading-relaxed">
            <div>
              <h3 className="font-semibold text-foreground mb-2">Daily & Monthly Habit Tracker Printable</h3>
              <p className="mb-4">
                Create your perfect daily habit tracker printable with our free generator. Whether you need a 30 day habit tracker free printable, 
                monthly planner template, or a full 365 day habit tracker printable, customize everything to match your goals. 
                Download as a high-quality habit tracker PDF editable for your bullet journal or daily planner. Our tool lets you 
                design professional habit tracker paper with custom themes, icons, and progress graphs - all completely free.
              </p>
              
              <h3 className="font-semibold text-foreground mb-2">Bullet Journal Habit Tracker Template Free</h3>
              <p className="mb-4">
                Our blank habit tracker printable works perfectly as a bullet journal habit tracker template free download. 
                Choose from cute habit tracker printable designs, circular habit tracker printable layouts, or minimal styles. 
                Each habit tracker paper template is optimized for A4 printing with clean lines and proper spacing. 
                Perfect for those who love the tactile experience of pen and paper tracking alongside their bullet journal spreads.
              </p>

              <h3 className="font-semibold text-foreground mb-2">How to Use Your Printable Habit Tracker</h3>
              <p>
                Simply select your template (monthly or yearly), add up to 10 habits you want to track, choose a theme that 
                matches your style, and download your free pdf habit tracker. Print it out, stick it on your wall or add to 
                your planner, and start marking off each day you complete your habits. The built-in progress graph helps you 
                visualize your consistency over time.
              </p>
            </div>
            
            <div>
              <h3 className="font-semibold text-foreground mb-2">30 Day Goal Tracker & Daily Planner PDF</h3>
              <p className="mb-4">
                Start your habit journey with our 30 day habit tracker printable or 30 day habit tracker pdf. 
                Perfect as a daily task planner template, free daily planner, or daily planner pdf free download. 
                Track progress with built-in graphs and customize your day planner sheets. Research shows it takes 
                about 30 days to form a new habit, making our 30 day goal tracker printable the ideal starting point 
                for building lasting positive changes in your life.
              </p>
              
              <h3 className="font-semibold text-foreground mb-2">Weekly & Monthly Planner Templates</h3>
              <p className="mb-4">
                Beyond habit tracking, use our tool as a 7 day weekly planner printable pdf, monthly planner page, 
                or monthly planner sheet. Works great as a printable monthly planner, monthly calendar template, 
                or daily calendar printable. The landscape monthly view shows all 31 days at a glance, while the 
                portrait yearly view gives you a complete 365 day overview for long-term habit tracking.
              </p>

              <h3 className="font-semibold text-foreground mb-2">Why Use a Printable Habit Tracker?</h3>
              <p>
                While digital apps are convenient, printable habit trackers offer unique benefits. The physical act of 
                marking off completed habits creates a stronger sense of accomplishment. You can place your tracker 
                somewhere visible as a constant reminder. There's no battery to die, no notifications to distract you, 
                and the satisfaction of seeing a filled-in tracker is unmatched. Plus, our free habit tracker template 
                printable requires no signup or subscription.
              </p>
            </div>
          </div>
          
          <div className="mt-8 pt-6 border-t border-border">
            <h3 className="font-semibold mb-3">Features of Our Free Habit Tracker Generator</h3>
            <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="p-3 bg-surface rounded-lg">
                <div className="font-medium mb-1">📅 Multiple Templates</div>
                <p className="text-xs text-muted">Monthly landscape & yearly portrait A4 formats</p>
              </div>
              <div className="p-3 bg-surface rounded-lg">
                <div className="font-medium mb-1">🎨 6 Color Themes</div>
                <p className="text-xs text-muted">Minimal, pastel, nature, ocean, warm & dark modes</p>
              </div>
              <div className="p-3 bg-surface rounded-lg">
                <div className="font-medium mb-1">📊 Progress Graph</div>
                <p className="text-xs text-muted">Visual daily progress tracking with dot grid</p>
              </div>
              <div className="p-3 bg-surface rounded-lg">
                <div className="font-medium mb-1">⬇️ Free PDF Download</div>
                <p className="text-xs text-muted">High-quality vector PDF, no signup required</p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-10 pt-6 border-t border-border text-center text-xs text-muted">
            <p className="mb-2">© {new Date().getFullYear()} DailyHabitos. Free printable habit tracker generator.</p>
            <p>Made with ❤️ for habit builders worldwide. No signup required, 100% free forever.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
