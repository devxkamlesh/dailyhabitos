# API Call Analysis - Issues & Optimizations

## 🔴 Critical Issues

### 1. **Heartbeat Provider - Excessive API Calls**
**Location**: `src/components/providers/HeartbeatProvider.tsx`

**Issue**: Sends heartbeat every 30 seconds to ALL users on ALL pages
- **Frequency**: Every 30 seconds
- **Triggers**: Interval, page change, visibility change, user activity, page unload
- **Impact**: ~120 API calls per hour per active user
- **Cost**: High database writes, increased server load

**Recommendation**:
```typescript
// Current: 30 seconds
const HEARTBEAT_INTERVAL = 30000

// Suggested: 5 minutes (300000ms)
const HEARTBEAT_INTERVAL = 300000

// Or disable for free users, enable only for paid plans
```

---

### 2. **Admin Dashboard - Auto-refresh Every Minute**
**Location**: `src/app/(admin)/admin/page.tsx`

**Issue**: Refreshes dashboard data every 60 seconds
```typescript
const interval = setInterval(() => fetchDashboardData(true), 60000)
```

**Impact**: Unnecessary load when admin is not actively monitoring

**Recommendation**:
- Increase to 5 minutes
- Add manual refresh button
- Only auto-refresh when tab is visible

---

### 3. **Admin Notifications - Auto-refresh Every 5 Seconds**
**Location**: `src/app/(admin)/admin/notifications/page.tsx`

**Issue**: Polls notifications every 5 seconds when auto-refresh enabled
```typescript
const interval = setInterval(fetchData, 5000)
```

**Impact**: 720 API calls per hour

**Recommendation**:
- Increase to 30 seconds minimum
- Use WebSocket for real-time updates
- Disable by default, let admin enable manually

---

### 4. **Admin Health Page - Auto-refresh Every 30 Seconds**
**Location**: `src/app/(admin)/admin/health/page.tsx`

**Issue**: Polls health status every 30 seconds
```typescript
const interval = setInterval(fetchHealth, 30000)
```

**Recommendation**:
- Increase to 2 minutes
- Only refresh when tab is active

---

### 5. **Status Page - Auto-refresh Every 60 Seconds**
**Location**: `src/app/(marketing)/status/page.tsx`

**Issue**: Public page refreshes every minute for all visitors
```typescript
const interval = setInterval(() => fetchStatus(true), 60000)
```

**Impact**: High load on public endpoint

**Recommendation**:
- Increase to 5 minutes
- Cache status data server-side
- Use stale-while-revalidate pattern

---

## ⚠️ Moderate Issues

### 6. **Badge Sync Called Multiple Times**
**Location**: Multiple pages call `/api/badges/sync-plan`

**Issue**: Badge sync API called on:
- Page load
- After payment
- Manual sync button
- Sometimes duplicate calls

**Recommendation**:
- Debounce badge sync calls
- Only sync after payment or plan change
- Remove from general page loads

---

### 7. **Dashboard - Multiple Suspense Boundaries**
**Location**: `src/app/(app)/dashboard/page.tsx`

**Issue**: Each section (HabitsList, TodayTasks, TodayEvents) loads independently
- Can cause 3+ separate API calls
- No data sharing between components

**Current**: ✅ Already optimized with server-side data fetching
**Note**: This is actually well-implemented

---

### 8. **Habits List - Manual Refresh Button**
**Location**: `src/components/features/dashboard/HabitsList.tsx`

**Issue**: Refresh button calls `/api/habits` again
- Data already loaded server-side
- Unnecessary duplicate call

**Recommendation**:
- Remove refresh button or make it reload the page
- Use optimistic updates instead

---

## ✅ Good Patterns (No Issues)

### 1. **Dashboard Server-Side Rendering**
- Uses `Promise.all()` to fetch data in parallel
- Single server-side data fetch
- No client-side API calls on mount
- ✅ Well optimized

### 2. **Admin User Detail Page**
- Uses `Promise.all()` for parallel fetching
- Only refreshes on manual button click
- ✅ Good implementation

---

## 📊 API Call Frequency Summary

| Endpoint | Frequency | Impact | Priority |
|----------|-----------|--------|----------|
| `/api/heartbeat` | Every 30s | 🔴 Very High | Critical |
| `/admin/notifications` (auto-refresh) | Every 5s | 🔴 High | Critical |
| `/admin/health` (auto-refresh) | Every 30s | ⚠️ Medium | High |
| `/admin/dashboard` (auto-refresh) | Every 60s | ⚠️ Medium | High |
| `/status` (public) | Every 60s | ⚠️ Medium | High |
| `/api/badges/sync-plan` | Multiple times | ⚠️ Low | Medium |

---

## 🎯 Recommended Fixes

### Priority 1: Heartbeat Optimization
```typescript
// src/components/providers/HeartbeatProvider.tsx

// Change from 30s to 5 minutes
const HEARTBEAT_INTERVAL = 300000 // 5 minutes

// Or disable for free users
const HEARTBEAT_INTERVAL = subscription?.plan === 'free' ? 600000 : 300000
```

### Priority 2: Admin Auto-Refresh
```typescript
// Increase all admin auto-refresh intervals

// Notifications: 5s → 30s
const interval = setInterval(fetchData, 30000)

// Health: 30s → 2 minutes
const interval = setInterval(fetchHealth, 120000)

// Dashboard: 60s → 5 minutes
const interval = setInterval(() => fetchDashboardData(true), 300000)
```

### Priority 3: Add Visibility Check
```typescript
// Only refresh when tab is visible
useEffect(() => {
  if (!autoRefresh || document.hidden) return
  const interval = setInterval(fetchData, 30000)
  return () => clearInterval(interval)
}, [autoRefresh])

// Pause when tab hidden
useEffect(() => {
  const handleVisibilityChange = () => {
    if (!document.hidden) {
      fetchData() // Refresh when tab becomes visible
    }
  }
  document.addEventListener('visibilitychange', handleVisibilityChange)
  return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
}, [])
```

### Priority 4: Debounce Badge Sync
```typescript
// Add debounce to badge sync
import { debounce } from 'lodash'

const syncBadges = debounce(async () => {
  await fetch('/api/badges/sync-plan', { method: 'POST' })
}, 5000, { leading: true, trailing: false })
```

---

## 💰 Cost Impact Estimation

### Current (per 1000 active users/hour):
- Heartbeat: 120 calls × 1000 = **120,000 calls/hour**
- Admin auto-refresh: ~50 calls × 10 admins = **500 calls/hour**
- Status page: 60 calls × 100 visitors = **6,000 calls/hour**
- **Total: ~126,500 API calls/hour**

### After Optimization:
- Heartbeat: 12 calls × 1000 = **12,000 calls/hour** (90% reduction)
- Admin auto-refresh: ~10 calls × 10 admins = **100 calls/hour** (80% reduction)
- Status page: 12 calls × 100 visitors = **1,200 calls/hour** (80% reduction)
- **Total: ~13,300 API calls/hour** (89% reduction)

---

## 🚀 Implementation Plan

### Phase 1 (Immediate - High Impact)
1. ✅ Increase heartbeat interval to 5 minutes
2. ✅ Increase admin notification refresh to 30 seconds
3. ✅ Add visibility check to all auto-refresh

### Phase 2 (Short-term - Medium Impact)
1. ✅ Increase all admin auto-refresh intervals
2. ✅ Debounce badge sync calls
3. ✅ Cache status page data

### Phase 3 (Long-term - Best Practice)
1. ⏳ Implement WebSocket for real-time admin updates
2. ⏳ Add Redis caching for frequently accessed data
3. ⏳ Implement request deduplication
4. ⏳ Add API rate limiting per user

---

## 📝 Notes

- Dashboard page is already well-optimized with server-side rendering
- Most issues are in admin panel and background polling
- Heartbeat is the biggest contributor to API calls
- Consider disabling heartbeat for free users or increasing interval significantly
