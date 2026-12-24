import {
  Apple, Bed, BookOpen, Brain, Brush, Carrot, Check, Coffee, Dog, Droplets, Dumbbell, Flame, Footprints, GraduationCap, Guitar, Heart,
  House, Languages, Leaf, Moon, NotebookPen, Pill, SmartphoneNfc, Sparkles, Star, Sun, Target, Users, Wallet, type LucideIcon,
} from 'lucide-react'

/** The icons somebody can choose from. The name is what the database keeps. */
export const HABIT_ICONS: Record<string, LucideIcon> = {
  check: Check, target: Target, star: Star, heart: Heart, flame: Flame, droplets: Droplets, book: BookOpen, footprints: Footprints,
  dumbbell: Dumbbell, brain: Brain, moon: Moon, bed: Bed, sun: Sun, apple: Apple, carrot: Carrot, pill: Pill, coffee: Coffee,
  notebook: NotebookPen, languages: Languages, graduation: GraduationCap, guitar: Guitar, brush: Brush, phone: SmartphoneNfc,
  house: House, leaf: Leaf, dog: Dog, users: Users, wallet: Wallet, sparkles: Sparkles,
}

export const iconFor = (name: string | null): LucideIcon => HABIT_ICONS[name ?? ''] ?? Target
