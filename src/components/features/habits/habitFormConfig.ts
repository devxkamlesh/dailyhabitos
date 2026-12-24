import { 
  Sunrise, Briefcase, Moon, Heart, Target, Sun, CloudSun, Sunset, Star, 
  Timer, Droplets, BookOpen, Footprints, Dumbbell, Coffee, MoreHorizontal,
  Brain, Wallet, Users, Palette, GraduationCap, Activity
} from 'lucide-react'
import type { HabitCategory, HabitType, HabitFrequency } from '@/types/database'

export const categories: { value: HabitCategory; label: string; icon: typeof Sunrise }[] = [
  { value: 'morning', label: 'Morning', icon: Sunrise },
  { value: 'afternoon', label: 'Afternoon', icon: Sun },
  { value: 'evening', label: 'Evening', icon: Sunset },
  { value: 'night', label: 'Night', icon: Moon },
  { value: 'health', label: 'Health', icon: Heart },
  { value: 'fitness', label: 'Fitness', icon: Activity },
  { value: 'work', label: 'Work', icon: Briefcase },
  { value: 'learning', label: 'Learning', icon: GraduationCap },
  { value: 'mindfulness', label: 'Mindfulness', icon: Brain },
  { value: 'social', label: 'Social', icon: Users },
  { value: 'finance', label: 'Finance', icon: Wallet },
  { value: 'creative', label: 'Creative', icon: Palette },
  { value: 'general', label: 'General', icon: Target },
]

export const frequencies: { value: HabitFrequency; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekdays', label: 'Weekdays' },
  { value: 'weekends', label: 'Weekends' },
  { value: 'custom', label: 'Custom' },
]

export const habitTypes: { value: HabitType; label: string; desc: string }[] = [
  { value: 'boolean', label: 'Yes / No', desc: 'Simple completion tracking' },
  { value: 'numeric', label: 'Numeric Target', desc: 'Track values (e.g., 30 min, 10 pages)' },
]

export const predefinedUnits: { value: string; label: string; icon: typeof Timer }[] = [
  { value: 'minutes', label: 'Minutes', icon: Timer },
  { value: 'pages', label: 'Pages', icon: BookOpen },
  { value: 'liters', label: 'Liters', icon: Droplets },
  { value: 'glasses', label: 'Glasses', icon: Coffee },
  { value: 'steps', label: 'Steps', icon: Footprints },
  { value: 'reps', label: 'Reps', icon: Dumbbell },
  { value: 'km', label: 'Kilometers', icon: Footprints },
  { value: 'other', label: 'Other', icon: MoreHorizontal },
]

export const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export const habitColors = [
  { value: '#6366f1', label: 'Indigo' },
  { value: '#8b5cf6', label: 'Purple' },
  { value: '#ec4899', label: 'Pink' },
  { value: '#ef4444', label: 'Red' },
  { value: '#f97316', label: 'Orange' },
  { value: '#eab308', label: 'Yellow' },
  { value: '#22c55e', label: 'Green' },
  { value: '#14b8a6', label: 'Teal' },
  { value: '#06b6d4', label: 'Cyan' },
  { value: '#3b82f6', label: 'Blue' },
]

// Time presets for quick selection
export const timePresets = [
  { label: 'Early Morning', time: '05:00' },
  { label: 'Morning', time: '08:00' },
  { label: 'Late Morning', time: '10:00' },
  { label: 'Afternoon', time: '14:00' },
  { label: 'Late Afternoon', time: '17:00' },
  { label: 'Evening', time: '19:00' },
  { label: 'Night', time: '21:00' },
]

/** Lucide icon names offered when creating a habit. */
export const habitIcons = ['check', 'target', 'star', 'heart', 'zap', 'flame', 'trophy', 'book', 'calendar', 'clock']
