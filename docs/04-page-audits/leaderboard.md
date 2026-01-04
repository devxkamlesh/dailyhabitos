# Leaderboard Page Audit

**Last Updated:** December 25, 2025  
**Status:** Audited  
**Route:** `/leaderboard`

## Overview

Global leaderboard showing top users ranked by XP. Displays user rankings with privacy controls for opt-in visibility.

## Page Components

### Server Component
- Fetches top 50 users by XP
- Gets current user's global rank
- Filters by `show_on_leaderboard` privacy setting

### Client Component
- `LeaderboardPageClient` - Leaderboard display
- User ranking cards
- Current user highlight
- Rank position indicator

## Data Flow

### Read Operations
1. `user_rewards` with `profiles` join - Top 50 by XP
2. `get_user_global_rank` RPC - Current user's rank

### Privacy Controls
- Only shows users with `show_on_leaderboard = true`
- Users can opt-out via profile settings
- Display name used (not email)

## Security Assessment

### Authentication
- Server-side auth check via `getUser()`
- Returns null if not authenticated

### Data Access
- Leaderboard data is intentionally public (for opted-in users)
- Only displays: display_name, avatar_url, xp, level, streak
- No sensitive data exposed (email, user_id hidden)

### Privacy Considerations
- Opt-in system respects user privacy
- Default is `show_on_leaderboard = false`
- Users must explicitly enable visibility

## Security Status: ✅ Secure

Privacy controls properly implemented. Only opted-in users visible on leaderboard.

## Performance Notes

- Limited to top 50 users
- Single join query efficient
- RPC for user rank may need index optimization

## Related Documentation

- [[../03-apis/leaderboard|Leaderboard APIs]]
- [[../03-apis/profile|Profile APIs]]
- [[profile|Profile Page]]

---

**Author:** Kiro (Senior Engineering Auditor)  
**Updated:** December 25, 2025
