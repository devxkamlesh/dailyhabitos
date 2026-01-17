# Google Analytics 4 - Advanced User Tracking Setup

**GA4 Measurement ID:** `G-HKVXQT8XRY`  
**Domain:** dailyhabitos.online

---

## Part A: Google Analytics Dashboard Setup

### Step 1: Access GA4 Admin
1. Go to [Google Analytics](https://analytics.google.com)
2. Select your property: **Habitos**
3. Click **Admin** (gear icon bottom left)

### Step 2: Configure Data Streams
1. Admin → Data Streams → Select **Web**
2. Verify stream URL: `https://dailyhabitos.online`
3. Enable **Enhanced Measurement**:
   - ✅ Page views
   - ✅ Scrolls
   - ✅ Outbound clicks
   - ✅ Site search
   - ✅ Video engagement
   - ✅ File downloads

### Step 3: Enable User-ID Tracking
1. Admin → Data Settings → **Data Collection**
2. Enable **Google signals data collection**
3. Admin → Reporting Identity → Select **Blended** (recommended)

### Step 4: Set Data Retention
1. Admin → Data Settings → **Data Retention**
2. Set to **14 months** (maximum for free)
3. Enable **Reset user data on new activity**

---

## Part B: Custom Events to Track

### Key Events for Habit Tracker App

| Event Name | Trigger | Parameters |
|------------|---------|------------|
| `sign_up` | User creates account | `method` (google/email) |
| `login` | User logs in | `method` |
| `habit_created` | New habit added | `habit_category`, `frequency` |
| `habit_completed` | Habit marked done | `habit_id`, `streak_count` |
| `goal_created` | New goal added | `goal_type`, `target_date` |
| `goal_completed` | Goal achieved | `goal_id`, `days_to_complete` |
| `journal_entry` | Journal saved | `word_count`, `mood` |
| `focus_session_start` | Timer started | `duration_minutes` |
| `focus_session_complete` | Timer finished | `duration_minutes`, `completed` |
| `subscription_start` | User subscribes | `plan_name`, `price` |
| `subscription_cancel` | User cancels | `plan_name`, `reason` |
| `level_up` | User levels up | `new_level`, `xp_earned` |
| `badge_earned` | Badge unlocked | `badge_name`, `badge_rarity` |
| `streak_milestone` | Streak milestone hit | `streak_days`, `reward_coins` |

---

## Part C: Implement Custom Events in Code

### Create Analytics Utility File

Create `src/lib/analytics.ts`:

```typescript
// Google Analytics 4 Event Tracking
export const GA_MEASUREMENT_ID = 'G-HKVXQT8XRY'

// Check if gtag is available
const isGtagAvailable = () => typeof window !== 'undefined' && typeof window.gtag === 'function'

// Track page view
export const pageview = (url: string) => {
  if (!isGtagAvailable()) return
  window.gtag('config', GA_MEASUREMENT_ID, {
    page_path: url,
  })
}

// Track custom event
export const event = (action: string, params?: Record<string, any>) => {
  if (!isGtagAvailable()) return
  window.gtag('event', action, params)
}

// ============================================
// PREDEFINED EVENTS
// ============================================

// Auth Events
export const trackSignUp = (method: 'google' | 'email') => {
  event('sign_up', { method })
}

export const trackLogin = (method: 'google' | 'email') => {
  event('login', { method })
}

// Habit Events
export const trackHabitCreated = (category: string, frequency: string) => {
  event('habit_created', { habit_category: category, frequency })
}

export const trackHabitCompleted = (habitId: string, streakCount: number) => {
  event('habit_completed', { habit_id: habitId, streak_count: streakCount })
}

// Goal Events
export const trackGoalCreated = (goalType: string, targetDate: string) => {
  event('goal_created', { goal_type: goalType, target_date: targetDate })
}

export const trackGoalCompleted = (goalId: string, daysToComplete: number) => {
  event('goal_completed', { goal_id: goalId, days_to_complete: daysToComplete })
}

// Journal Events
export const trackJournalEntry = (wordCount: number, mood?: string) => {
  event('journal_entry', { word_count: wordCount, mood })
}

// Focus Timer Events
export const trackFocusStart = (durationMinutes: number) => {
  event('focus_session_start', { duration_minutes: durationMinutes })
}

export const trackFocusComplete = (durationMinutes: number, completed: boolean) => {
  event('focus_session_complete', { duration_minutes: durationMinutes, completed })
}

// Subscription Events
export const trackSubscriptionStart = (planName: string, price: number) => {
  event('subscription_start', { plan_name: planName, price, currency: 'INR' })
}

export const trackSubscriptionCancel = (planName: string, reason?: string) => {
  event('subscription_cancel', { plan_name: planName, reason })
}

// Gamification Events
export const trackLevelUp = (newLevel: number, xpEarned: number) => {
  event('level_up', { new_level: newLevel, xp_earned: xpEarned })
}

export const trackBadgeEarned = (badgeName: string, badgeRarity: string) => {
  event('badge_earned', { badge_name: badgeName, badge_rarity: badgeRarity })
}

export const trackStreakMilestone = (streakDays: number, rewardCoins: number) => {
  event('streak_milestone', { streak_days: streakDays, reward_coins: rewardCoins })
}

// Engagement Events
export const trackShare = (contentType: string, method: string) => {
  event('share', { content_type: contentType, method })
}

export const trackSearch = (searchTerm: string) => {
  event('search', { search_term: searchTerm })
}
```

### Add TypeScript Types

Create `src/types/gtag.d.ts`:

```typescript
interface GtagEventParams {
  [key: string]: any
}

interface Window {
  gtag: (
    command: 'config' | 'event' | 'js' | 'set',
    targetId: string | Date,
    config?: GtagEventParams
  ) => void
  dataLayer: any[]
}
```

---

## Part D: Usage Examples

### Track Sign Up
```typescript
import { trackSignUp } from '@/lib/analytics'

// In your signup handler
const handleSignUp = async (method: 'google' | 'email') => {
  await signUp(...)
  trackSignUp(method)
}
```

### Track Habit Completion
```typescript
import { trackHabitCompleted } from '@/lib/analytics'

// In your habit completion handler
const handleComplete = (habitId: string, currentStreak: number) => {
  await completeHabit(habitId)
  trackHabitCompleted(habitId, currentStreak + 1)
}
```

### Track Subscription
```typescript
import { trackSubscriptionStart } from '@/lib/analytics'

// After successful payment
const handlePaymentSuccess = (plan: string, amount: number) => {
  trackSubscriptionStart(plan, amount)
}
```

---

## Part E: GA4 Dashboard Configuration

### Create Custom Dimensions

1. Admin → Custom Definitions → **Create custom dimension**
2. Add these dimensions:

| Dimension Name | Scope | Parameter |
|----------------|-------|-----------|
| Habit Category | Event | `habit_category` |
| Streak Count | Event | `streak_count` |
| Plan Name | Event | `plan_name` |
| Badge Rarity | Event | `badge_rarity` |
| User Level | User | `user_level` |

### Create Custom Metrics

1. Admin → Custom Definitions → **Create custom metric**
2. Add these metrics:

| Metric Name | Scope | Parameter | Unit |
|-------------|-------|-----------|------|
| XP Earned | Event | `xp_earned` | Standard |
| Coins Earned | Event | `reward_coins` | Standard |
| Focus Minutes | Event | `duration_minutes` | Standard |
| Word Count | Event | `word_count` | Standard |

---

## Part F: Create Reports & Dashboards

### Key Reports to Create

#### 1. User Engagement Report
- **Metrics:** Active users, Sessions, Engagement rate
- **Dimensions:** Date, Device category
- **Filter:** Logged-in users only

#### 2. Habit Completion Funnel
- **Steps:**
  1. `habit_created`
  2. `habit_completed` (first time)
  3. `habit_completed` (7-day streak)
  4. `habit_completed` (30-day streak)

#### 3. Subscription Conversion Funnel
- **Steps:**
  1. `page_view` (pricing page)
  2. `subscription_start`
  3. `subscription_cancel` (inverse - track retention)

#### 4. Feature Usage Report
- **Events:** habit_completed, goal_created, journal_entry, focus_session_complete
- **Group by:** Week, User type (free/pro)

---

## Part G: Set Up Conversions

### Mark Key Events as Conversions

1. Admin → Events → Find event → Toggle **Mark as conversion**
2. Mark these as conversions:
   - ✅ `sign_up`
   - ✅ `subscription_start`
   - ✅ `habit_completed` (first completion)
   - ✅ `goal_completed`

---

## Part H: Audiences for Remarketing

### Create Custom Audiences

1. Admin → Audiences → **New audience**

#### Audience 1: Active Free Users
- **Condition:** `subscription_start` NOT triggered
- **AND:** `habit_completed` in last 7 days
- **Use:** Target for upgrade campaigns

#### Audience 2: Churned Users
- **Condition:** No session in last 14 days
- **AND:** Had `habit_completed` before
- **Use:** Re-engagement campaigns

#### Audience 3: Power Users
- **Condition:** `habit_completed` > 50 times
- **OR:** `streak_milestone` triggered
- **Use:** Testimonial requests, referral program

#### Audience 4: Trial Abandoners
- **Condition:** Visited pricing page
- **AND:** `subscription_start` NOT triggered in 7 days
- **Use:** Discount offers

---

## Part I: Debugging & Testing

### Use GA4 DebugView

1. Install [Google Analytics Debugger](https://chrome.google.com/webstore/detail/google-analytics-debugger/jnkmfdileelhofjcijamephohjechhna) Chrome extension
2. Enable debug mode
3. Go to GA4 → Admin → DebugView
4. Perform actions on your site
5. Watch events appear in real-time

### Test Events in Console

```javascript
// Open browser console on your site
gtag('event', 'test_event', { test_param: 'hello' })
```

---

## Part J: Privacy & Compliance

### GDPR Compliance

1. Only track after user consent (if EU users)
2. Implement consent mode:

```typescript
// Before user consents
gtag('consent', 'default', {
  'analytics_storage': 'denied'
})

// After user consents
gtag('consent', 'update', {
  'analytics_storage': 'granted'
})
```

### Data Deletion Requests

1. Admin → Data Settings → Data Retention
2. Use User Explorer to find and delete specific user data
3. Or use GA4 API for bulk deletion

---

## Checklist

- [ ] GA4 property created
- [ ] Data stream configured
- [ ] Enhanced measurement enabled
- [ ] User-ID tracking enabled
- [ ] Custom events implemented in code
- [ ] Custom dimensions created
- [ ] Custom metrics created
- [ ] Key events marked as conversions
- [ ] Audiences created for remarketing
- [ ] DebugView tested
- [ ] Privacy compliance reviewed

---

## Quick Links

- [GA4 Documentation](https://developers.google.com/analytics/devguides/collection/ga4)
- [Event Reference](https://developers.google.com/analytics/devguides/collection/ga4/reference/events)
- [Custom Dimensions](https://support.google.com/analytics/answer/10075209)
- [Audiences](https://support.google.com/analytics/answer/9267572)
