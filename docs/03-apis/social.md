# Social & Friends APIs

**Analysis Date:** December 25, 2025  
**Status:** ✅ SECURE - All endpoints properly protected with user authentication  
**Total Endpoints:** 12+ social endpoints across friends, leaderboards, and blocking  

## Overview

The social API system provides comprehensive friend management, leaderboards, user search, and social interaction features. All endpoints are properly secured with user authentication and include privacy controls.

## Security Implementation

### User Authentication
- **Middleware:** `validateAuth()` - Validates user JWT token
- **Rate Limiting:** All endpoints protected with API rate limiting
- **Privacy Controls:** User blocking system prevents unwanted interactions
- **Self-Protection:** Prevents users from blocking themselves

### Input Validation
- **Search Queries:** Minimum 2 characters required
- **User IDs:** Validated against existing users
- **Request Validation:** Zod schemas for structured data

## API Categories

### 1. Friend Management APIs

#### GET /api/friends
**Purpose:** Get user's friends list and pending requests  
**Security:** ✅ User auth required  
**Returns:**
- Friends list with profile data (display_name, avatar_url)
- Pending friend requests received
- Friend count and pending count
- Status tracking (accepted/pending)

#### POST /api/friends
**Purpose:** Send friend request to user  
**Security:** ✅ User auth required  
**Input Validation:**
- `userIdOrEmail` - User ID or email address
- Supports both UUID and email lookup
**Protection:**
- Prevents duplicate friend requests
- Checks if already friends
- Validates target user exists

#### DELETE /api/friends/[id]
**Purpose:** Remove friend from friends list  
**Security:** ✅ User auth required  
**Process:**
- Removes bidirectional friendship
- Uses OR query to remove both directions
- No confirmation required (immediate removal)

### 2. Friend Request Management APIs

#### POST /api/friends/requests/[id]
**Purpose:** Accept incoming friend request  
**Security:** ✅ User auth required + Request ownership  
**Process:**
- Validates request belongs to authenticated user
- Updates request status to 'accepted'
- Creates bidirectional friendship records
- Atomic operation with proper error handling

#### DELETE /api/friends/requests/[id]
**Purpose:** Decline/reject incoming friend request  
**Security:** ✅ User auth required + Request ownership  
**Process:**
- Updates request status to 'rejected'
- Does not create friendship
- Request remains in database for audit

### 3. User Search & Discovery APIs

#### GET /api/friends/search
**Purpose:** Search users by name or email  
**Security:** ✅ User auth required  
**Features:**
- Minimum 2 character search query
- Searches display_name, username, email
- Returns friendship status (is_friend, has_pending_request)
- Excludes blocked users from results
- Limited to 20 results for performance

**Database Function:** Uses `search_users` RPC for optimized search

### 4. User Blocking APIs

#### GET /api/friends/blocked
**Purpose:** Get list of blocked users  
**Security:** ✅ User auth required  
**Returns:**
- Blocked user profiles
- Block timestamps
- Block reasons (if provided)

#### POST /api/friends/blocked
**Purpose:** Block a user  
**Security:** ✅ User auth required + Self-protection  
**Protection:** Prevents self-blocking (`user_id === userId` check)  
**Process:**
- Removes existing friendship if present
- Adds to blocked_users table
- Optional reason field
- Handles duplicate blocks gracefully

#### DELETE /api/friends/blocked/[id]
**Purpose:** Unblock a user  
**Security:** ✅ User auth required  
**Process:**
- Removes from blocked_users table
- Does not restore previous friendship
- User can send new friend request after unblock

### 5. Social Leaderboard APIs

#### GET /api/social-leaderboard
**Purpose:** Get friends leaderboard with weekly stats  
**Security:** ✅ User auth required  
**Features:**
- Friends-only leaderboard (includes self)
- Weekly XP tracking
- Streak champion identification
- Activity status (active today)
- Fallback error handling for UI stability

**Extended Data:**
- `xp_this_week` - XP earned in last 7 days
- `last_active` - Last activity timestamp
- `is_active_today` - Boolean for today's activity
- `weeklyWinner` - Friend with most weekly XP
- `streakChampion` - Friend with longest streak

#### GET /api/social-leaderboard/compare
**Purpose:** Compare stats between user and specific friend  
**Security:** ✅ User auth required + Friendship verification  
**Returns:**
- Detailed comparison of XP, level, streaks
- Total completions and perfect days
- Winner determination based on XP
- Difference calculations for all metrics

### 6. Global Leaderboard APIs

#### Leaderboard Features
- **Global Rankings:** All users ranked by total XP
- **Time Filters:** Daily, weekly, monthly, all-time
- **Sort Options:** XP, streak, level
- **Search:** Find specific users on leaderboard
- **Privacy:** Users can opt out of public leaderboard

#### Rank Tracking
- **Historical Data:** 30-day rank history
- **Milestones:** Achievement tracking for rank improvements
- **Previous Rank:** Yesterday's position comparison

## Security Analysis

### ✅ Properly Secured Endpoints

1. **User Authentication:** All endpoints validate JWT tokens
2. **Rate Limiting:** API rate limiting prevents abuse
3. **Privacy Controls:** Blocking system prevents harassment
4. **Self-Protection:** Prevents self-blocking and self-friending
5. **Ownership Validation:** Friend requests verified against user ID
6. **Input Sanitization:** Search queries and user inputs validated

### ✅ Privacy Features

1. **User Blocking:** Complete interaction prevention
2. **Leaderboard Opt-out:** Users can hide from public rankings
3. **Friend-only Data:** Social leaderboard limited to friends
4. **Search Filtering:** Blocked users excluded from search results
5. **Profile Privacy:** Display names and avatars controlled by users

### ✅ Performance Optimizations

1. **Database Functions:** RPC calls for complex queries
2. **Result Limiting:** Search results capped at 20
3. **Efficient Joins:** Optimized profile data fetching
4. **Fallback Handling:** Graceful degradation on errors

## Database Schema Dependencies

### Core Tables
- `friends` - Bidirectional friendship records
- `friend_requests` - Pending/accepted/rejected requests
- `blocked_users` - User blocking relationships
- `user_rewards` - XP, level, streak data for leaderboards
- `profiles` - User display information

### Database Functions
- `search_users(searcher_id, search_query, result_limit)` - Optimized user search
- `get_friend_streak(user1_id, user2_id)` - Calculate friend streak
- `get_leaderboard_by_time()` - Time-filtered leaderboards
- `search_leaderboard_user()` - Leaderboard user search

## Oracle Cloud Migration Notes

### Database Considerations
- All social tables migrate to Oracle PostgreSQL
- Database functions need PostgreSQL compatibility
- Maintain bidirectional relationship integrity

### Performance Optimizations
- Index friend lookups on `user_id` and `friend_id`
- Index blocked users for search exclusion
- Optimize leaderboard queries with proper indexing
- Cache frequent leaderboard calculations

### Privacy Compliance
- User data deletion cascades through social relationships
- Block relationships preserved for safety
- Audit trail for friend request actions

## Implementation Quality

**Rating:** ⭐⭐⭐⭐⭐ Excellent  
**Security:** ✅ All endpoints properly secured  
**Privacy:** ✅ Comprehensive blocking and privacy controls  
**Performance:** ✅ Optimized queries and result limiting  
**Error Handling:** ✅ Graceful fallbacks and consistent responses  
**User Experience:** ✅ Bidirectional relationships and real-time data  

## Related Documentation

- [[03-apis/auth#User Authentication]] - User auth middleware
- [[04-page-audits/friends]] - Friends page security audit
- [[04-page-audits/leaderboard]] - Leaderboard page audit
- [[01-architecture/backend#Social Service]] - Service layer architecture
- [[05-security/checklist#Social Security]] - Social feature security requirements