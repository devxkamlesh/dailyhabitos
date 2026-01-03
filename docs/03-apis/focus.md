# Focus Timer APIs

**Analysis Date:** December 25, 2025  
**Status:** ⚠️ SECURE WITH MINOR TIMING VULNERABILITIES  
**Total Endpoints:** 8 focus timer endpoints across session management and settings  

## Overview

The focus timer API system provides Pomodoro-style focus sessions with server-side validation, XP integration, and comprehensive session management. The system includes robust security measures but has minor timing validation vulnerabilities.

## Security Implementation

### Session Security
- **User Authentication:** All endpoints require valid JWT tokens
- **Session Ownership:** Server validates session belongs to authenticated user
- **Rate Limiting:** All endpoints protected with API rate limiting
- **Daily Limits:** Maximum 50 sessions per day to prevent abuse
- **Idempotency:** Session completion is idempotent (safe to call multiple times)

### Timer Validation
- **Server-Side Timing:** Validates minimum elapsed time before completion
- **Timing Thresholds:** 80% completion required for normal sessions, 50% for short sessions
- **Abandoned Session Cleanup:** Automatic cleanup of sessions older than 24 hours

## API Categories

### 1. Session Management APIs

#### GET /api/focus
**Purpose:** Get focus stats, recent sessions, and active session  
**Security:** ✅ User auth required  
**Features:**
- Automatic cleanup of abandoned sessions
- Parallel data fetching for performance
- Returns stats, recent sessions, settings, and active session
- Comprehensive session state management

#### POST /api/focus
**Purpose:** Start new focus session  
**Security:** ✅ User auth required + Daily limits  
**Validation:**
- Session type: `focus`, `short_break`, `long_break`
- Duration: 1-120 minutes
- Daily limit: 50 sessions maximum
- Automatic cancellation of existing active sessions

**Protection Mechanisms:**
- Prevents multiple simultaneous sessions
- Enforces daily session limits
- Validates duration bounds

#### POST /api/focus/[id]/complete
**Purpose:** Complete active focus session  
**Security:** ✅ User auth + Session ownership + Timing validation  

**⚠️ FIXED - Timing Validation:**
- **Previous Issue:** Timing validation used 80% threshold (50% for short sessions)
- **Fix Applied:** Changed to 95% threshold (90% for short sessions)
- **Current Behavior:** Server requires 95% of expected duration
- **Jitter Detection:** Logs suspiciously precise timing for monitoring

**Security Features:**
- Session ownership validation
- Idempotent completion (safe to retry)
- Server-side elapsed time calculation
- No XP awarded directly (XP comes from habit completion)

**Timing Validation Logic:**
```
Normal sessions (≥2 min): 95% completion required
Short sessions (<2 min): 90% completion required
Jitter detection: Logs timing within 100ms of expected
```

#### POST /api/focus/[id]/cancel
**Purpose:** Cancel/abandon active session  
**Security:** ✅ User auth + Session ownership  
**Process:**
- Marks session as abandoned
- Sets XP to 0 (no rewards for cancelled sessions)
- Immediate cancellation without timing validation

### 2. Session History APIs

#### GET /api/focus/history
**Purpose:** Get focus session history with filtering  
**Security:** ✅ User auth required  
**Features:**
- Date range filtering (default 7 days)
- Result limiting (max 100 sessions)
- Daily summary aggregation
- Total statistics calculation
- Excludes abandoned sessions from totals

### 3. Goals Management APIs

#### GET /api/focus/goals
**Purpose:** Get focus goals and progress tracking  
**Security:** ✅ User auth required  
**Features:**
- Daily and weekly goal tracking
- Progress percentage calculations
- Real-time progress from completed sessions
- Default goals if none set

#### PUT /api/focus/goals
**Purpose:** Update focus goals  
**Security:** ✅ User auth required  
**Validation:**
- Daily minutes: 0-480 (8 hours max)
- Daily sessions: 0-20
- Weekly minutes: 0-2400 (40 hours max)
- Weekly sessions: 0-100

### 4. Settings Management APIs

#### GET /api/focus/settings
**Purpose:** Get focus timer settings  
**Security:** ✅ User auth required  
**Returns:** User's Pomodoro timer configuration

#### PUT /api/focus/settings
**Purpose:** Update focus timer settings  
**Security:** ✅ User auth required + Bounds validation  
**Settings Validation:**
- Focus duration: 1-120 minutes
- Short break: 1-30 minutes
- Long break: 1-60 minutes
- Sessions until long break: 1-10
- Boolean flags for auto-start and notifications

## Security Analysis

### ✅ Properly Secured Features

1. **Session Ownership:** All operations validate session belongs to user
2. **Daily Limits:** 50 sessions per day prevents abuse
3. **Abandoned Session Cleanup:** Automatic cleanup prevents orphaned sessions
4. **Idempotent Operations:** Safe to retry completion calls
5. **XP Separation:** No direct XP rewards prevent double-earning
6. **Settings Validation:** All settings clamped to safe bounds

### ⚠️ Minor Vulnerabilities

#### 1. Timer Bypass ✅ FIXED
**Location:** `POST /api/focus/[id]/complete`  
**Previous Issue:** Users could complete sessions at 80% (or 50% for short sessions)  
**Fix Applied:** Changed to 95% (90% for short sessions)  
**Status:** Resolved December 25, 2025

#### 2. Session Limit Reset (P3 - Very Low)
**Issue:** Daily limits reset at midnight, allowing session stacking  
**Impact:** Users could theoretically do 100 sessions across midnight  
**Mitigation:** 50 sessions per day is already very high limit

### ✅ XP Security (No Vulnerabilities)

**Critical Security Feature:** XP is NEVER awarded directly from focus session completion. XP only comes from habit completion, preventing:
- Double XP earning
- Focus timer XP farming
- Reward system exploitation

## Database Schema

### Core Tables
- `focus_sessions` - Session records with timing data
- `user_settings` - Focus timer configuration
- `user_rewards` - XP tracking (separate from focus)

### Key Fields
- `started_at` - Session start timestamp (server-controlled)
- `completed_at` - Completion timestamp (server-controlled)
- `abandoned` - Flag for cancelled/orphaned sessions
- `xp_earned` - Always 0 for focus sessions
- `duration_minutes` - Expected session duration

## Oracle Cloud Migration Notes

### Database Considerations
- Focus sessions table migrates to Oracle PostgreSQL
- Timing calculations remain server-side
- Settings stored in user_settings table

### Performance Optimizations
- Index focus sessions on `user_id` and `started_at`
- Optimize daily/weekly aggregation queries
- Cache user settings for frequent access

### Timing Precision
- Oracle PostgreSQL timestamp precision maintained
- Server-side timing validation continues
- Network latency considerations preserved

## Implementation Quality

**Rating:** ⭐⭐⭐⭐ Very Good  
**Security:** ✅ Excellent (minor timing flexibility acceptable)  
**Performance:** ✅ Optimized queries and parallel data fetching  
**Reliability:** ✅ Idempotent operations and cleanup mechanisms  
**User Experience:** ✅ Comprehensive session management  

## Related Documentation

- [[04-page-audits/focus#Timer Vulnerabilities]] - Focus page security audit
- [[03-apis/habits#XP Integration]] - Habit completion XP system
- [[05-security/checklist#Focus Security]] - Focus security requirements
- [[01-architecture/backend#Focus Service]] - Service layer architecture