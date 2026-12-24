/** The six streak badges. A badge is earned once your longest streak reaches its days. */
export const STREAK_BADGES = [
  { days: 7, name: 'Week Warrior' },
  { days: 14, name: 'Fortnight Fighter' },
  { days: 30, name: 'Monthly Master' },
  { days: 60, name: 'Discipline Warrior' },
  { days: 100, name: 'Century Champion' },
  { days: 365, name: 'Year Legend' },
] as const

export function badgesFor(longestStreak: number) {
  return STREAK_BADGES.map((badge) => ({ ...badge, earned: longestStreak >= badge.days }))
}
