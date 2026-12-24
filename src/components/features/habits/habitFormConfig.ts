import type { HabitInput } from '@/lib/habits/types'
import { EVERY_DAY, WEEKDAYS } from '@/lib/habits/rules'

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

export const GROUPS = ['Morning', 'Afternoon', 'Evening', 'Health', 'Fitness', 'Learning', 'Work', 'Mind']
export const UNITS = ['glasses', 'minutes', 'pages', 'steps', 'km', 'reps', 'litres', 'words']

export const NEW_HABIT: HabitInput = {
  name: '', note: null, icon: 'check', color: '#6366f1', group: null, kind: 'yes_no', unit: null, weekdays: EVERY_DAY, target: 1,
}

const MON_WED_FRI = 21
const common = (name: string, icon: string, color: string, group: string, rest: Partial<HabitInput> = {}): HabitInput =>
  ({ ...NEW_HABIT, name, icon, color, group, ...rest })

/** What a new person can pick from. Small things that fit in a day. */
export const COMMON_HABITS: HabitInput[] = [
  common('Drink water', 'droplets', '#06b6d4', 'Health', { kind: 'number', unit: 'glasses', target: 8 }),
  common('Go for a walk', 'footprints', '#22c55e', 'Health'),
  common('Read', 'book', '#f97316', 'Evening', { kind: 'number', unit: 'pages', target: 10 }),
  common('Work out', 'dumbbell', '#ef4444', 'Fitness', { weekdays: MON_WED_FRI }),
  common('Meditate', 'brain', '#8b5cf6', 'Morning'),
  common('Stretch', 'sun', '#eab308', 'Morning'),
  common('In bed on time', 'bed', '#6366f1', 'Evening'),
  common('Eat vegetables', 'carrot', '#22c55e', 'Health'),
  common('Practise a language', 'languages', '#3b82f6', 'Learning'),
  common('Plan the day', 'notebook', '#14b8a6', 'Work', { weekdays: WEEKDAYS }),
  common('No phone in bed', 'phone', '#ec4899', 'Evening'),
  common('Tidy up', 'house', '#14b8a6', 'Afternoon'),
]
