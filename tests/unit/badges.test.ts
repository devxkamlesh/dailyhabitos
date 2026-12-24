import { describe, expect, it } from '@jest/globals'
import { STREAK_BADGES, badgesFor } from '@/lib/badges'

const earned = (longestStreak: number) => badgesFor(longestStreak).filter((b) => b.earned).map((b) => b.days)

describe('badgesFor', () => {
  it('has six badges in rising order', () => {
    expect(STREAK_BADGES.map((b) => b.days)).toEqual([7, 14, 30, 60, 100, 365])
  })

  it('gives nothing before day 7 and the first badge on day 7', () => {
    expect(earned(0)).toEqual([])
    expect(earned(6)).toEqual([])
    expect(earned(7)).toEqual([7])
  })

  it('keeps every earlier badge', () => {
    expect(earned(99)).toEqual([7, 14, 30, 60])
    expect(earned(400)).toEqual([7, 14, 30, 60, 100, 365])
  })
})
