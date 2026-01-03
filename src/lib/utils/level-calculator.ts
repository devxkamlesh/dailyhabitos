/**
 * Level Calculator Utility
 * SINGLE SOURCE OF TRUTH for level calculations across the app
 * 
 * Formula: XP required for level N = XP_BASE * N * (1 + N * XP_MULTIPLIER)
 * 
 * With XP_BASE=500, XP_MULTIPLIER=0.1:
 * - Level 1: 500 * 1 * (1 + 1 * 0.1) = 550 XP
 * - Level 2: 500 * 2 * (1 + 2 * 0.1) = 1200 XP (cumulative: 1750)
 * - Level 3: 500 * 3 * (1 + 3 * 0.1) = 1950 XP (cumulative: 3700)
 * - Level 4: 500 * 4 * (1 + 4 * 0.1) = 2800 XP (cumulative: 6500)
 * - Level 5: 500 * 5 * (1 + 5 * 0.1) = 3750 XP (cumulative: 10250)
 * etc.
 * 
 * This matches the database function in 015_functions.sql
 */

// Constants - DO NOT CHANGE without updating database function
export const XP_BASE = 500
export const XP_MULTIPLIER = 0.1

/**
 * Calculate XP required for a specific level
 */
export function getXpForLevel(level: number): number {
  return Math.floor(XP_BASE * level * (1 + level * XP_MULTIPLIER))
}

/**
 * Calculate cumulative XP required to reach a level
 */
export function getCumulativeXpForLevel(level: number): number {
  let total = 0
  for (let i = 1; i < level; i++) {
    total += getXpForLevel(i)
  }
  return total
}

/**
 * Calculate level from total XP
 */
export function calculateLevelFromXP(totalXp: number): {
  level: number
  xpInCurrentLevel: number
  xpForNextLevel: number
  progress: number
} {
  let level = 1
  let xpRemaining = totalXp

  while (level < 100) {
    const xpForThisLevel = getXpForLevel(level)
    if (xpRemaining < xpForThisLevel) break
    xpRemaining -= xpForThisLevel
    level++
  }

  const xpForNextLevel = getXpForLevel(level)
  const progress = Math.min(100, Math.round((xpRemaining / xpForNextLevel) * 100))

  return {
    level,
    xpInCurrentLevel: xpRemaining,
    xpForNextLevel,
    progress,
  }
}

/**
 * Get level progress info (alias for calculateLevelFromXP with different return shape)
 */
export function getLevelProgress(totalXp: number) {
  const info = calculateLevelFromXP(totalXp)
  return {
    level: info.level,
    currentXp: info.xpInCurrentLevel,
    nextLevelXp: info.xpForNextLevel,
    progress: info.progress,
  }
}
