'use client'

import { useState, useRef, useCallback } from 'react'
import { 
  // Export & Actions
  Download, Printer, Plus, X, GripVertical, RotateCcw, ZoomIn, ZoomOut, Eye,
  // Templates
  Calendar, BarChart3, Grid3X3, LayoutGrid, CalendarDays, CalendarRange,
  // Design
  Circle, Square, Minus, CircleDot, Palette, Type, Layout, Settings2, Sparkles,
  // Themes
  Moon, Sun, Leaf, Waves, Flame, Cloud, Heart, Star,
  // Habit Icons - Health & Fitness
  Droplets, Dumbbell, Footprints, Bike, HeartPulse, Apple, Salad, Pill, BedDouble, Sunrise, Sunset,
  // Habit Icons - Productivity
  BookOpen, PenTool, Target, Trophy, Zap, Clock, Timer, CheckCircle2, ListTodo, Brain,
  // Habit Icons - Wellness
  Smile, Coffee, Music, Palette as PaletteIcon, Camera, Gamepad2, Tv, Phone, PhoneOff, Cigarette,
  // Habit Icons - Learning
  GraduationCap, Languages, Code, Lightbulb, Newspaper, Podcast, Video, Headphones,
  // Habit Icons - Finance & Home
  Wallet, PiggyBank, ShoppingCart, Home, Utensils, Shirt, Car, Plane,
  // Habit Icons - Social & Spiritual
  Users, MessageCircle, Mail, Gift, Flower2, TreePine, Mountain, Compass,
  // Habit Icons - Misc
  Dog, Cat, Baby, Stethoscope, Syringe, Thermometer, Wind, Umbrella, Snowflake,
  // Section Icons
  ChevronDown, ChevronRight, Layers, Sliders, FileText, Image, Hash, Brush,
  // More icons
  Activity, Anchor, Award, Bell, Bookmark, Box, Briefcase, Building, Calculator,
  Candy, Cherry, CircleUser, Clover, Coins, Cookie, Crown, Diamond, Dice1,
  Drumstick, Egg, Eye as EyeIcon, Feather, Film, Fish, Flag, Gem, Globe,
  Hammer, HandHeart, Handshake, HardHat, Hexagon, Hourglass, IceCream, Infinity,
  Key, Lamp, Laptop, Leaf as LeafIcon, Library, Lock, Map, Megaphone, Mic,
  Moon as MoonIcon, Mountain as MountainIcon, MousePointer, Paintbrush, Paperclip,
  PartyPopper, Pencil, Pizza, Plug, Puzzle, Radio, Rainbow, Rocket, Scale,
  Scissors, Search, Send, Shield, Ship, Shovel, Skull, Smartphone,
  Soup, Speaker, Sprout, Stamp, Star as StarIcon, Sticker, Store, Sun as SunIcon,
  Swords, Tag, Tent, TestTube, Ticket, Timer as TimerIcon, Tornado, Train,
  TreeDeciduous, Truck, Tv2, Umbrella as UmbrellaIcon, Utensils as UtensilsIcon,
  Volleyball, Watch, Wifi, Wine, Wrench, Wand2
} from 'lucide-react'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'

// Types
interface Habit {
  id: string
  name: string
  icon: string
}

interface TrackerConfig {
  template: 'monthly' | 'weekly' | 'yearly' | 'mini' | 'graph'
  month: number
  year: number
  habits: Habit[]
  orientation: 'portrait' | 'landscape'
  gridStyle: 'box' | 'circle' | 'dot' | 'line' | 'checkbox' | 'star'
  cellSize: 'small' | 'medium' | 'large'
  theme: 'minimal' | 'pastel' | 'nature' | 'ocean' | 'warm' | 'dark' | 'rose' | 'mint'
  accentColor: string
  fontFamily: 'inter' | 'poppins' | 'roboto' | 'playfair' | 'mono' | 'comic' | 'georgia' | 'arial'
  showWeekends: boolean
  showWeekNumbers: boolean
  showLegend: boolean
  showNotes: boolean
  showTitle: boolean
  showDayNames: boolean
  customTitle: string
  graphType: 'bar' | 'line' | 'area'
  borderRadius: 'none' | 'small' | 'medium' | 'large'
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 
                'July', 'August', 'September', 'October', 'November', 'December']

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

// Icon library with categories
const ICON_CATEGORIES = {
  'Health & Fitness': [
    { id: 'droplets', icon: Droplets, label: 'Water' },
    { id: 'dumbbell', icon: Dumbbell, label: 'Exercise' },
    { id: 'footprints', icon: Footprints, label: 'Walk' },
    { id: 'bike', icon: Bike, label: 'Cycling' },
    { id: 'heart-pulse', icon: HeartPulse, label: 'Cardio' },
    { id: 'apple', icon: Apple, label: 'Healthy Food' },
    { id: 'salad', icon: Salad, label: 'Vegetables' },
    { id: 'pill', icon: Pill, label: 'Medicine' },
    { id: 'bed', icon: BedDouble, label: 'Sleep' },
    { id: 'sunrise', icon: Sunrise, label: 'Wake Early' },
    { id: 'sunset', icon: Sunset, label: 'Sleep Early' },
    { id: 'scale', icon: Scale, label: 'Weight' },
    { id: 'activity', icon: Activity, label: 'Activity' },
    { id: 'stethoscope', icon: Stethoscope, label: 'Health Check' },
  ],
  'Productivity': [
    { id: 'target', icon: Target, label: 'Goals' },
    { id: 'trophy', icon: Trophy, label: 'Achievement' },
    { id: 'zap', icon: Zap, label: 'Energy' },
    { id: 'clock', icon: Clock, label: 'Time' },
    { id: 'timer', icon: Timer, label: 'Focus' },
    { id: 'check', icon: CheckCircle2, label: 'Complete' },
    { id: 'list', icon: ListTodo, label: 'Tasks' },
    { id: 'brain', icon: Brain, label: 'Think' },
    { id: 'lightbulb', icon: Lightbulb, label: 'Ideas' },
    { id: 'rocket', icon: Rocket, label: 'Launch' },
    { id: 'briefcase', icon: Briefcase, label: 'Work' },
    { id: 'calculator', icon: Calculator, label: 'Math' },
  ],
  'Learning': [
    { id: 'book', icon: BookOpen, label: 'Read' },
    { id: 'pen', icon: PenTool, label: 'Write' },
    { id: 'graduation', icon: GraduationCap, label: 'Study' },
    { id: 'languages', icon: Languages, label: 'Language' },
    { id: 'code', icon: Code, label: 'Coding' },
    { id: 'newspaper', icon: Newspaper, label: 'News' },
    { id: 'podcast', icon: Podcast, label: 'Podcast' },
    { id: 'video', icon: Video, label: 'Video' },
    { id: 'headphones', icon: Headphones, label: 'Audio' },
    { id: 'library', icon: Library, label: 'Library' },
    { id: 'laptop', icon: Laptop, label: 'Computer' },
  ],
  'Wellness': [
    { id: 'smile', icon: Smile, label: 'Mood' },
    { id: 'coffee', icon: Coffee, label: 'Coffee' },
    { id: 'music', icon: Music, label: 'Music' },
    { id: 'palette', icon: PaletteIcon, label: 'Art' },
    { id: 'camera', icon: Camera, label: 'Photo' },
    { id: 'flower', icon: Flower2, label: 'Nature' },
    { id: 'tree', icon: TreePine, label: 'Outdoors' },
    { id: 'mountain', icon: Mountain, label: 'Hiking' },
    { id: 'compass', icon: Compass, label: 'Adventure' },
    { id: 'wind', icon: Wind, label: 'Breathe' },
    { id: 'hand-heart', icon: HandHeart, label: 'Self-care' },
    { id: 'sparkles', icon: Sparkles, label: 'Joy' },
  ],
  'Social': [
    { id: 'users', icon: Users, label: 'Friends' },
    { id: 'message', icon: MessageCircle, label: 'Chat' },
    { id: 'mail', icon: Mail, label: 'Email' },
    { id: 'gift', icon: Gift, label: 'Gift' },
    { id: 'phone', icon: Phone, label: 'Call' },
    { id: 'phone-off', icon: PhoneOff, label: 'No Phone' },
    { id: 'handshake', icon: Handshake, label: 'Meet' },
    { id: 'party', icon: PartyPopper, label: 'Celebrate' },
    { id: 'heart', icon: Heart, label: 'Love' },
  ],
  'Finance': [
    { id: 'wallet', icon: Wallet, label: 'Budget' },
    { id: 'piggy', icon: PiggyBank, label: 'Save' },
    { id: 'coins', icon: Coins, label: 'Money' },
    { id: 'shopping', icon: ShoppingCart, label: 'Shopping' },
    { id: 'gem', icon: Gem, label: 'Invest' },
  ],
  'Home & Life': [
    { id: 'home', icon: Home, label: 'Home' },
    { id: 'utensils', icon: Utensils, label: 'Cook' },
    { id: 'shirt', icon: Shirt, label: 'Laundry' },
    { id: 'car', icon: Car, label: 'Drive' },
    { id: 'dog', icon: Dog, label: 'Pet' },
    { id: 'baby', icon: Baby, label: 'Family' },
    { id: 'sprout', icon: Sprout, label: 'Garden' },
    { id: 'hammer', icon: Hammer, label: 'DIY' },
  ],
  'Fun & Hobbies': [
    { id: 'gamepad', icon: Gamepad2, label: 'Gaming' },
    { id: 'tv', icon: Tv, label: 'TV' },
    { id: 'film', icon: Film, label: 'Movies' },
    { id: 'mic', icon: Mic, label: 'Sing' },
    { id: 'paintbrush', icon: Paintbrush, label: 'Paint' },
    { id: 'puzzle', icon: Puzzle, label: 'Puzzle' },
    { id: 'dice', icon: Dice1, label: 'Games' },
    { id: 'volleyball', icon: Volleyball, label: 'Sports' },
  ],
  'Symbols': [
    { id: 'star', icon: Star, label: 'Star' },
    { id: 'crown', icon: Crown, label: 'Crown' },
    { id: 'diamond', icon: Diamond, label: 'Diamond' },
    { id: 'award', icon: Award, label: 'Award' },
    { id: 'flag', icon: Flag, label: 'Flag' },
    { id: 'infinity', icon: Infinity, label: 'Infinity' },
    { id: 'rainbow', icon: Rainbow, label: 'Rainbow' },
    { id: 'wand', icon: Wand2, label: 'Magic' },
    { id: 'shield', icon: Shield, label: 'Shield' },
    { id: 'key', icon: Key, label: 'Key' },
    { id: 'anchor', icon: Anchor, label: 'Anchor' },
    { id: 'feather', icon: Feather, label: 'Feather' },
    { id: 'clover', icon: Clover, label: 'Lucky' },
    { id: 'hexagon', icon: Hexagon, label: 'Hexagon' },
  ],
}

// Flatten icons for easy lookup
const ALL_ICONS = Object.values(ICON_CATEGORIES).flat()
const getIconComponent = (iconId: string) => {
  const found = ALL_ICONS.find(i => i.id === iconId)
  return found?.icon || Target
}

const THEMES = {
  minimal: { bg: '#ffffff', text: '#1a1a1a', accent: '#000000', border: '#e5e5e5', weekend: '#f5f5f5', header: '#fafafa' },
  pastel: { bg: '#fefefe', text: '#374151', accent: '#8b5cf6', border: '#e9d5ff', weekend: '#faf5ff', header: '#f5f3ff' },
  nature: { bg: '#fefefe', text: '#166534', accent: '#22c55e', border: '#bbf7d0', weekend: '#f0fdf4', header: '#ecfdf5' },
  ocean: { bg: '#fefefe', text: '#1e40af', accent: '#3b82f6', border: '#bfdbfe', weekend: '#eff6ff', header: '#dbeafe' },
  warm: { bg: '#fffbeb', text: '#92400e', accent: '#f59e0b', border: '#fde68a', weekend: '#fef3c7', header: '#fef3c7' },
  dark: { bg: '#1a1a1a', text: '#f5f5f5', accent: '#a855f7', border: '#404040', weekend: '#262626', header: '#262626' },
  rose: { bg: '#fff1f2', text: '#9f1239', accent: '#f43f5e', border: '#fecdd3', weekend: '#ffe4e6', header: '#ffe4e6' },
  mint: { bg: '#f0fdfa', text: '#115e59', accent: '#14b8a6', border: '#99f6e4', weekend: '#ccfbf1', header: '#ccfbf1' },
}

const FONTS = {
  inter: { name: 'Inter', class: 'font-sans', style: 'font-family: Inter, system-ui, sans-serif' },
  poppins: { name: 'Poppins', class: 'font-sans', style: 'font-family: Poppins, sans-serif' },
  roboto: { name: 'Roboto', class: 'font-sans', style: 'font-family: Roboto, sans-serif' },
  playfair: { name: 'Playfair', class: 'font-serif', style: 'font-family: Playfair Display, serif' },
  mono: { name: 'Monospace', class: 'font-mono', style: 'font-family: JetBrains Mono, monospace' },
  comic: { name: 'Handwritten', class: 'font-sans', style: 'font-family: Comic Neue, cursive' },
  georgia: { name: 'Georgia', class: 'font-serif', style: 'font-family: Georgia, serif' },
  arial: { name: 'Arial', class: 'font-sans', style: 'font-family: Arial, Helvetica, sans-serif' },
}

const DEFAULT_HABITS: Habit[] = [
  { id: '1', name: 'Drink Water', icon: 'droplets' },
  { id: '2', name: 'Exercise', icon: 'dumbbell' },
  { id: '3', name: 'Read', icon: 'book' },
  { id: '4', name: 'Meditate', icon: 'wind' },
  { id: '5', name: 'Sleep 8 hours', icon: 'bed' },
]

function getDaysInMonth(month: number, year: number) {
  return new Date(year, month + 1, 0).getDate()
}

export default function PrintableHabitTrackerPage() {
  const previewRef = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(60)
  const [exporting, setExporting] = useState(false)
  const [activeSection, setActiveSection] = useState<string>('template')
  const [showIconPicker, setShowIconPicker] = useState<string | null>(null)
  const [iconCategory, setIconCategory] = useState<string>('Health & Fitness')
  
  const [config, setConfig] = useState<TrackerConfig>({
    template: 'monthly',
    month: new Date().getMonth(),
    year: new Date().getFullYear(),
    habits: DEFAULT_HABITS,
    orientation: 'landscape', // Default landscape for monthly
    gridStyle: 'box',
    cellSize: 'medium',
    theme: 'minimal',
    accentColor: '#6366f1',
    fontFamily: 'inter',
    showWeekends: true,
    showWeekNumbers: false,
    showLegend: true,
    showNotes: true,
    showTitle: true,
    showDayNames: true,
    customTitle: '',
    graphType: 'bar',
    borderRadius: 'small',
  })

  const theme = THEMES[config.theme]
  const font = FONTS[config.fontFamily]

  const updateConfig = useCallback((updates: Partial<TrackerConfig>) => {
    setConfig(prev => ({ ...prev, ...updates }))
  }, [])

  const addHabit = () => {
    if (config.habits.length >= 15) return
    const newHabit: Habit = {
      id: Date.now().toString(),
      name: '',
      icon: ALL_ICONS[config.habits.length % ALL_ICONS.length].id,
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
      orientation: 'landscape',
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

  const handlePrint = () => window.print()

  const daysInMonth = getDaysInMonth(config.month, config.year)
  const borderRadiusClass = config.borderRadius === 'none' ? '' : config.borderRadius === 'small' ? 'rounded' : config.borderRadius === 'medium' ? 'rounded-md' : 'rounded-lg'
  const cellSizeMap = { small: { w: 18, h: 18 }, medium: { w: 22, h: 22 }, large: { w: 28, h: 28 } }
  const cellSize = cellSizeMap[config.cellSize]

  // Render grid cell based on style
  const renderCell = (isWeekend: boolean) => {
    const size = cellSize.w - 4
    const weekendBg = config.showWeekends && isWeekend ? theme.weekend : 'transparent'
    
    const cellStyles: React.CSSProperties = {
      width: cellSize.w,
      height: cellSize.h,
      backgroundColor: weekendBg,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }
    
    switch (config.gridStyle) {
      case 'circle':
        return (
          <div style={cellStyles}>
            <div style={{ width: size, height: size, borderRadius: '50%', border: `1.5px solid ${theme.border}` }} />
          </div>
        )
      case 'dot':
        return (
          <div style={cellStyles}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: theme.border }} />
          </div>
        )
      case 'line':
        return (
          <div style={cellStyles}>
            <div style={{ width: size, height: 2, backgroundColor: theme.border }} />
          </div>
        )
      case 'checkbox':
        return (
          <div style={cellStyles}>
            <div style={{ width: size, height: size, border: `1.5px solid ${theme.border}`, borderRadius: 3 }}>
              <CheckCircle2 size={size - 4} style={{ opacity: 0.1, color: theme.accent }} />
            </div>
          </div>
        )
      case 'star':
        return (
          <div style={cellStyles}>
            <Star size={size - 2} style={{ color: theme.border, strokeWidth: 1.5 }} />
          </div>
        )
      default: // box
        return (
          <div style={cellStyles}>
            <div style={{ width: size, height: size, border: `1.5px solid ${theme.border}`, borderRadius: config.borderRadius === 'none' ? 0 : 2 }} />
          </div>
        )
    }
  }

  // Monthly Grid Template - LANDSCAPE
  const MonthlyTemplate = () => (
    <div className="w-full h-full flex flex-col" style={{ backgroundColor: theme.bg, color: theme.text, padding: '16px 20px', ...{ fontFamily: font.style.split(': ')[1] } }}>
      {/* Header */}
      {config.showTitle && (
        <div className="text-center mb-3" style={{ borderBottom: `2px solid ${theme.accent}`, paddingBottom: 8 }}>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: theme.accent }}>
            {config.customTitle || `${MONTHS[config.month]} ${config.year}`}
          </h1>
          <p className="text-xs opacity-60 mt-1">Habit Tracker</p>
        </div>
      )}
      
      {/* Main Grid */}
      <div className="flex-1 overflow-hidden">
        <table className="w-full border-collapse" style={{ fontSize: 10 }}>
          <thead>
            <tr style={{ backgroundColor: theme.header }}>
              <th className="text-left p-1.5 font-semibold" style={{ borderBottom: `2px solid ${theme.border}`, width: 120 }}>
                <div className="flex items-center gap-1">
                  <Target size={12} style={{ color: theme.accent }} />
                  <span>Habit</span>
                </div>
              </th>
              {Array.from({ length: daysInMonth }, (_, i) => {
                const date = new Date(config.year, config.month, i + 1)
                const dayOfWeek = date.getDay()
                const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
                return (
                  <th 
                    key={i} 
                    className="p-0 text-center font-medium"
                    style={{ 
                      borderBottom: `2px solid ${theme.border}`,
                      backgroundColor: config.showWeekends && isWeekend ? theme.weekend : 'transparent',
                      width: cellSize.w,
                    }}
                  >
                    {config.showDayNames && (
                      <div className="text-[8px] opacity-50">{DAY_NAMES[dayOfWeek]}</div>
                    )}
                    <div>{i + 1}</div>
                  </th>
                )
              })}
              <th className="p-1.5 text-center font-semibold" style={{ borderBottom: `2px solid ${theme.border}`, width: 40 }}>
                <div className="flex items-center justify-center gap-0.5">
                  <Trophy size={10} style={{ color: theme.accent }} />
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {config.habits.map((habit, idx) => {
              const IconComponent = getIconComponent(habit.icon)
              return (
                <tr key={habit.id} style={{ borderBottom: `1px solid ${theme.border}` }}>
                  <td className="p-1.5 font-medium">
                    <div className="flex items-center gap-1.5">
                      <IconComponent size={14} style={{ color: theme.accent, flexShrink: 0 }} />
                      <span className="truncate">{habit.name || `Habit ${idx + 1}`}</span>
                    </div>
                  </td>
                  {Array.from({ length: daysInMonth }, (_, i) => {
                    const date = new Date(config.year, config.month, i + 1)
                    const isWeekend = date.getDay() === 0 || date.getDay() === 6
                    return (
                      <td key={i} className="p-0 text-center">
                        {renderCell(isWeekend)}
                      </td>
                    )
                  })}
                  <td className="p-1 text-center">
                    <div style={{ width: 28, height: 16, border: `1px solid ${theme.border}`, borderRadius: 2, margin: '0 auto' }} />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Footer Section */}
      <div className="mt-3 flex gap-4" style={{ fontSize: 9 }}>
        {/* Legend */}
        {config.showLegend && (
          <div className="flex items-center gap-3 px-2 py-1.5 rounded" style={{ backgroundColor: theme.header, border: `1px solid ${theme.border}` }}>
            <span className="font-medium flex items-center gap-1">
              <FileText size={10} /> Legend:
            </span>
            <span className="flex items-center gap-1">
              <div style={{ width: 10, height: 10, border: `1px solid ${theme.border}`, backgroundColor: theme.accent, borderRadius: 2 }} /> Done
            </span>
            <span className="flex items-center gap-1">
              <div style={{ width: 10, height: 10, border: `1px solid ${theme.border}`, borderRadius: 2 }} /> Not Done
            </span>
            <span className="flex items-center gap-1">
              <div style={{ width: 10, height: 10, border: `1px solid ${theme.border}`, borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Minus size={6} />
              </div> Skip
            </span>
          </div>
        )}
        
        {/* Stats */}
        <div className="flex items-center gap-3 px-2 py-1.5 rounded" style={{ backgroundColor: theme.header, border: `1px solid ${theme.border}` }}>
          <span className="flex items-center gap-1"><Trophy size={10} style={{ color: theme.accent }} /> Best Streak: ____</span>
          <span className="flex items-center gap-1"><Activity size={10} style={{ color: theme.accent }} /> Completion: ____%</span>
        </div>
      </div>
      
      {/* Notes */}
      {config.showNotes && (
        <div className="mt-2 p-2 rounded" style={{ backgroundColor: theme.header, border: `1px solid ${theme.border}`, fontSize: 9 }}>
          <div className="flex items-center gap-1 font-medium mb-1">
            <PenTool size={10} style={{ color: theme.accent }} />
            <span>Notes & Reflections</span>
          </div>
          <div className="grid grid-cols-2 gap-x-4">
            {[1, 2].map(i => (
              <div key={i} className="h-3 border-b" style={{ borderColor: theme.border }} />
            ))}
          </div>
        </div>
      )}
      
      {/* Branding */}
      <div className="mt-2 text-center" style={{ fontSize: 8, opacity: 0.4 }}>
        Created with dailyhabitos.online • Free Printable Habit Tracker
      </div>
    </div>
  )

  // Graph Template
  const GraphTemplate = () => {
    const maxDays = daysInMonth
    
    return (
      <div className="w-full h-full flex flex-col" style={{ backgroundColor: theme.bg, color: theme.text, padding: '16px 20px', ...{ fontFamily: font.style.split(': ')[1] } }}>
        {config.showTitle && (
          <div className="text-center mb-3" style={{ borderBottom: `2px solid ${theme.accent}`, paddingBottom: 8 }}>
            <h1 className="text-2xl font-bold tracking-tight" style={{ color: theme.accent }}>
              {config.customTitle || `${MONTHS[config.month]} ${config.year}`}
            </h1>
            <p className="text-xs opacity-60 mt-1">Progress Graph</p>
          </div>
        )}
        
        <div className="flex-1 grid grid-cols-2 gap-4">
          {config.habits.slice(0, 6).map((habit, idx) => {
            const IconComponent = getIconComponent(habit.icon)
            return (
              <div key={habit.id} className="p-2 rounded" style={{ border: `1px solid ${theme.border}`, backgroundColor: theme.header }}>
                <div className="flex items-center gap-2 mb-2">
                  <IconComponent size={16} style={{ color: theme.accent }} />
                  <span className="font-medium text-sm">{habit.name || `Habit ${idx + 1}`}</span>
                </div>
                
                <div className="relative h-20 rounded" style={{ border: `1px solid ${theme.border}`, backgroundColor: theme.bg }}>
                  <div className="absolute left-1 top-0 bottom-0 flex flex-col justify-between text-[7px] opacity-50 py-1">
                    <span>100%</span>
                    <span>50%</span>
                    <span>0%</span>
                  </div>
                  
                  <div className="ml-6 mr-2 h-full flex items-end gap-px py-1">
                    {config.graphType === 'bar' && Array.from({ length: Math.min(maxDays, 31) }, (_, i) => (
                      <div 
                        key={i}
                        className="flex-1"
                        style={{ 
                          border: `1px solid ${theme.border}`,
                          borderBottom: 'none',
                          height: '100%',
                          maxWidth: 8,
                          backgroundColor: theme.bg,
                        }}
                      />
                    ))}
                    
                    {config.graphType === 'line' && (
                      <svg className="w-full h-full" preserveAspectRatio="none">
                        <line x1="0" y1="50%" x2="100%" y2="50%" stroke={theme.border} strokeDasharray="2" />
                        <polyline
                          fill="none"
                          stroke={theme.border}
                          strokeWidth="1"
                          strokeDasharray="3"
                          points={Array.from({ length: maxDays }, (_, i) => `${(i / maxDays) * 100}%,90%`).join(' ')}
                        />
                      </svg>
                    )}
                    
                    {config.graphType === 'area' && (
                      <svg className="w-full h-full" preserveAspectRatio="none">
                        <defs>
                          <linearGradient id={`grad-${idx}`} x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor={theme.accent} stopOpacity="0.2" />
                            <stop offset="100%" stopColor={theme.accent} stopOpacity="0.02" />
                          </linearGradient>
                        </defs>
                        <rect x="0" y="60%" width="100%" height="40%" fill={`url(#grad-${idx})`} />
                        <line x1="0" y1="60%" x2="100%" y2="60%" stroke={theme.border} strokeDasharray="2" />
                      </svg>
                    )}
                  </div>
                </div>
                
                <div className="flex justify-between mt-1 text-[8px] opacity-60">
                  <span>1</span>
                  <span>{Math.floor(maxDays / 2)}</span>
                  <span>{maxDays}</span>
                </div>
                
                <div className="flex gap-3 mt-1 text-[8px]">
                  <span>Streak: ____</span>
                  <span>Total: ___/{maxDays}</span>
                  <span>Rate: ___%</span>
                </div>
              </div>
            )
          })}
        </div>
        
        <div className="mt-2 text-center" style={{ fontSize: 8, opacity: 0.4 }}>
          Created with dailyhabitos.online
        </div>
      </div>
    )
  }

  // Weekly Template
  const WeeklyTemplate = () => {
    const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    
    return (
      <div className="w-full h-full flex flex-col" style={{ backgroundColor: theme.bg, color: theme.text, padding: '20px 24px', ...{ fontFamily: font.style.split(': ')[1] } }}>
        {config.showTitle && (
          <div className="text-center mb-4" style={{ borderBottom: `2px solid ${theme.accent}`, paddingBottom: 10 }}>
            <h1 className="text-2xl font-bold" style={{ color: theme.accent }}>
              {config.customTitle || 'Weekly Habit Tracker'}
            </h1>
            <p className="text-sm opacity-60 mt-1">Week of _____________, {config.year}</p>
          </div>
        )}
        
        <div className="flex-1">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr style={{ backgroundColor: theme.header }}>
                <th className="text-left p-2 font-semibold" style={{ borderBottom: `2px solid ${theme.border}`, width: 140 }}>
                  <div className="flex items-center gap-1">
                    <Target size={14} style={{ color: theme.accent }} />
                    Habit
                  </div>
                </th>
                {weekDays.map((day, i) => (
                  <th 
                    key={day} 
                    className="p-2 text-center font-semibold"
                    style={{ 
                      borderBottom: `2px solid ${theme.border}`,
                      backgroundColor: config.showWeekends && i >= 5 ? theme.weekend : 'transparent'
                    }}
                  >
                    <div className="flex flex-col items-center">
                      <Calendar size={12} style={{ color: theme.accent, marginBottom: 2 }} />
                      {day.slice(0, 3)}
                    </div>
                  </th>
                ))}
                <th className="p-2 text-center font-semibold" style={{ borderBottom: `2px solid ${theme.border}` }}>
                  <Trophy size={14} style={{ color: theme.accent }} />
                </th>
              </tr>
            </thead>
            <tbody>
              {config.habits.map((habit, idx) => {
                const IconComponent = getIconComponent(habit.icon)
                return (
                  <tr key={habit.id} style={{ borderBottom: `1px solid ${theme.border}` }}>
                    <td className="p-2 font-medium">
                      <div className="flex items-center gap-2">
                        <IconComponent size={16} style={{ color: theme.accent }} />
                        {habit.name || `Habit ${idx + 1}`}
                      </div>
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
                    <td className="p-2 text-center">
                      <div className="w-8 h-5 border mx-auto rounded" style={{ borderColor: theme.border }} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        
        {config.showNotes && (
          <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
            <div className="p-3 rounded" style={{ backgroundColor: theme.header, border: `1px solid ${theme.border}` }}>
              <div className="flex items-center gap-1 font-medium mb-2">
                <Target size={12} style={{ color: theme.accent }} />
                Weekly Goals
              </div>
              {[1, 2, 3].map(i => (
                <div key={i} className="h-4 border-b mb-1" style={{ borderColor: theme.border }} />
              ))}
            </div>
            <div className="p-3 rounded" style={{ backgroundColor: theme.header, border: `1px solid ${theme.border}` }}>
              <div className="flex items-center gap-1 font-medium mb-2">
                <PenTool size={12} style={{ color: theme.accent }} />
                Reflections
              </div>
              {[1, 2, 3].map(i => (
                <div key={i} className="h-4 border-b mb-1" style={{ borderColor: theme.border }} />
              ))}
            </div>
          </div>
        )}
        
        <div className="mt-3 text-center" style={{ fontSize: 9, opacity: 0.4 }}>
          Created with dailyhabitos.online
        </div>
      </div>
    )
  }

  // Yearly Template
  const YearlyTemplate = () => {
    const months = MONTHS.map((name, idx) => ({
      name,
      days: getDaysInMonth(idx, config.year)
    }))
    const habit = config.habits[0]
    const IconComponent = getIconComponent(habit?.icon || 'target')
    
    return (
      <div className="w-full h-full flex flex-col" style={{ backgroundColor: theme.bg, color: theme.text, padding: '16px 20px', ...{ fontFamily: font.style.split(': ')[1] } }}>
        {config.showTitle && (
          <div className="text-center mb-3">
            <h1 className="text-xl font-bold" style={{ color: theme.accent }}>
              {config.customTitle || `${config.year} Yearly Tracker`}
            </h1>
            <div className="flex items-center justify-center gap-1 text-sm opacity-70 mt-1">
              <IconComponent size={14} style={{ color: theme.accent }} />
              {habit?.name || 'Your Habit'}
            </div>
          </div>
        )}
        
        <div className="flex-1 grid grid-cols-4 gap-3">
          {months.map((month, monthIdx) => (
            <div key={month.name} className="p-2 rounded" style={{ backgroundColor: theme.header, border: `1px solid ${theme.border}` }}>
              <p className="font-medium text-xs mb-1 text-center">{month.name}</p>
              <div className="grid grid-cols-7 gap-0.5">
                {Array.from({ length: month.days }, (_, i) => {
                  const date = new Date(config.year, monthIdx, i + 1)
                  const isWeekend = date.getDay() === 0 || date.getDay() === 6
                  return (
                    <div 
                      key={i}
                      className="w-2.5 h-2.5 rounded-sm"
                      style={{ 
                        backgroundColor: config.showWeekends && isWeekend ? theme.weekend : theme.border,
                        opacity: 0.4
                      }}
                    />
                  )
                })}
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-3 flex justify-center gap-4 text-xs">
          <span className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: theme.border, opacity: 0.4 }} /> Not Done
          </span>
          <span className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: theme.accent }} /> Done
          </span>
        </div>
        
        <div className="mt-2 text-center text-xs">
          Total: ____/365 days | Best Streak: ____ days | Current Streak: ____ days
        </div>
        
        <div className="mt-2 text-center" style={{ fontSize: 8, opacity: 0.4 }}>
          Created with dailyhabitos.online
        </div>
      </div>
    )
  }

  // Mini Template
  const MiniTemplate = () => (
    <div className="w-full h-full grid grid-cols-2 grid-rows-2 gap-3" style={{ backgroundColor: theme.bg, color: theme.text, padding: 16, ...{ fontFamily: font.style.split(': ')[1] } }}>
      {config.habits.slice(0, 4).map((habit, idx) => {
        const IconComponent = getIconComponent(habit.icon)
        return (
          <div key={habit.id} className="rounded-lg p-3" style={{ border: `1px solid ${theme.border}`, backgroundColor: theme.header }}>
            <div className="text-center mb-2">
              <IconComponent size={20} style={{ color: theme.accent, margin: '0 auto' }} />
              <p className="text-xs font-medium mt-1">{habit.name || `Habit ${idx + 1}`}</p>
              <p className="text-[9px] opacity-60">{MONTHS[config.month]} {config.year}</p>
            </div>
            
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: daysInMonth }, (_, i) => (
                <div 
                  key={i}
                  className="w-4 h-4 border rounded-sm flex items-center justify-center text-[7px]"
                  style={{ borderColor: theme.border }}
                >
                  {i + 1}
                </div>
              ))}
            </div>
            
            <div className="mt-2 text-[9px] text-center">
              Done: ___/{daysInMonth} | Streak: ___
            </div>
          </div>
        )
      })}
    </div>
  )

  const renderTemplate = () => {
    switch (config.template) {
      case 'weekly': return <WeeklyTemplate />
      case 'yearly': return <YearlyTemplate />
      case 'mini': return <MiniTemplate />
      case 'graph': return <GraphTemplate />
      default: return <MonthlyTemplate />
    }
  }

  // Icon Picker Modal
  const IconPicker = ({ habitId }: { habitId: string }) => (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowIconPicker(null)}>
      <div className="bg-card rounded-xl border border-border p-4 w-[480px] max-h-[70vh] overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold">Choose Icon</h3>
          <button onClick={() => setShowIconPicker(null)} className="p-1 hover:bg-surface rounded">
            <X size={18} />
          </button>
        </div>
        
        {/* Category Tabs */}
        <div className="flex flex-wrap gap-1 mb-3">
          {Object.keys(ICON_CATEGORIES).map(cat => (
            <button
              key={cat}
              onClick={() => setIconCategory(cat)}
              className={`px-2 py-1 text-xs rounded transition-colors ${
                iconCategory === cat ? 'bg-primary text-white' : 'bg-surface hover:bg-surface-secondary'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        
        {/* Icons Grid */}
        <div className="grid grid-cols-8 gap-2 max-h-[300px] overflow-y-auto p-1">
          {ICON_CATEGORIES[iconCategory as keyof typeof ICON_CATEGORIES]?.map(item => {
            const IconComp = item.icon
            return (
              <button
                key={item.id}
                onClick={() => {
                  updateHabit(habitId, { icon: item.id })
                  setShowIconPicker(null)
                }}
                className="flex flex-col items-center gap-1 p-2 rounded-lg hover:bg-surface transition-colors"
                title={item.label}
              >
                <IconComp size={20} />
                <span className="text-[9px] text-foreground-muted truncate w-full text-center">{item.label}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Grid3X3 size={20} className="text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-foreground">Printable Habit Tracker</h1>
              <p className="text-xs text-foreground-muted">Create custom A4 trackers • No login required</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={resetConfig} className="flex items-center gap-1.5 px-3 py-2 text-sm border border-border rounded-lg hover:bg-surface transition-colors">
              <RotateCcw size={14} /> Reset
            </button>
            <button onClick={exportPNG} disabled={exporting} className="flex items-center gap-1.5 px-3 py-2 text-sm border border-border rounded-lg hover:bg-surface transition-colors disabled:opacity-50">
              <Image size={14} /> PNG
            </button>
            <button onClick={exportPDF} disabled={exporting} className="flex items-center gap-1.5 px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50">
              <Download size={14} /> {exporting ? 'Exporting...' : 'Download PDF'}
            </button>
            <button onClick={handlePrint} className="flex items-center gap-1.5 px-3 py-2 text-sm border border-border rounded-lg hover:bg-surface transition-colors">
              <Printer size={14} /> Print
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Panel */}
          <div className="lg:col-span-4 xl:col-span-3 space-y-3">
            {/* Template */}
            <div className="bg-card rounded-xl border border-border overflow-hidden">
              <button onClick={() => setActiveSection(activeSection === 'template' ? '' : 'template')} className="w-full flex items-center justify-between p-3 hover:bg-surface transition-colors">
                <span className="flex items-center gap-2 font-medium text-sm">
                  <Layout size={16} className="text-primary" /> Template
                </span>
                <ChevronDown size={16} className={`transition-transform ${activeSection === 'template' ? 'rotate-180' : ''}`} />
              </button>
              {activeSection === 'template' && (
                <div className="p-3 pt-0 space-y-3">
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'monthly', label: 'Monthly', icon: Grid3X3 },
                      { id: 'weekly', label: 'Weekly', icon: CalendarDays },
                      { id: 'graph', label: 'Graph', icon: BarChart3 },
                      { id: 'yearly', label: 'Yearly', icon: CalendarRange },
                      { id: 'mini', label: 'Mini 4x', icon: LayoutGrid },
                    ].map(t => (
                      <button
                        key={t.id}
                        onClick={() => updateConfig({ 
                          template: t.id as TrackerConfig['template'],
                          orientation: t.id === 'monthly' || t.id === 'graph' ? 'landscape' : 'portrait'
                        })}
                        className={`flex flex-col items-center gap-1 p-2 rounded-lg border text-xs transition-colors ${
                          config.template === t.id ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-surface'
                        }`}
                      >
                        <t.icon size={16} />
                        {t.label}
                      </button>
                    ))}
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <select value={config.month} onChange={(e) => updateConfig({ month: parseInt(e.target.value) })} className="px-2 py-1.5 bg-background border border-border rounded-lg text-sm">
                      {MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}
                    </select>
                    <select value={config.year} onChange={(e) => updateConfig({ year: parseInt(e.target.value) })} className="px-2 py-1.5 bg-background border border-border rounded-lg text-sm">
                      {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                  </div>
                  
                  {config.template === 'graph' && (
                    <div className="flex gap-1">
                      {['bar', 'line', 'area'].map(type => (
                        <button key={type} onClick={() => updateConfig({ graphType: type as TrackerConfig['graphType'] })}
                          className={`flex-1 py-1.5 text-xs rounded-lg border capitalize ${config.graphType === type ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-surface'}`}>
                          {type}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Habits */}
            <div className="bg-card rounded-xl border border-border overflow-hidden">
              <button onClick={() => setActiveSection(activeSection === 'habits' ? '' : 'habits')} className="w-full flex items-center justify-between p-3 hover:bg-surface transition-colors">
                <span className="flex items-center gap-2 font-medium text-sm">
                  <Sparkles size={16} className="text-primary" /> Habits ({config.habits.length})
                </span>
                <ChevronDown size={16} className={`transition-transform ${activeSection === 'habits' ? 'rotate-180' : ''}`} />
              </button>
              {activeSection === 'habits' && (
                <div className="p-3 pt-0 space-y-2 max-h-[300px] overflow-y-auto">
                  {config.habits.map((habit, idx) => {
                    const IconComponent = getIconComponent(habit.icon)
                    return (
                      <div key={habit.id} className="flex items-center gap-1.5">
                        <GripVertical size={12} className="text-foreground-muted cursor-grab flex-shrink-0" />
                        <button
                          onClick={() => setShowIconPicker(habit.id)}
                          className="p-1.5 bg-surface rounded-lg hover:bg-surface-secondary transition-colors flex-shrink-0"
                          title="Change icon"
                        >
                          <IconComponent size={16} className="text-primary" />
                        </button>
                        <input
                          type="text"
                          value={habit.name}
                          onChange={(e) => updateHabit(habit.id, { name: e.target.value })}
                          placeholder={`Habit ${idx + 1}`}
                          className="flex-1 px-2 py-1.5 bg-background border border-border rounded-lg text-sm min-w-0"
                        />
                        <button onClick={() => removeHabit(habit.id)} className="p-1.5 text-foreground-muted hover:text-red-500 transition-colors flex-shrink-0">
                          <X size={14} />
                        </button>
                      </div>
                    )
                  })}
                  {config.habits.length < 15 && (
                    <button onClick={addHabit} className="w-full flex items-center justify-center gap-1.5 p-2 border border-dashed border-border rounded-lg text-xs text-foreground-muted hover:text-foreground hover:border-foreground-muted transition-colors">
                      <Plus size={14} /> Add Habit
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Design */}
            <div className="bg-card rounded-xl border border-border overflow-hidden">
              <button onClick={() => setActiveSection(activeSection === 'design' ? '' : 'design')} className="w-full flex items-center justify-between p-3 hover:bg-surface transition-colors">
                <span className="flex items-center gap-2 font-medium text-sm">
                  <Sliders size={16} className="text-primary" /> Design
                </span>
                <ChevronDown size={16} className={`transition-transform ${activeSection === 'design' ? 'rotate-180' : ''}`} />
              </button>
              {activeSection === 'design' && (
                <div className="p-3 pt-0 space-y-3">
                  <div>
                    <p className="text-xs text-foreground-muted mb-1.5">Grid Style</p>
                    <div className="grid grid-cols-6 gap-1">
                      {[
                        { id: 'box', icon: Square },
                        { id: 'circle', icon: Circle },
                        { id: 'dot', icon: CircleDot },
                        { id: 'line', icon: Minus },
                        { id: 'checkbox', icon: CheckCircle2 },
                        { id: 'star', icon: Star },
                      ].map(s => (
                        <button key={s.id} onClick={() => updateConfig({ gridStyle: s.id as TrackerConfig['gridStyle'] })}
                          className={`flex items-center justify-center p-2 rounded-lg border ${config.gridStyle === s.id ? 'border-primary bg-primary/10' : 'border-border hover:bg-surface'}`}>
                          <s.icon size={14} />
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  <div>
                    <p className="text-xs text-foreground-muted mb-1.5">Cell Size</p>
                    <div className="flex gap-1">
                      {['small', 'medium', 'large'].map(size => (
                        <button key={size} onClick={() => updateConfig({ cellSize: size as TrackerConfig['cellSize'] })}
                          className={`flex-1 py-1.5 text-xs rounded-lg border capitalize ${config.cellSize === size ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-surface'}`}>
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  <div className="space-y-1.5 text-sm">
                    {[
                      { key: 'showWeekends', label: 'Highlight weekends' },
                      { key: 'showDayNames', label: 'Show day names' },
                      { key: 'showLegend', label: 'Show legend' },
                      { key: 'showNotes', label: 'Show notes' },
                      { key: 'showTitle', label: 'Show title' },
                    ].map(opt => (
                      <label key={opt.key} className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" checked={config[opt.key as keyof TrackerConfig] as boolean}
                          onChange={(e) => updateConfig({ [opt.key]: e.target.checked })} className="rounded border-border" />
                        <span className="text-xs">{opt.label}</span>
                      </label>
                    ))}
                  </div>
                  
                  <div>
                    <p className="text-xs text-foreground-muted mb-1.5">Custom Title</p>
                    <input type="text" value={config.customTitle} onChange={(e) => updateConfig({ customTitle: e.target.value })}
                      placeholder="Leave empty for default" className="w-full px-2 py-1.5 bg-background border border-border rounded-lg text-sm" />
                  </div>
                </div>
              )}
            </div>

            {/* Theme */}
            <div className="bg-card rounded-xl border border-border overflow-hidden">
              <button onClick={() => setActiveSection(activeSection === 'theme' ? '' : 'theme')} className="w-full flex items-center justify-between p-3 hover:bg-surface transition-colors">
                <span className="flex items-center gap-2 font-medium text-sm">
                  <Palette size={16} className="text-primary" /> Theme
                </span>
                <ChevronDown size={16} className={`transition-transform ${activeSection === 'theme' ? 'rotate-180' : ''}`} />
              </button>
              {activeSection === 'theme' && (
                <div className="p-3 pt-0 space-y-3">
                  <div>
                    <p className="text-xs text-foreground-muted mb-1.5">Color Theme</p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[
                        { id: 'minimal', label: 'Minimal', colors: ['#fff', '#000'] },
                        { id: 'pastel', label: 'Pastel', colors: ['#faf5ff', '#8b5cf6'] },
                        { id: 'nature', label: 'Nature', colors: ['#f0fdf4', '#22c55e'] },
                        { id: 'ocean', label: 'Ocean', colors: ['#eff6ff', '#3b82f6'] },
                        { id: 'warm', label: 'Warm', colors: ['#fef3c7', '#f59e0b'] },
                        { id: 'rose', label: 'Rose', colors: ['#ffe4e6', '#f43f5e'] },
                        { id: 'mint', label: 'Mint', colors: ['#ccfbf1', '#14b8a6'] },
                        { id: 'dark', label: 'Dark', colors: ['#1a1a1a', '#a855f7'] },
                      ].map(t => (
                        <button key={t.id} onClick={() => updateConfig({ theme: t.id as TrackerConfig['theme'] })}
                          className={`flex flex-col items-center gap-1 p-2 rounded-lg border ${config.theme === t.id ? 'border-primary bg-primary/10' : 'border-border hover:bg-surface'}`}>
                          <div className="flex gap-0.5">
                            <div className="w-3 h-3 rounded-full border" style={{ backgroundColor: t.colors[0] }} />
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: t.colors[1] }} />
                          </div>
                          <span className="text-[10px]">{t.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  <div>
                    <p className="text-xs text-foreground-muted mb-1.5">Accent Color</p>
                    <div className="flex gap-2">
                      <input type="color" value={config.accentColor} onChange={(e) => updateConfig({ accentColor: e.target.value })}
                        className="w-8 h-8 rounded cursor-pointer border border-border" />
                      <input type="text" value={config.accentColor} onChange={(e) => updateConfig({ accentColor: e.target.value })}
                        className="flex-1 px-2 py-1 bg-background border border-border rounded-lg text-xs font-mono" />
                    </div>
                  </div>
                  
                  <div>
                    <p className="text-xs text-foreground-muted mb-1.5">Font</p>
                    <div className="grid grid-cols-2 gap-1">
                      {Object.entries(FONTS).map(([id, f]) => (
                        <button key={id} onClick={() => updateConfig({ fontFamily: id as TrackerConfig['fontFamily'] })}
                          className={`py-1.5 text-xs rounded-lg border ${config.fontFamily === id ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-surface'}`}>
                          {f.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Preview Panel */}
          <div className="lg:col-span-8 xl:col-span-9">
            <div className="bg-card rounded-xl border border-border p-3">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-sm text-foreground-muted">
                  <Eye size={14} />
                  <span>A4 {config.orientation === 'landscape' ? '(297×210mm)' : '(210×297mm)'}</span>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => setZoom(Math.max(25, zoom - 10))} className="p-1.5 hover:bg-surface rounded transition-colors">
                    <ZoomOut size={14} />
                  </button>
                  <span className="text-xs w-10 text-center">{zoom}%</span>
                  <button onClick={() => setZoom(Math.min(100, zoom + 10))} className="p-1.5 hover:bg-surface rounded transition-colors">
                    <ZoomIn size={14} />
                  </button>
                </div>
              </div>
              
              <div className="overflow-auto bg-gray-100 dark:bg-gray-900 rounded-lg p-6 flex justify-center" style={{ maxHeight: '75vh' }}>
                <div
                  ref={previewRef}
                  className="bg-white shadow-2xl"
                  style={{
                    width: config.orientation === 'landscape' ? '297mm' : '210mm',
                    height: config.orientation === 'landscape' ? '210mm' : '297mm',
                    transform: `scale(${zoom / 100})`,
                    transformOrigin: 'top center',
                    minWidth: config.orientation === 'landscape' ? '297mm' : '210mm',
                  }}
                >
                  {renderTemplate()}
                </div>
              </div>
            </div>
            
            <div className="mt-3 p-3 bg-surface rounded-xl border border-border">
              <div className="flex items-start gap-2">
                <Lightbulb size={16} className="text-primary mt-0.5 flex-shrink-0" />
                <div className="text-xs text-foreground-muted space-y-1">
                  <p><strong>Tips:</strong> Monthly & Graph templates use landscape for better fit. Click any icon to change it from 100+ options!</p>
                  <p>Print on A4 paper • Laminate for dry-erase reuse • Put somewhere visible for daily tracking</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Icon Picker Modal */}
      {showIconPicker && <IconPicker habitId={showIconPicker} />}
      
      <style jsx global>{`
        @media print {
          body * { visibility: hidden; }
          #preview-container, #preview-container * { visibility: visible; }
          #preview-container { position: absolute; left: 0; top: 0; }
        }
      `}</style>
    </div>
  )
}
