'use client'

import { useState, useRef, useCallback } from 'react'
import { 
  Download, Printer, Plus, X, GripVertical, Calendar, 
  BarChart3, Grid3X3, Circle, Minus, Square, ChevronDown,
  Palette, Type, Layout, Settings2, Sparkles, RotateCcw,
  ZoomIn, ZoomOut, Moon, Sun, Leaf, Waves, Flame
} from 'lucide-react'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'

// Types
interface Habit {
  id: string
  name: string
  emoji: string
}

interface TrackerConfig {
  template: 'monthly' | 'weekly' | 'yearly' | 'mini' | 'graph'
  month: number
  year: number
  habits: Habit[]
  orientation: 'portrait' | 'landscape'
  gridStyle: 'box' | 'circle' | 'dot' | 'line'
  cellSize: 'small' | 'medium' | 'large'
  theme: 'minimal' | 'pastel' | 'nature' | 'ocean' | 'warm' | 'dark'
  accentColor: string
  fontFamily: 'sans' | 'serif' | 'mono' | 'handwritten'
  showWeekends: boolean
  showWeekNumbers: boolean
  showLegend: boolean
  showNotes: boolean
  showTitle: boolean
  customTitle: string
  graphType: 'bar' | 'line' | 'area'
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 
                'July', 'August', 'September', 'October', 'November', 'December']

const EMOJIS = ['💧', '🏃', '📚', '🧘', '💤', '🥗', '💊', '✍️', '🎯', '💪', '🧠', '🌅', '🚶', '🎨', '🎵', '💰']

const THEMES = {
  minimal: { bg: '#ffffff', text: '#1a1a1a', accent: '#000000', border: '#e5e5e5', weekend: '#f5f5f5' },
  pastel: { bg: '#fefefe', text: '#374151', accent: '#8b5cf6', border: '#e9d5ff', weekend: '#faf5ff' },
  nature: { bg: '#fefefe', text: '#166534', accent: '#22c55e', border: '#bbf7d0', weekend: '#f0fdf4' },
  ocean: { bg: '#fefefe', text: '#1e40af', accent: '#3b82f6', border: '#bfdbfe', weekend: '#eff6ff' },
  warm: { bg: '#fffbeb', text: '#92400e', accent: '#f59e0b', border: '#fde68a', weekend: '#fef3c7' },
  dark: { bg: '#1a1a1a', text: '#f5f5f5', accent: '#a855f7', border: '#404040', weekend: '#262626' },
}

const DEFAULT_HABITS: Habit[] = [
  { id: '1', name: 'Drink Water', emoji: '💧' },
  { id: '2', name: 'Exercise', emoji: '🏃' },
  { id: '3', name: 'Read', emoji: '📚' },
  { id: '4', name: 'Meditate', emoji: '🧘' },
  { id: '5', name: 'Sleep 8 hours', emoji: '💤' },
]

function getDaysInMonth(month: number, year: number) {
  return new Date(year, month + 1, 0).getDate()
}

function getFirstDayOfMonth(month: number, year: number) {
  return new Date(year, month, 1).getDay()
}

export default function PrintableHabitTrackerPage() {
  const previewRef = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(75)
  const [exporting, setExporting] = useState(false)
  const [activeSection, setActiveSection] = useState<string>('template')
  
  const [config, setConfig] = useState<TrackerConfig>({
    template: 'monthly',
    month: new Date().getMonth(),
    year: new Date().getFullYear(),
    habits: DEFAULT_HABITS,
    orientation: 'portrait',
    gridStyle: 'box',
    cellSize: 'medium',
    theme: 'minimal',
    accentColor: '#6366f1',
    fontFamily: 'sans',
    showWeekends: true,
    showWeekNumbers: false,
    showLegend: true,
    showNotes: true,
    showTitle: true,
    customTitle: '',
    graphType: 'bar',
  })

  const theme = THEMES[config.theme]

  const updateConfig = useCallback((updates: Partial<TrackerConfig>) => {
    setConfig(prev => ({ ...prev, ...updates }))
  }, [])

  const addHabit = () => {
    if (config.habits.length >= 12) return
    const newHabit: Habit = {
      id: Date.now().toString(),
      name: '',
      emoji: EMOJIS[config.habits.length % EMOJIS.length],
    }
    updateConfig({ habits: [...config.habits, newHabit] })
  }

  const removeHabit = (id: string) => {
    updateConfig({ habits: config.habits.filter(h => h.id !== id) })
  }

  const updateHabit = (id: string, updates: Partial<Habit>) => {
    updateConfig({
      habits: config.habits.map(h => h.id === id ? { ...h, ...updates } : h)
    })
  }

  const resetConfig = () => {
    setConfig({
      ...config,
      habits: DEFAULT_HABITS,
      theme: 'minimal',
      gridStyle: 'box',
      cellSize: 'medium',
    })
  }

  const exportPDF = async () => {
    if (!previewRef.current) return
    setExporting(true)
    
    try {
      const canvas = await html2canvas(previewRef.current, {
        scale: 3,
        useCORS: true,
        backgroundColor: theme.bg,
      })
      
      const imgData = canvas.toDataURL('image/png')
      const pdf = new jsPDF({
        orientation: config.orientation,
        unit: 'mm',
        format: 'a4',
      })
      
      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = pdf.internal.pageSize.getHeight()
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight)
      pdf.save(`habit-tracker-${MONTHS[config.month].toLowerCase()}-${config.year}.pdf`)
    } catch (error) {
      console.error('Export failed:', error)
      alert('Export failed. Please try again.')
    } finally {
      setExporting(false)
    }
  }

  const exportPNG = async () => {
    if (!previewRef.current) return
    setExporting(true)
    
    try {
      const canvas = await html2canvas(previewRef.current, {
        scale: 3,
        useCORS: true,
        backgroundColor: theme.bg,
      })
      
      const link = document.createElement('a')
      link.download = `habit-tracker-${MONTHS[config.month].toLowerCase()}-${config.year}.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
    } catch (error) {
      console.error('Export failed:', error)
    } finally {
      setExporting(false)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  const daysInMonth = getDaysInMonth(config.month, config.year)
  const cellSizeClass = config.cellSize === 'small' ? 'w-5 h-5' : config.cellSize === 'large' ? 'w-8 h-8' : 'w-6 h-6'
  const fontClass = config.fontFamily === 'serif' ? 'font-serif' : config.fontFamily === 'mono' ? 'font-mono' : config.fontFamily === 'handwritten' ? 'font-serif italic' : 'font-sans'

  // Render grid cell based on style
  const renderCell = (day: number, isWeekend: boolean) => {
    const baseClass = `${cellSizeClass} flex items-center justify-center transition-colors`
    const weekendBg = config.showWeekends && isWeekend ? theme.weekend : 'transparent'
    
    switch (config.gridStyle) {
      case 'circle':
        return (
          <div key={day} className={baseClass} style={{ backgroundColor: weekendBg }}>
            <div className="w-4 h-4 rounded-full border-2" style={{ borderColor: theme.border }} />
          </div>
        )
      case 'dot':
        return (
          <div key={day} className={baseClass} style={{ backgroundColor: weekendBg }}>
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: theme.border }} />
          </div>
        )
      case 'line':
        return (
          <div key={day} className={baseClass} style={{ backgroundColor: weekendBg }}>
            <div className="w-4 h-0.5" style={{ backgroundColor: theme.border }} />
          </div>
        )
      default: // box
        return (
          <div key={day} className={baseClass} style={{ backgroundColor: weekendBg }}>
            <div className="w-4 h-4 border" style={{ borderColor: theme.border }} />
          </div>
        )
    }
  }

  // Monthly Grid Template
  const MonthlyTemplate = () => (
    <div className="w-full h-full p-6 flex flex-col" style={{ backgroundColor: theme.bg, color: theme.text }}>
      {/* Header */}
      {config.showTitle && (
        <div className="text-center mb-4">
          <h1 className="text-2xl font-bold" style={{ color: config.accentColor }}>
            {config.customTitle || `${MONTHS[config.month]} ${config.year}`}
          </h1>
          <p className="text-sm opacity-70">Habit Tracker</p>
        </div>
      )}
      
      {/* Grid */}
      <div className="flex-1 overflow-hidden">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr>
              <th className="text-left p-1 font-medium" style={{ borderBottom: `2px solid ${theme.border}` }}>
                Habit
              </th>
              {Array.from({ length: daysInMonth }, (_, i) => {
                const date = new Date(config.year, config.month, i + 1)
                const isWeekend = date.getDay() === 0 || date.getDay() === 6
                return (
                  <th 
                    key={i} 
                    className="p-0.5 text-center font-normal"
                    style={{ 
                      borderBottom: `2px solid ${theme.border}`,
                      backgroundColor: config.showWeekends && isWeekend ? theme.weekend : 'transparent'
                    }}
                  >
                    {i + 1}
                  </th>
                )
              })}
              <th className="p-1 text-center font-medium" style={{ borderBottom: `2px solid ${theme.border}` }}>
                Total
              </th>
            </tr>
          </thead>
          <tbody>
            {config.habits.map((habit, idx) => (
              <tr key={habit.id} style={{ borderBottom: `1px solid ${theme.border}` }}>
                <td className="p-1 font-medium whitespace-nowrap">
                  <span className="mr-1">{habit.emoji}</span>
                  {habit.name || `Habit ${idx + 1}`}
                </td>
                {Array.from({ length: daysInMonth }, (_, i) => {
                  const date = new Date(config.year, config.month, i + 1)
                  const isWeekend = date.getDay() === 0 || date.getDay() === 6
                  return (
                    <td key={i} className="p-0.5 text-center">
                      {renderCell(i + 1, isWeekend)}
                    </td>
                  )
                })}
                <td className="p-1 text-center">
                  <div className="w-8 h-5 border mx-auto" style={{ borderColor: theme.border }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend & Notes */}
      <div className="mt-4 flex gap-6 text-xs">
        {config.showLegend && (
          <div className="flex items-center gap-4">
            <span className="font-medium">Legend:</span>
            <span className="flex items-center gap-1">
              <div className="w-3 h-3 border" style={{ borderColor: theme.border, backgroundColor: config.accentColor }} /> Done
            </span>
            <span className="flex items-center gap-1">
              <div className="w-3 h-3 border" style={{ borderColor: theme.border }} /> Not Done
            </span>
            <span className="flex items-center gap-1">
              <div className="w-3 h-3 border" style={{ borderColor: theme.border }}>
                <span className="text-[8px]">—</span>
              </div> Skip
            </span>
          </div>
        )}
      </div>
      
      {config.showNotes && (
        <div className="mt-4 pt-3" style={{ borderTop: `1px solid ${theme.border}` }}>
          <p className="text-xs font-medium mb-2">Notes & Reflections:</p>
          <div className="space-y-2">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-4 border-b" style={{ borderColor: theme.border }} />
            ))}
          </div>
        </div>
      )}
      
      {/* Footer */}
      <div className="mt-4 text-center text-[10px] opacity-50">
        Created with dailyhabitos.online
      </div>
    </div>
  )

  // Graph Template - Progress visualization
  const GraphTemplate = () => {
    const maxDays = daysInMonth
    const barWidth = config.graphType === 'bar' ? Math.floor(280 / maxDays) : 0
    
    return (
      <div className="w-full h-full p-6 flex flex-col" style={{ backgroundColor: theme.bg, color: theme.text }}>
        {/* Header */}
        {config.showTitle && (
          <div className="text-center mb-4">
            <h1 className="text-2xl font-bold" style={{ color: config.accentColor }}>
              {config.customTitle || `${MONTHS[config.month]} ${config.year}`}
            </h1>
            <p className="text-sm opacity-70">Progress Graph</p>
          </div>
        )}
        
        {/* Graph for each habit */}
        <div className="flex-1 space-y-6">
          {config.habits.slice(0, 6).map((habit, idx) => (
            <div key={habit.id} className="mb-4">
              <div className="flex items-center gap-2 mb-2">
                <span>{habit.emoji}</span>
                <span className="font-medium text-sm">{habit.name || `Habit ${idx + 1}`}</span>
              </div>
              
              {/* Graph Area */}
              <div className="relative h-16 border rounded" style={{ borderColor: theme.border }}>
                {/* Y-axis labels */}
                <div className="absolute left-0 top-0 bottom-0 w-6 flex flex-col justify-between text-[8px] opacity-50 pr-1">
                  <span>100%</span>
                  <span>50%</span>
                  <span>0%</span>
                </div>
                
                {/* Graph content */}
                <div className="ml-7 h-full flex items-end gap-px pr-2">
                  {config.graphType === 'bar' && Array.from({ length: maxDays }, (_, i) => (
                    <div 
                      key={i}
                      className="flex-1 border border-b-0"
                      style={{ 
                        borderColor: theme.border,
                        maxWidth: '12px',
                        height: '100%',
                      }}
                    >
                      <div className="w-full h-full flex flex-col justify-end">
                        <div 
                          className="w-full opacity-20"
                          style={{ 
                            backgroundColor: config.accentColor,
                            height: '0%', // User fills this
                          }}
                        />
                      </div>
                    </div>
                  ))}
                  
                  {config.graphType === 'line' && (
                    <svg className="w-full h-full" viewBox={`0 0 ${maxDays * 10} 60`}>
                      {/* Grid lines */}
                      <line x1="0" y1="30" x2={maxDays * 10} y2="30" stroke={theme.border} strokeDasharray="2" />
                      {/* Placeholder line - user draws their own */}
                      <polyline
                        fill="none"
                        stroke={theme.border}
                        strokeWidth="1"
                        strokeDasharray="4"
                        points={Array.from({ length: maxDays }, (_, i) => `${i * 10 + 5},55`).join(' ')}
                      />
                    </svg>
                  )}
                  
                  {config.graphType === 'area' && (
                    <svg className="w-full h-full" viewBox={`0 0 ${maxDays * 10} 60`}>
                      <defs>
                        <linearGradient id={`gradient-${idx}`} x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor={config.accentColor} stopOpacity="0.3" />
                          <stop offset="100%" stopColor={config.accentColor} stopOpacity="0.05" />
                        </linearGradient>
                      </defs>
                      {/* Area placeholder */}
                      <path
                        d={`M 0 60 ${Array.from({ length: maxDays }, (_, i) => `L ${i * 10 + 5} 55`).join(' ')} L ${maxDays * 10} 60 Z`}
                        fill={`url(#gradient-${idx})`}
                        stroke={theme.border}
                        strokeDasharray="2"
                      />
                    </svg>
                  )}
                </div>
                
                {/* X-axis labels */}
                <div className="absolute bottom-0 left-7 right-2 flex justify-between text-[8px] opacity-50 translate-y-3">
                  <span>1</span>
                  <span>{Math.floor(maxDays / 2)}</span>
                  <span>{maxDays}</span>
                </div>
              </div>
              
              {/* Stats row */}
              <div className="flex gap-4 mt-1 text-[10px]">
                <span>Best Streak: ____</span>
                <span>Total Days: ____/{maxDays}</span>
                <span>Rate: ____%</span>
              </div>
            </div>
          ))}
        </div>

        {/* Summary Section */}
        <div className="mt-4 p-3 rounded" style={{ backgroundColor: theme.weekend, border: `1px solid ${theme.border}` }}>
          <h3 className="font-medium text-sm mb-2">Monthly Summary</h3>
          <div className="grid grid-cols-3 gap-4 text-xs">
            <div>
              <p className="opacity-70">Best Habit</p>
              <p className="font-medium">________________</p>
            </div>
            <div>
              <p className="opacity-70">Needs Work</p>
              <p className="font-medium">________________</p>
            </div>
            <div>
              <p className="opacity-70">Overall Score</p>
              <p className="font-medium">_____%</p>
            </div>
          </div>
        </div>
        
        {config.showNotes && (
          <div className="mt-4 pt-3" style={{ borderTop: `1px solid ${theme.border}` }}>
            <p className="text-xs font-medium mb-2">Reflections:</p>
            <div className="space-y-2">
              {[1, 2].map(i => (
                <div key={i} className="h-4 border-b" style={{ borderColor: theme.border }} />
              ))}
            </div>
          </div>
        )}
        
        <div className="mt-4 text-center text-[10px] opacity-50">
          Created with dailyhabitos.online
        </div>
      </div>
    )
  }

  // Weekly Template
  const WeeklyTemplate = () => {
    const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    
    return (
      <div className="w-full h-full p-6 flex flex-col" style={{ backgroundColor: theme.bg, color: theme.text }}>
        {config.showTitle && (
          <div className="text-center mb-4">
            <h1 className="text-2xl font-bold" style={{ color: config.accentColor }}>
              {config.customTitle || 'Weekly Habit Tracker'}
            </h1>
            <p className="text-sm opacity-70">Week of _____________, {config.year}</p>
          </div>
        )}
        
        <div className="flex-1">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="text-left p-2 font-medium" style={{ borderBottom: `2px solid ${theme.border}` }}>
                  Habit
                </th>
                {weekDays.map((day, i) => (
                  <th 
                    key={day} 
                    className="p-2 text-center font-medium"
                    style={{ 
                      borderBottom: `2px solid ${theme.border}`,
                      backgroundColor: config.showWeekends && i >= 5 ? theme.weekend : 'transparent'
                    }}
                  >
                    {day.slice(0, 3)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {config.habits.map((habit, idx) => (
                <tr key={habit.id} style={{ borderBottom: `1px solid ${theme.border}` }}>
                  <td className="p-2 font-medium">
                    <span className="mr-2">{habit.emoji}</span>
                    {habit.name || `Habit ${idx + 1}`}
                  </td>
                  {weekDays.map((day, i) => (
                    <td 
                      key={day} 
                      className="p-2 text-center"
                      style={{ backgroundColor: config.showWeekends && i >= 5 ? theme.weekend : 'transparent' }}
                    >
                      <div className="w-8 h-8 border mx-auto rounded" style={{ borderColor: theme.border }} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {config.showNotes && (
          <div className="mt-6 grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-medium mb-2">Weekly Goals:</p>
              <div className="space-y-2">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-4 border-b" style={{ borderColor: theme.border }} />
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-medium mb-2">Reflections:</p>
              <div className="space-y-2">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-4 border-b" style={{ borderColor: theme.border }} />
                ))}
              </div>
            </div>
          </div>
        )}
        
        <div className="mt-4 text-center text-[10px] opacity-50">
          Created with dailyhabitos.online
        </div>
      </div>
    )
  }

  // Yearly Template (GitHub style)
  const YearlyTemplate = () => {
    const months = MONTHS.map((name, idx) => ({
      name,
      days: getDaysInMonth(idx, config.year)
    }))
    
    return (
      <div className="w-full h-full p-4 flex flex-col" style={{ backgroundColor: theme.bg, color: theme.text }}>
        {config.showTitle && (
          <div className="text-center mb-3">
            <h1 className="text-xl font-bold" style={{ color: config.accentColor }}>
              {config.customTitle || `${config.year} Yearly Tracker`}
            </h1>
            <p className="text-xs opacity-70">{config.habits[0]?.emoji} {config.habits[0]?.name || 'Your Habit'}</p>
          </div>
        )}
        
        <div className="flex-1 flex flex-col justify-center">
          <div className="grid grid-cols-6 gap-2 text-[8px]">
            {months.map((month, monthIdx) => (
              <div key={month.name} className="text-center">
                <p className="font-medium mb-1">{month.name.slice(0, 3)}</p>
                <div className="grid grid-cols-7 gap-px">
                  {Array.from({ length: month.days }, (_, i) => {
                    const date = new Date(config.year, monthIdx, i + 1)
                    const isWeekend = date.getDay() === 0 || date.getDay() === 6
                    return (
                      <div 
                        key={i}
                        className="w-2 h-2 rounded-sm"
                        style={{ 
                          backgroundColor: config.showWeekends && isWeekend ? theme.weekend : theme.border,
                          opacity: 0.3
                        }}
                      />
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
        
        <div className="mt-4 flex justify-center gap-4 text-[10px]">
          <span className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-sm" style={{ backgroundColor: theme.border, opacity: 0.3 }} /> Not Done
          </span>
          <span className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-sm" style={{ backgroundColor: config.accentColor }} /> Done
          </span>
        </div>
        
        <div className="mt-3 text-center">
          <p className="text-xs">Total: ____/365 days | Best Streak: ____ days | Current Streak: ____ days</p>
        </div>
        
        <div className="mt-4 text-center text-[10px] opacity-50">
          Created with dailyhabitos.online
        </div>
      </div>
    )
  }

  // Mini Template (4 trackers per page)
  const MiniTemplate = () => (
    <div className="w-full h-full p-4 grid grid-cols-2 grid-rows-2 gap-4" style={{ backgroundColor: theme.bg, color: theme.text }}>
      {config.habits.slice(0, 4).map((habit, idx) => (
        <div key={habit.id} className="border rounded-lg p-3" style={{ borderColor: theme.border }}>
          <div className="text-center mb-2">
            <span className="text-lg">{habit.emoji}</span>
            <p className="text-xs font-medium">{habit.name || `Habit ${idx + 1}`}</p>
            <p className="text-[10px] opacity-70">{MONTHS[config.month]} {config.year}</p>
          </div>
          
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: daysInMonth }, (_, i) => (
              <div 
                key={i}
                className="w-3 h-3 border rounded-sm flex items-center justify-center text-[6px]"
                style={{ borderColor: theme.border }}
              >
                {i + 1}
              </div>
            ))}
          </div>
          
          <div className="mt-2 text-[8px] text-center">
            Done: ___/{daysInMonth}
          </div>
        </div>
      ))}
    </div>
  )

  // Render current template
  const renderTemplate = () => {
    switch (config.template) {
      case 'weekly': return <WeeklyTemplate />
      case 'yearly': return <YearlyTemplate />
      case 'mini': return <MiniTemplate />
      case 'graph': return <GraphTemplate />
      default: return <MonthlyTemplate />
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground">Printable Habit Tracker</h1>
            <p className="text-sm text-foreground-muted">Create custom A4 trackers for offline use</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={resetConfig}
              className="flex items-center gap-2 px-3 py-2 text-sm border border-border rounded-lg hover:bg-surface transition-colors"
            >
              <RotateCcw size={16} />
              Reset
            </button>
            <button
              onClick={exportPNG}
              disabled={exporting}
              className="flex items-center gap-2 px-3 py-2 text-sm border border-border rounded-lg hover:bg-surface transition-colors disabled:opacity-50"
            >
              <Download size={16} />
              PNG
            </button>
            <button
              onClick={exportPDF}
              disabled={exporting}
              className="flex items-center gap-2 px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              <Download size={16} />
              {exporting ? 'Exporting...' : 'Download PDF'}
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-3 py-2 text-sm border border-border rounded-lg hover:bg-surface transition-colors"
            >
              <Printer size={16} />
              Print
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Panel - Customization */}
          <div className="space-y-4">
            {/* Template Selection */}
            <div className="bg-card rounded-xl border border-border overflow-hidden">
              <button
                onClick={() => setActiveSection(activeSection === 'template' ? '' : 'template')}
                className="w-full flex items-center justify-between p-4 hover:bg-surface transition-colors"
              >
                <span className="flex items-center gap-2 font-medium">
                  <Layout size={18} />
                  Template
                </span>
                <ChevronDown size={18} className={`transition-transform ${activeSection === 'template' ? 'rotate-180' : ''}`} />
              </button>
              {activeSection === 'template' && (
                <div className="p-4 pt-0 space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'monthly', label: 'Monthly', icon: Grid3X3 },
                      { id: 'weekly', label: 'Weekly', icon: Calendar },
                      { id: 'graph', label: 'Graph', icon: BarChart3 },
                      { id: 'yearly', label: 'Yearly', icon: Calendar },
                      { id: 'mini', label: 'Mini (4x)', icon: Grid3X3 },
                    ].map(t => (
                      <button
                        key={t.id}
                        onClick={() => updateConfig({ template: t.id as TrackerConfig['template'] })}
                        className={`flex items-center gap-2 p-3 rounded-lg border text-sm transition-colors ${
                          config.template === t.id 
                            ? 'border-primary bg-primary/10 text-primary' 
                            : 'border-border hover:bg-surface'
                        }`}
                      >
                        <t.icon size={16} />
                        {t.label}
                      </button>
                    ))}
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={config.month}
                      onChange={(e) => updateConfig({ month: parseInt(e.target.value) })}
                      className="px-3 py-2 bg-background border border-border rounded-lg text-sm"
                    >
                      {MONTHS.map((m, i) => (
                        <option key={m} value={i}>{m}</option>
                      ))}
                    </select>
                    <select
                      value={config.year}
                      onChange={(e) => updateConfig({ year: parseInt(e.target.value) })}
                      className="px-3 py-2 bg-background border border-border rounded-lg text-sm"
                    >
                      {[2024, 2025, 2026, 2027].map(y => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>
                  
                  {config.template === 'graph' && (
                    <div>
                      <p className="text-xs text-foreground-muted mb-2">Graph Type</p>
                      <div className="flex gap-2">
                        {['bar', 'line', 'area'].map(type => (
                          <button
                            key={type}
                            onClick={() => updateConfig({ graphType: type as TrackerConfig['graphType'] })}
                            className={`flex-1 py-2 text-xs rounded-lg border transition-colors capitalize ${
                              config.graphType === type
                                ? 'border-primary bg-primary/10 text-primary'
                                : 'border-border hover:bg-surface'
                            }`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Habits */}
            <div className="bg-card rounded-xl border border-border overflow-hidden">
              <button
                onClick={() => setActiveSection(activeSection === 'habits' ? '' : 'habits')}
                className="w-full flex items-center justify-between p-4 hover:bg-surface transition-colors"
              >
                <span className="flex items-center gap-2 font-medium">
                  <Sparkles size={18} />
                  Habits ({config.habits.length})
                </span>
                <ChevronDown size={18} className={`transition-transform ${activeSection === 'habits' ? 'rotate-180' : ''}`} />
              </button>
              {activeSection === 'habits' && (
                <div className="p-4 pt-0 space-y-2">
                  {config.habits.map((habit, idx) => (
                    <div key={habit.id} className="flex items-center gap-2">
                      <GripVertical size={14} className="text-foreground-muted cursor-grab" />
                      <select
                        value={habit.emoji}
                        onChange={(e) => updateHabit(habit.id, { emoji: e.target.value })}
                        className="w-12 px-1 py-2 bg-background border border-border rounded-lg text-center"
                      >
                        {EMOJIS.map(e => (
                          <option key={e} value={e}>{e}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={habit.name}
                        onChange={(e) => updateHabit(habit.id, { name: e.target.value })}
                        placeholder={`Habit ${idx + 1}`}
                        className="flex-1 px-3 py-2 bg-background border border-border rounded-lg text-sm"
                      />
                      <button
                        onClick={() => removeHabit(habit.id)}
                        className="p-2 text-foreground-muted hover:text-red-500 transition-colors"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                  {config.habits.length < 12 && (
                    <button
                      onClick={addHabit}
                      className="w-full flex items-center justify-center gap-2 p-2 border border-dashed border-border rounded-lg text-sm text-foreground-muted hover:text-foreground hover:border-foreground-muted transition-colors"
                    >
                      <Plus size={16} />
                      Add Habit
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Design */}
            <div className="bg-card rounded-xl border border-border overflow-hidden">
              <button
                onClick={() => setActiveSection(activeSection === 'design' ? '' : 'design')}
                className="w-full flex items-center justify-between p-4 hover:bg-surface transition-colors"
              >
                <span className="flex items-center gap-2 font-medium">
                  <Settings2 size={18} />
                  Design
                </span>
                <ChevronDown size={18} className={`transition-transform ${activeSection === 'design' ? 'rotate-180' : ''}`} />
              </button>
              {activeSection === 'design' && (
                <div className="p-4 pt-0 space-y-4">
                  <div>
                    <p className="text-xs text-foreground-muted mb-2">Grid Style</p>
                    <div className="flex gap-2">
                      {[
                        { id: 'box', icon: Square },
                        { id: 'circle', icon: Circle },
                        { id: 'dot', icon: Circle },
                        { id: 'line', icon: Minus },
                      ].map(s => (
                        <button
                          key={s.id}
                          onClick={() => updateConfig({ gridStyle: s.id as TrackerConfig['gridStyle'] })}
                          className={`flex-1 flex items-center justify-center p-3 rounded-lg border transition-colors ${
                            config.gridStyle === s.id
                              ? 'border-primary bg-primary/10'
                              : 'border-border hover:bg-surface'
                          }`}
                        >
                          <s.icon size={s.id === 'dot' ? 8 : 16} className={s.id === 'dot' ? 'fill-current' : ''} />
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  <div>
                    <p className="text-xs text-foreground-muted mb-2">Cell Size</p>
                    <div className="flex gap-2">
                      {['small', 'medium', 'large'].map(size => (
                        <button
                          key={size}
                          onClick={() => updateConfig({ cellSize: size as TrackerConfig['cellSize'] })}
                          className={`flex-1 py-2 text-xs rounded-lg border transition-colors capitalize ${
                            config.cellSize === size
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-border hover:bg-surface'
                          }`}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.showWeekends}
                        onChange={(e) => updateConfig({ showWeekends: e.target.checked })}
                        className="rounded border-border"
                      />
                      <span className="text-sm">Highlight weekends</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.showLegend}
                        onChange={(e) => updateConfig({ showLegend: e.target.checked })}
                        className="rounded border-border"
                      />
                      <span className="text-sm">Show legend</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.showNotes}
                        onChange={(e) => updateConfig({ showNotes: e.target.checked })}
                        className="rounded border-border"
                      />
                      <span className="text-sm">Show notes section</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.showTitle}
                        onChange={(e) => updateConfig({ showTitle: e.target.checked })}
                        className="rounded border-border"
                      />
                      <span className="text-sm">Show title</span>
                    </label>
                  </div>
                  
                  <div>
                    <p className="text-xs text-foreground-muted mb-2">Custom Title</p>
                    <input
                      type="text"
                      value={config.customTitle}
                      onChange={(e) => updateConfig({ customTitle: e.target.value })}
                      placeholder="Leave empty for default"
                      className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Theme */}
            <div className="bg-card rounded-xl border border-border overflow-hidden">
              <button
                onClick={() => setActiveSection(activeSection === 'theme' ? '' : 'theme')}
                className="w-full flex items-center justify-between p-4 hover:bg-surface transition-colors"
              >
                <span className="flex items-center gap-2 font-medium">
                  <Palette size={18} />
                  Theme
                </span>
                <ChevronDown size={18} className={`transition-transform ${activeSection === 'theme' ? 'rotate-180' : ''}`} />
              </button>
              {activeSection === 'theme' && (
                <div className="p-4 pt-0 space-y-4">
                  <div>
                    <p className="text-xs text-foreground-muted mb-2">Color Theme</p>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'minimal', label: 'Minimal', icon: Sun, colors: ['#fff', '#000'] },
                        { id: 'pastel', label: 'Pastel', icon: Sparkles, colors: ['#faf5ff', '#8b5cf6'] },
                        { id: 'nature', label: 'Nature', icon: Leaf, colors: ['#f0fdf4', '#22c55e'] },
                        { id: 'ocean', label: 'Ocean', icon: Waves, colors: ['#eff6ff', '#3b82f6'] },
                        { id: 'warm', label: 'Warm', icon: Flame, colors: ['#fef3c7', '#f59e0b'] },
                        { id: 'dark', label: 'Dark', icon: Moon, colors: ['#1a1a1a', '#a855f7'] },
                      ].map(t => (
                        <button
                          key={t.id}
                          onClick={() => updateConfig({ theme: t.id as TrackerConfig['theme'] })}
                          className={`flex flex-col items-center gap-1 p-3 rounded-lg border transition-colors ${
                            config.theme === t.id
                              ? 'border-primary bg-primary/10'
                              : 'border-border hover:bg-surface'
                          }`}
                        >
                          <div className="flex gap-1">
                            <div className="w-4 h-4 rounded-full border" style={{ backgroundColor: t.colors[0] }} />
                            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: t.colors[1] }} />
                          </div>
                          <span className="text-xs">{t.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  <div>
                    <p className="text-xs text-foreground-muted mb-2">Accent Color</p>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={config.accentColor}
                        onChange={(e) => updateConfig({ accentColor: e.target.value })}
                        className="w-10 h-10 rounded-lg cursor-pointer border border-border"
                      />
                      <input
                        type="text"
                        value={config.accentColor}
                        onChange={(e) => updateConfig({ accentColor: e.target.value })}
                        className="flex-1 px-3 py-2 bg-background border border-border rounded-lg text-sm font-mono"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <p className="text-xs text-foreground-muted mb-2">Font</p>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'sans', label: 'Clean Sans' },
                        { id: 'serif', label: 'Classic Serif' },
                        { id: 'mono', label: 'Monospace' },
                        { id: 'handwritten', label: 'Handwritten' },
                      ].map(f => (
                        <button
                          key={f.id}
                          onClick={() => updateConfig({ fontFamily: f.id as TrackerConfig['fontFamily'] })}
                          className={`py-2 text-xs rounded-lg border transition-colors ${
                            config.fontFamily === f.id
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-border hover:bg-surface'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Panel - Preview */}
          <div className="lg:col-span-2">
            <div className="bg-card rounded-xl border border-border p-4">
              {/* Preview Controls */}
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-foreground-muted">
                  A4 Preview ({config.orientation})
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setZoom(Math.max(25, zoom - 25))}
                    className="p-2 hover:bg-surface rounded-lg transition-colors"
                  >
                    <ZoomOut size={16} />
                  </button>
                  <span className="text-sm w-12 text-center">{zoom}%</span>
                  <button
                    onClick={() => setZoom(Math.min(150, zoom + 25))}
                    className="p-2 hover:bg-surface rounded-lg transition-colors"
                  >
                    <ZoomIn size={16} />
                  </button>
                </div>
              </div>
              
              {/* Preview Container */}
              <div className="overflow-auto bg-gray-100 dark:bg-gray-900 rounded-lg p-8 flex justify-center" style={{ maxHeight: '70vh' }}>
                <div
                  ref={previewRef}
                  className={`bg-white shadow-xl ${fontClass}`}
                  style={{
                    width: config.orientation === 'portrait' ? '210mm' : '297mm',
                    height: config.orientation === 'portrait' ? '297mm' : '210mm',
                    transform: `scale(${zoom / 100})`,
                    transformOrigin: 'top center',
                    minWidth: config.orientation === 'portrait' ? '210mm' : '297mm',
                  }}
                >
                  {renderTemplate()}
                </div>
              </div>
            </div>
            
            {/* Tips */}
            <div className="mt-4 p-4 bg-surface rounded-xl border border-border">
              <h3 className="font-medium text-sm mb-2">💡 Tips</h3>
              <ul className="text-xs text-foreground-muted space-y-1">
                <li>• Use the Graph template to visualize your progress over time</li>
                <li>• Print on A4 paper for best results</li>
                <li>• Laminate your tracker for reusable dry-erase tracking</li>
                <li>• Put it somewhere visible - fridge, desk, or wall</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
      
      {/* Print Styles */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #preview-container, #preview-container * {
            visibility: visible;
          }
          #preview-container {
            position: absolute;
            left: 0;
            top: 0;
          }
        }
      `}</style>
    </div>
  )
}
