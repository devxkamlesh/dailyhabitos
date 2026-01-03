# Leaderboard APIs

**Analysis Date:** December 25, 2025  
**Status:** ✅ SECURE - All endpoints properly protected  
**Total Endpoints:** 4 leaderboard endpoints  

## Overview

The leaderboard API system provides global and friends rankings with multiple sorting options, time filters, and privacy controls. All endpoints are properly secured with user authentication.

## Security Implementation

### User Authentication
- **Middleware:** `validateAuth()` - Validates user JWT token
- **Rate Limiting:** All endpoints protected with API rate limiting
- **Privacy Controls:** Users can opt out of public leaderboards

## API Endpoints

### GET /api/leaderboard
**Purpose:** Get leaderboard data  
**Security:** ✅ User auth required  
**Parameters:**
- `type` - `global` or `friends` (default: global)
- `sort_by` - `xp`, `streak`, or `level` (default: xp)
- `time_filter` - `daily`, `weekly`, `monthly`, `all_time` (default: all_time)
- `limit` - Results limit (default: 100)
- `offset` - Pagination offset (default: 0)

**Response Structure:**
```typescript
{
  success: true,
  data: {
    leaderboard: LeaderboardEntry[],
    userRank: number,
    previousRank: number | null,
    type: string,
    sortBy: string,
    timeFilter: string,
    milestone: Milestone | null,
    pagination: { limit, offset, hasMore }
  }
}
```

### PUT /api/leaderboard/opt-out
**Purpose:** Toggle leaderboard visibility  
**Security:** ✅ User auth required  
**Input:**
- `show_on_leaderboard` - Boolean

**Process:**
- Updates user's leaderboard visibility preference
- Immediate effect on public rankings
- Does not affect friends leaderboard

### GET /api/leaderboard/history
**Purpose:** Get rank history  
**Security:** ✅ User auth required  
**Returns:**
- Historical rank data (30 days)
- Rank changes over time
- Milestone achievements

### GET /api/leaderboard/search
**Purpose:** Search users on leaderboard  
**Security:** ✅ User auth required  
**Parameters:**
- `query` - Search string
- `sort_by` - Ranking type

## Leaderboard Types

### Global Leaderboard
- All users (respecting privacy settings)
- Multiple sort options (XP, streak, level)
- Time-filtered views

### Friends Leaderboard
- Only friends and self
- Same sort options
- Weekly winner tracking
- Streak champion identification

### Ranking Metrics
1. **XP Ranking** - Total experience points
2. **Streak Ranking** - Current streak length
3. **Level Ranking** - Current level

## Security Analysis

### ✅ Properly Secured Features

1. **User Authentication:** All endpoints require valid JWT
2. **Rate Limiting:** Prevents leaderboard spam
3. **Privacy Controls:** Opt-out from public rankings
4. **Friends Isolation:** Friends leaderboard respects friendships
5. **Graceful Errors:** Returns empty data on errors

### ✅ Privacy Features

1. **Opt-Out Option:** Users can hide from public leaderboards
2. **Friends-Only Mode:** Private leaderboard with friends
3. **Display Name Control:** Users control visible name
4. **No Sensitive Data:** Only ranking metrics exposed

## Oracle Cloud Migration Notes

### Database Considerations
- Leaderboard data derived from user_rewards
- Rank history in leaderboard_history table
- Milestones in rank_milestones table

### Performance Optimizations
- Index user_rewards for ranking queries
- Cache top 100 rankings
- Efficient pagination with offset

## Implementation Quality

**Rating:** ⭐⭐⭐⭐⭐ Excellent  
**Security:** ✅ All endpoints properly secured  
**Privacy:** ✅ Comprehensive privacy controls  
**Performance:** ✅ Efficient ranking queries  

## Related Documentation

- [[04-page-audits/leaderboard]] - Leaderboard page audit
- [[03-apis/social#Friends Leaderboard]] - Social leaderboard
- [[01-architecture/backend#Social Service]] - Service layer