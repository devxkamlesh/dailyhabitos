# Focus Timer Page Audit

**Route:** `/focus`  
**File:** `src/app/(app)/focus/page.tsx`  
**Last Updated:** December 25, 2025  
**Priority:** P1 (Minor Issues Remaining)

## Page Overview

Focus timer page implementing Pomodoro-style sessions with habit integration. Users can start focus sessions, complete them to earn XP/coins, and link sessions to focus-based habits.

## Dependency Graph

```
Frontend: focus/page.tsx
    ↓
Client API: lib/api/client.ts
    ↓ focus.startSession()
    ↓ focus.completeSession()
    ↓ habits.complete()
    ↓
API Routes: 
    ↓ POST /api/focus
    ↓ POST /api/focus/[id]/complete
    ↓ POST /api/habits/[id]/complete
    ↓
Services:
    ↓ focus-service.ts
    ↓ habit-service.ts
    ↓
Database:
    ↓ focus_sessions table
    ↓ habits table
    ↓ habit_logs table
    ↓ user_rewards table
```

## API Endpoints Used

| Method | Endpoint | Auth | Purpose | Idempotent |
|--------|----------|------|---------|------------|
| GET | `/api/focus` | ✅ | Get stats, settings, active session | ✅ |
| POST | `/api/focus` | ✅ | Start new focus session | ❌ |
| POST | `/api/focus/[id]/complete` | ✅ | Complete focus session | ✅ |
| POST | `/api/habits/[id]/complete` | ✅ | Complete habit via focus timer | ⚠️ |
| GET | `/api/habits` | ✅ | Get focus-enabled habits | ✅ |

## Database Tables Used

### Read Operations
- `focus_sessions` - Get active session, recent sessions, stats
- `habits` - Get focus-enabled habits (requires_focus=true or target_unit='minutes')
- `user_settings` - Get focus timer settings
- `user_rewards` - Display current XP/coins

### Write Operations
- `focus_sessions` - Create, complete, abandon sessions
- `habit_logs` - Create completion log with focus_session_id
- `habits` - Update streak, completion stats
- `user_rewards` - Award XP and coins via RPC

## Normal Issues

### 1. Client-Side Timer Dependency
**Issue:** Timer countdown runs entirely in browser JavaScript  
**Impact:** Users can manipulate timer via dev tools  
**Location:** Lines 180-185 in focus/page.tsx  
**Detection:** Monitor for sessions completed faster than server validation allows

### 2. Multiple Session Creation
**Issue:** Rapid clicking can create multiple sessions before rate limiting kicks in  
**Impact:** Session cleanup overhead, potential confusion  
**Location:** `startTimer()` function  
**Detection:** Check for multiple active sessions per user

### 3. Error State Recovery
**Issue:** Failed completion leaves timer in inconsistent state  
**Impact:** User must refresh page to recover  
**Location:** `handleTimerComplete()` error handling  
**Detection:** Monitor completion failure rates

### 4. Sound File Loading
**Issue:** Timer completion sound loaded from `/sounds/timer-complete.mp3`  
**Impact:** 404 errors if file missing, no graceful fallback  
**Location:** Line 205 in focus/page.tsx  
**Detection:** Check for 404s on sound file requests

## Deep Issues

### 1. Focus Timer Bypass Vulnerability ✅ FIXED
**Severity:** P0 - Critical (RESOLVED)  
**Status:** Fixed December 25, 2025

**Fix Applied:**
- Changed `MIN_ELAPSED_RATIO` from `0.8` to `0.95` (95% minimum)
- Changed `SHORT_SESSION_MIN_ELAPSED_RATIO` from `0.5` to `0.90` (90% for short sessions)
- Added jitter detection for suspiciously precise timing (within 100ms)

**Current Behavior:**
- Normal sessions (≥2 min): 95% completion required
- Short sessions (<2 min): 90% completion required
- Suspicious timing logged for monitoring

**Verification:**
- 25-minute session now requires ~23.75 minutes minimum
- Server rejects early completion with detailed error message
- Jitter detection warns on automated/scripted attempts

---

### 2. Race Condition in Habit Completion ⚠️ HIGH
**Severity:** P1 - High  
**Root Cause:** Two-step completion process allows race conditions

**Technical Details:**
- Focus session completion and habit completion are separate API calls
- Frontend calls them sequentially in `handleTimerComplete()`
- Gap between calls allows for race conditions
- Multiple browser tabs can exploit this

**Exploitation Steps:**
1. Start focus session in Tab A
2. Wait for timer to complete
3. Open Tab B to same focus page
4. Tab A completes focus session
5. Tab B also tries to complete same session (idempotent - succeeds)
6. Both tabs try to complete habit
7. Potential double XP if timing is right

**Code Evidence:**
```typescript
// focus/page.tsx lines 210-240
// Step 1: Complete focus session
const res = await api.focus.completeSession(currentSessionId)

// Step 2: Complete habit (separate call)
const res = await api.habits.complete(selectedHabit.id, { 
  value: selectedHabit.target_minutes, 
  source: 'focus_timer' 
})
```

**Impact:**
- Potential double XP/coin rewards
- Inconsistent habit completion state
- Database integrity issues

**Detection Signals:**
- Multiple habit completions with same focus_session_id
- Habit completions without corresponding focus session
- Concurrent API calls from same user

**Recommended Fix:**
- Make habit completion atomic with focus session completion
- Add unique constraint on habit_logs.focus_session_id
- Implement server-side locking during completion

---

### 3. Session Abandonment Exploitation ⚠️ MEDIUM
**Severity:** P2 - Medium  
**Root Cause:** Abandoned session cleanup allows session hopping

**Technical Details:**
- Users can start multiple sessions by abandoning previous ones
- Cleanup happens automatically when starting new session
- No penalty for abandoned sessions
- Allows "session shopping" for optimal timing

**Exploitation Steps:**
1. Start 25-minute focus session
2. Realize you won't complete it
3. Start new session (auto-abandons first)
4. Repeat until you find a session you can complete
5. No penalty for abandoned sessions

**Code Evidence:**
```typescript
// focus-service.ts lines 75-85
if (activeSession) {
  // Cancel the orphaned session (mark as abandoned)
  await supabase
    .from('focus_sessions')
    .update({
      completed_at: new Date().toISOString(),
      xp_earned: 0, // No XP for abandoned sessions
      abandoned: true,
    })
    .eq('id', activeSession.id)
  activeSessionCancelled = true
}
```

**Impact:**
- Undermines focus discipline
- Allows gaming the system
- Inflated session start counts

**Detection Signals:**
- High abandonment rate from specific users
- Multiple session starts within short timeframes
- Pattern of abandonment followed by immediate new session

**Recommended Fix:**
- Add abandonment penalty (temporary cooldown)
- Limit daily session starts
- Track abandonment rate in user metrics

---

### 4. Client-Side Timer Manipulation ⚠️ MEDIUM
**Severity:** P2 - Medium  
**Root Cause:** Timer state managed entirely in browser

**Technical Details:**
- Timer countdown runs in React state
- JavaScript can be paused/modified via dev tools
- Server only validates elapsed time, not timer integrity
- Sophisticated users can manipulate completion timing

**Exploitation Steps:**
1. Start focus session
2. Open browser dev tools
3. Pause JavaScript execution or modify timer state
4. Resume at optimal time for server validation
5. Complete session with manipulated timing

**Code Evidence:**
```typescript
// focus/page.tsx lines 180-185
useEffect(() => {
  if (timerState === 'running' && secondsLeft > 0) {
    timerRef.current = setInterval(() => 
      setSecondsLeft(prev => Math.max(0, prev - 1)), 1000)
  }
  return () => { if (timerRef.current) clearInterval(timerRef.current) }
}, [timerState, secondsLeft > 0])
```

**Impact:**
- Allows precise timing manipulation
- Can bypass intended focus discipline
- Enables sophisticated cheating

**Detection Signals:**
- Sessions completed at exactly minimum threshold
- Suspiciously consistent timing patterns
- Browser dev tools usage during sessions

**Recommended Fix:**
- Add server-side heartbeat validation
- Implement random server-side time checks
- Monitor for suspicious timing patterns

## Edge Cases

### 1. Network Interruption During Completion
**Scenario:** Network fails during `handleTimerComplete()`  
**Result:** Focus session completed but habit not completed  
**Impact:** User loses XP/coins, inconsistent state

### 2. Browser Tab Switching
**Scenario:** User switches tabs during focus session  
**Result:** Timer continues running in background  
**Impact:** May not reflect actual focus time

### 3. System Clock Manipulation
**Scenario:** User changes system clock during session  
**Result:** Server validation may fail or succeed incorrectly  
**Impact:** Unpredictable completion behavior

### 4. Multiple Browser Windows
**Scenario:** User opens multiple focus timer windows  
**Result:** Only one active session allowed, others show stale state  
**Impact:** Confusing UX, potential data inconsistency

## Security Recommendations

### Immediate (P0)
1. **Fix timer bypass vulnerability** - Increase minimum elapsed ratio to 95%
2. **Implement atomic completion** - Single API call for focus+habit completion
3. **Add session locking** - Prevent concurrent completion attempts

### Short-term (P1)
1. **Add abandonment penalties** - Cooldown period for abandoned sessions
2. **Implement heartbeat validation** - Server-side timer integrity checks
3. **Add suspicious pattern detection** - Monitor for gaming behaviors

### Long-term (P2)
1. **Client-side timer hardening** - Add obfuscation and integrity checks
2. **Advanced analytics** - ML-based cheating detection
3. **User behavior profiling** - Identify and flag suspicious patterns

## Monitoring Metrics

### Security Metrics
- Sessions completed at exactly 80% threshold
- Abandonment rate per user
- Concurrent completion attempts
- Focus sessions without corresponding habit completions

### Performance Metrics
- Session completion success rate
- Average session duration vs expected
- API error rates during completion
- Client-side timer accuracy

### Business Metrics
- Focus habit completion rate
- XP/coins earned via focus timer
- User engagement with focus feature
- Session abandonment patterns

## Status

**Current State:** P0 vulnerability fixed, minor issues remain  
**Risk Level:** MEDIUM - Race condition and abandonment issues remain  
**Recommended Action:** Monitor for abuse patterns

## Related Documentation

- [[../03-apis/habits#complete|Habits API - Complete Endpoint]]
- [[../01-architecture/backend#focus-service|Backend Architecture - Focus Service]]
- [[../05-security/vulnerabilities#focus-timer-bypass|Security Vulnerabilities]]
- [[dashboard|Dashboard Page]] - Shows focus stats
- [[habits|Habits Page]] - Links to focus timer

---

**Author:** Kiro (Senior Engineering Auditor)  
**Updated:** December 25, 2025  
**Next Review:** After security fixes implemented