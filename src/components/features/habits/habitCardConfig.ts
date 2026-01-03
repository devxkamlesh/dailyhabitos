import { 
  Sunrise, Briefcase, Moon, Heart, Target, Sun, Sunset,
  Brain, Wallet, Users, Palette, GraduationCap, Activity
} from 'lucide-react'

export const categoryIcons: Record<string, typeof Sunrise> = {
  morning: Sunrise,
  afternoon: Sun,
  evening: Sunset,
  night: Moon,
  health: Heart,
  fitness: Activity,
  work: Briefcase,
  learning: GraduationCap,
  mindfulness: Brain,
  social: Users,
  finance: Wallet,
  creative: Palette,
  general: Target,
}

export const categoryColors: Record<string, string> = {
  morning: '#f97316',
  afternoon: '#eab308',
  evening: '#f59e0b',
  night: '#8b5cf6',
  health: '#ef4444',
  fitness: '#22c55e',
  work: '#3b82f6',
  learning: '#06b6d4',
  mindfulness: '#a855f7',
  social: '#ec4899',
  finance: '#14b8a6',
  creative: '#f472b6',
  general: '#6366f1',
}
