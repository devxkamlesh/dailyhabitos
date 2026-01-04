export const APP_NAME = 'Daily Habit OS';

// All plans have unlimited core features now (January 2026)
export const PLAN_LIMITS = {
  free: { maxHabits: -1, maxProjects: -1 },
  pro: { maxHabits: -1, maxProjects: -1 },
  premium: { maxHabits: -1, maxProjects: -1 },
} as const;

export const XP_PER_HABIT = 10;
export const XP_PER_LEVEL = 100;
export const COINS_PER_HABIT = 5;

export const ROUTES = {
  home: '/',
  login: '/login',
  signup: '/signup',
  dashboard: '/dashboard',
  habits: '/habits',
  projects: '/projects',
  analytics: '/analytics',
  settings: '/settings',
  admin: '/admin',
} as const;
