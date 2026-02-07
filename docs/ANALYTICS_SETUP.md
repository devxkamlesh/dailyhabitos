# Google Analytics 4 - Complete Setup Guide

**GA4 Measurement ID:** `G-HKVXQT8XRY`  
**Domain:** dailyhabitos.online  
**Last Updated:** January 2026

---

## Table of Contents

1. [Quick Start](#quick-start)
2. [GA4 Dashboard Setup](#part-a-ga4-dashboard-setup)
3. [Code Implementation](#part-b-code-implementation)
4. [Event Reference](#part-c-event-reference)
5. [Custom Dimensions & Metrics](#part-d-custom-dimensions--metrics)
6. [Conversions Setup](#part-e-conversions-setup)
7. [Audiences & Remarketing](#part-f-audiences--remarketing)
8. [Reports & Dashboards](#part-g-reports--dashboards)
9. [Debugging & Testing](#part-h-debugging--testing)
10. [Advanced: Google Tag Manager](#part-i-google-tag-manager-optional)
11. [Privacy & Compliance](#part-j-privacy--compliance)
12. [Troubleshooting](#part-k-troubleshooting)

---

## Quick Start

The analytics code is already integrated. Here's what's set up:

✅ GA4 script in `layout.tsx`  
✅ Analytics utility at `src/lib/analytics.ts`  
✅ Auto page tracking via `AnalyticsProvider`  
✅ TypeScript types at `src/types/gtag.d.ts`  

**To track a custom event:**
```typescript
import { trackHabitCompleted } from '@/lib/analytics'

// In your component
trackHabitCompleted({ habit_id: 'abc', streak_count: 7, xp_earned: 10 })
```

---

## Part A: GA4 Dashboard Setup

### Step 1: Access GA4 Admin

1. Go to [Google Analytics](https://analytics.google.com)
2. Select property: **Habitos** (G-HKVXQT8XRY)
3. Click **Admin** (gear icon, bottom left)

### Step 2: Configure Data Stream

1. Admin → Data Streams → Select **Web**
2. Verify stream URL: `https://dailyhabitos.online`
3. Enable **Enhanced Measurement**:
   - ✅ Page views
   - ✅ Scrolls (25%, 50%, 75%, 90%)
   - ✅ Outbound clicks
   - ✅ Site search
   - ✅ Video engagement
   - ✅ File downloads
   - ✅ Form interactions

### Step 3: Enable User-ID Tracking

1. Admin → Data Settings → **Data Collection**
2. Enable **Google signals data collection**
3. Admin → Reporting Identity → Select **Blended**

This allows cross-device tracking when users are logged in.

### Step 4: Set Data Retention

1. Admin → Data Settings → **Data Retention**
2. Set to **14 months** (maximum for free tier)
3. Enable **Reset user data on new activity**

### Step 5: Link Google Search Console

1. Admin → Product Links → **Search Console Links**
2. Click **Link**
3. Select your Search Console property
4. This enables organic search data in GA4

### Step 6: Enable BigQuery Export (Optional - Free)

1. Admin → Product Links → **BigQuery Links**
2. Click **Link**
3. Select your GCP project
4. Choose **Daily** export (free tier)
5. This gives you raw event data for advanced analysis

---

## Part B: Code Implementation

### File Structure

```
src/
├── lib/
│   └── analytics.ts          # All tracking functions ✅ Created
├── types/
│   └── gtag.d.ts             # TypeScript declarations ✅ Created
├── components/
│   └── providers/
│       └── AnalyticsProvider.tsx  # Auto page tracking ✅ Created
└── app/
    └── layout.tsx            # GA4 script + provider ✅ Updated
```

### What's Automatic vs Manual

| Tracking | Status | How |
|----------|--------|-----|
| Page views | ✅ Automatic | AnalyticsProvider handles this |
| User ID | ✅ Automatic | Set when user logs in |
| Sign up | ❌ Manual | Add `trackSignUp()` in auth code |
| Login | ❌ Manual | Add `trackLogin()` in auth code |
| Habit completed | ❌ Manual | Add in habit completion handler |
| Task completed | ❌ Manual | Add in task completion handler |
| Subscription | ❌ Manual | Add in payment success handler |
| All other events | ❌ Manual | Add where the action happens |

### How to Add Tracking (3 Steps)

#### Step 1: Import the function
```typescript
import { trackHabitCompleted } from '@/lib/analytics'
```

#### Step 2: Find where the action happens
Look for the function that handles the user action (e.g., `handleComplete`, `onSubmit`, etc.)

#### Step 3: Call the tracking function AFTER the action succeeds
```typescript
async function handleComplete(habitId: string) {
  // 1. Your existing logic
  const result = await api.habits.complete(habitId)
  
  // 2. ADD tracking call after success
  if (result.success) {
    trackHabitCompleted({
      habit_id: habitId,
      streak_count: result.data.streak,
      xp_earned: result.data.xp
    })
  }
}
```

### Where to Add Each Tracking Call

| Event | File to Edit | Function to Find |
|-------|--------------|------------------|
| `trackSignUp` | `src/app/(auth)/signup/page.tsx` | `handleSubmit` or `signUp` |
| `trackLogin` | `src/app/(auth)/login/page.tsx` | `handleSubmit` or `signIn` |
| `trackHabitCompleted` | `src/components/features/habits/HabitCard.tsx` | `handleComplete` |
| `trackTaskCompleted` | `src/app/(app)/tasks/page.tsx` | `handleToggleComplete` |
| `trackSubscriptionStart` | `src/app/(app)/subscription/page.tsx` | `handleUpgrade` (in Razorpay handler) |
| `trackGoalCompleted` | `src/components/features/goals/GoalCard.tsx` | `handleComplete` |
| `trackJournalEntry` | `src/app/(app)/journal/page.tsx` | `handleSave` |
| `trackFocusComplete` | `src/app/(app)/focus/page.tsx` | Timer completion handler |

### Full Integration Examples

#### Track Sign Up
```typescript
import { trackSignUp } from '@/lib/analytics'

async function handleSignUp(method: 'google' | 'email') {
  await signUp(...)
  trackSignUp(method)
}
```

#### Track Habit Completion
```typescript
import { trackHabitCompleted } from '@/lib/analytics'

function handleComplete(habitId: string, streak: number, xp: number) {
  await completeHabit(habitId)
  trackHabitCompleted({
    habit_id: habitId,
    streak_count: streak,
    xp_earned: xp,
  })
}
```

#### Track Subscription
```typescript
import { trackSubscriptionStart } from '@/lib/analytics'

function handlePaymentSuccess(plan: string, amount: number, cycle: 'monthly' | 'yearly') {
  trackSubscriptionStart({
    plan_name: plan,
    price: amount,
    billing_cycle: cycle,
  })
}
```

#### Set User Properties
```typescript
import { setUserProperties } from '@/lib/analytics'

// After fetching user profile
setUserProperties({
  user_plan: 'pro',
  user_level: 15,
  account_age_days: 45,
})
```

---

## Part C: Event Reference

### Authentication Events

| Event | Function | Parameters |
|-------|----------|------------|
| `sign_up` | `trackSignUp()` | `method` |
| `login` | `trackLogin()` | `method` |
| `logout` | `trackLogout()` | - |

### Habit Events

| Event | Function | Parameters |
|-------|----------|------------|
| `habit_created` | `trackHabitCreated()` | `category`, `frequency`, `has_reminder` |
| `habit_completed` | `trackHabitCompleted()` | `habit_id`, `streak_count`, `xp_earned` |
| `habit_skipped` | `trackHabitSkipped()` | `habit_id` |
| `habit_deleted` | `trackHabitDeleted()` | `habit_id` |

### Task Events

| Event | Function | Parameters |
|-------|----------|------------|
| `task_created` | `trackTaskCreated()` | `priority`, `has_due_date`, `has_time_slot`, `is_recurring` |
| `task_completed` | `trackTaskCompleted()` | `task_id`, `priority`, `xp_earned`, `was_overdue` |
| `task_deleted` | `trackTaskDeleted()` | `task_id` |

### Goal Events

| Event | Function | Parameters |
|-------|----------|------------|
| `goal_created` | `trackGoalCreated()` | `goal_type`, `target_date`, `milestone_count` |
| `goal_completed` | `trackGoalCompleted()` | `goal_id`, `days_to_complete`, `xp_earned` |
| `milestone_completed` | `trackMilestoneCompleted()` | `goal_id`, `milestone_index` |

### Journal Events

| Event | Function | Parameters |
|-------|----------|------------|
| `journal_entry` | `trackJournalEntry()` | `word_count`, `mood`, `has_gratitude`, `entry_type` |

### Focus Timer Events

| Event | Function | Parameters |
|-------|----------|------------|
| `focus_session_start` | `trackFocusStart()` | `duration_minutes`, `session_type` |
| `focus_session_complete` | `trackFocusComplete()` | `duration_minutes`, `completed`, `interruptions` |
| `focus_session_pause` | `trackFocusPause()` | `duration_minutes` |

### Subscription Events

| Event | Function | Parameters |
|-------|----------|------------|
| `view_subscription` | `trackSubscriptionView()` | `plan_name` |
| `subscription_start` | `trackSubscriptionStart()` | `plan_name`, `price`, `billing_cycle`, `coupon_used` |
| `subscription_cancel` | `trackSubscriptionCancel()` | `plan_name`, `reason`, `days_subscribed` |
| `payment_failed` | `trackPaymentFailed()` | `plan_name`, `error_type` |

### Gamification Events

| Event | Function | Parameters |
|-------|----------|------------|
| `level_up` | `trackLevelUp()` | `new_level`, `xp_earned`, `total_xp` |
| `badge_earned` | `trackBadgeEarned()` | `badge_name`, `badge_key`, `badge_rarity`, `xp_reward`, `coin_reward` |
| `streak_milestone` | `trackStreakMilestone()` | `streak_days`, `habit_id`, `reward_coins` |
| `coins_spent` | `trackCoinsSpent()` | `amount`, `item_type`, `item_name` |

### Engagement Events

| Event | Function | Parameters |
|-------|----------|------------|
| `share` | `trackShare()` | `content_type`, `method` |
| `search` | `trackSearch()` | `search_term`, `results_count` |
| `notification_click` | `trackNotificationClick()` | `notification_type` |
| `feature_used` | `trackFeatureUsed()` | `feature_name` |

### Onboarding Events

| Event | Function | Parameters |
|-------|----------|------------|
| `onboarding_step` | `trackOnboardingStep()` | `step_number`, `step_name`, `completed` |
| `onboarding_complete` | `trackOnboardingComplete()` | `total_time_seconds` |
| `onboarding_skip` | `trackOnboardingSkip()` | `step_number` |

---

## Part D: Custom Dimensions & Metrics

### Create Custom Dimensions

1. Admin → Custom Definitions → **Create custom dimension**

| Dimension Name | Scope | Event Parameter |
|----------------|-------|-----------------|
| Habit Category | Event | `habit_category` |
| Streak Count | Event | `streak_count` |
| Plan Name | Event | `plan_name` |
| Badge Rarity | Event | `badge_rarity` |
| Session Type | Event | `session_type` |
| Entry Type | Event | `entry_type` |
| User Plan | User | `user_plan` |
| User Level | User | `user_level` |

### Create Custom Metrics

1. Admin → Custom Definitions → **Create custom metric**

| Metric Name | Scope | Event Parameter | Unit |
|-------------|-------|-----------------|------|
| XP Earned | Event | `xp_earned` | Standard |
| Coins Earned | Event | `reward_coins` | Standard |
| Focus Minutes | Event | `duration_minutes` | Standard |
| Word Count | Event | `word_count` | Standard |
| Days to Complete | Event | `days_to_complete` | Standard |

---

## Part E: Conversions Setup (Key Events)

> **Note:** Google renamed "Conversions" to "Key Events" in GA4 (March 2024). Both terms mean the same thing.

### What are Key Events?

Key Events are the most important actions users take on your app. When you mark an event as a "Key Event", GA4:
- Tracks it separately in reports
- Shows conversion rates
- Allows you to optimize Google Ads campaigns for these actions

### Step-by-Step: Mark Events as Key Events

#### Step 1: Go to Events Page
1. Open [Google Analytics](https://analytics.google.com)
2. Select your property: **Daily Habit OS**
3. Left sidebar → **Admin** (gear icon at bottom)
4. Under "Data display" → Click **Events**

#### Step 2: Find Your Events
You'll see two tabs:
- **Key events** - Events already marked as important
- **Recent events** - All events from last 28 days

Click **"Recent events"** tab to see all your events.

#### Step 3: Mark Events as Key Events

For each important event:
1. Find the event in the list (e.g., `sign_up`)
2. Click the **star icon** (☆) on the left side
3. Star turns filled (★) = Event is now a Key Event

**If event doesn't appear yet:**
Events only show after being triggered at least once. To trigger test events:

```javascript
// Open your site, press F12, go to Console, paste:
gtag('event', 'sign_up', { method: 'google' })
gtag('event', 'subscription_start', { plan_name: 'pro', price: 49 })
gtag('event', 'habit_completed', { habit_id: 'test', streak_count: 1 })
```

Wait 1-2 minutes, then refresh the Events page.

### Events to Mark as Key Events

#### 🔴 Critical (Revenue & Growth)
| Event | Why It Matters |
|-------|----------------|
| `sign_up` | New user acquisition |
| `subscription_start` | Revenue conversion |
| `purchase` | E-commerce tracking |

#### 🟡 Important (Engagement)
| Event | Why It Matters |
|-------|----------------|
| `habit_completed` | Core feature usage |
| `goal_completed` | Feature engagement |
| `focus_session_complete` | Feature engagement |

#### 🟢 Nice to Have (Retention)
| Event | Why It Matters |
|-------|----------------|
| `level_up` | Gamification engagement |
| `badge_earned` | Achievement tracking |
| `streak_milestone` | Retention indicator |

### Step 4: Verify Key Events

1. Go to **Reports** → **Engagement** → **Conversions**
2. You should see your key events listed
3. Data appears after 24-48 hours

### Adding Monetary Value to Key Events

For subscription events, you can assign a value:

#### Method 1: In GA4 Dashboard
1. Admin → Events → Find `subscription_start`
2. Click the **three dots** (⋮) → **Modify event**
3. Add parameter: `value` = `49` (your average price)
4. Add parameter: `currency` = `INR`

#### Method 2: Already Done in Code ✅
Our `trackSubscriptionStart()` function already sends value:
```typescript
event('subscription_start', {
  plan_name: 'pro',
  price: 49,
  currency: 'INR',
  value: 49,  // ← This is the conversion value
})
```

### Viewing Conversion Data

After setup, find your data in:

1. **Reports → Engagement → Conversions**
   - See all key events and their counts

2. **Reports → Acquisition → Traffic acquisition**
   - See which channels drive conversions

3. **Explore → Create exploration**
   - Build custom conversion funnels

### Common Issues

| Problem | Solution |
|---------|----------|
| Event not in list | Trigger it first (see test code above) |
| Star icon missing | Event needs data first |
| No conversion data | Wait 24-48 hours for processing |
| Can't find Events page | Admin → Data display → Events |

---

## Part F: Audiences & Remarketing

### Create Custom Audiences

1. Admin → Audiences → **New audience**

#### 1. Active Free Users (Upgrade Targets)
```
Include users where:
- user_plan equals "free"
- habit_completed event count > 5 in last 7 days
```

#### 2. Churned Users (Re-engagement)
```
Include users where:
- session_start NOT in last 14 days
- habit_completed event count > 0 (ever)
```

#### 3. Power Users (Testimonials/Referrals)
```
Include users where:
- habit_completed event count > 100
- OR streak_milestone event triggered
```

#### 4. Trial Abandoners (Discount Offers)
```
Include users where:
- view_subscription event in last 30 days
- subscription_start NOT triggered
```

#### 5. High-Value Subscribers
```
Include users where:
- subscription_start triggered
- billing_cycle equals "yearly"
```

#### 6. At-Risk Subscribers
```
Include users where:
- user_plan NOT equals "free"
- session_start NOT in last 7 days
```

### Export to Google Ads

1. Admin → Audiences → Select audience
2. Click **Publish** → **Google Ads**
3. Use for remarketing campaigns

---

## Part G: Reports & Dashboards

### Create Explorations

1. Explore → **Create new exploration**

#### User Engagement Funnel
- **Technique:** Funnel exploration
- **Steps:**
  1. `sign_up`
  2. `habit_created`
  3. `habit_completed` (first)
  4. `habit_completed` (7-day streak)
  5. `subscription_start`

#### Feature Usage Report
- **Technique:** Free form
- **Dimensions:** Event name, Date
- **Metrics:** Event count, Users
- **Filter:** Event name contains "created" OR "completed"

#### Subscription Conversion Path
- **Technique:** Path exploration
- **Starting point:** `view_subscription`
- **Ending point:** `subscription_start`

### Create Custom Reports

1. Reports → Library → **Create new report**

#### Daily Active Users by Plan
- **Dimensions:** Date, User Plan (custom)
- **Metrics:** Active users, Sessions
- **Chart:** Line chart

#### Revenue by Billing Cycle
- **Dimensions:** Billing Cycle, Plan Name
- **Metrics:** Purchase revenue, Transactions
- **Chart:** Bar chart

---

## Part H: Debugging & Testing

### Method 1: GA4 DebugView

1. Install [GA Debugger Extension](https://chrome.google.com/webstore/detail/google-analytics-debugger/jnkmfdileelhofjcijamephohjechhna)
2. Enable the extension (icon turns green)
3. Go to GA4 → Admin → **DebugView**
4. Perform actions on your site
5. Watch events appear in real-time

### Method 2: Browser Console

```javascript
// Check if gtag is loaded
console.log(typeof gtag)  // Should be "function"

// Send test event
gtag('event', 'test_event', { test_param: 'hello' })

// Check dataLayer
console.log(dataLayer)
```

### Method 3: Network Tab

1. Open DevTools → Network tab
2. Filter by "collect" or "google"
3. Perform action
4. Look for requests to `google-analytics.com/g/collect`
5. Check payload in Query String Parameters

### Method 4: Real-Time Reports

1. GA4 → Reports → **Realtime**
2. Perform actions on site
3. Events should appear within 30 seconds

### Common Issues

| Issue | Solution |
|-------|----------|
| Events not showing | Check if gtag is loaded, verify measurement ID |
| Duplicate events | Check for multiple gtag configs |
| Missing parameters | Verify parameter names match exactly |
| User ID not set | Ensure setUserId is called after auth |

---

## Part I: Google Tag Manager (Optional)

For more advanced tracking, you can migrate to GTM.

### Setup GTM

1. Create GTM account at [tagmanager.google.com](https://tagmanager.google.com)
2. Create container for web
3. Get container ID (GTM-XXXXXXX)

### Replace GA4 Script with GTM

```typescript
// In layout.tsx, replace GA4 scripts with:
<Script id="gtm" strategy="afterInteractive">
  {`
    (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
    new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
    j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
    'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
    })(window,document,'script','dataLayer','GTM-XXXXXXX');
  `}
</Script>
```

### Configure GA4 in GTM

1. Tags → New → **Google Analytics: GA4 Configuration**
2. Measurement ID: `G-HKVXQT8XRY`
3. Trigger: All Pages
4. Save and Publish

### Benefits of GTM

- No code changes for new tracking
- Version control for tags
- Preview mode for testing
- Third-party integrations (Facebook, Hotjar, etc.)
- Server-side tagging option

---

## Part J: Privacy & Compliance

### GDPR Compliance

#### Implement Consent Mode

```typescript
// Before user consents (default state)
gtag('consent', 'default', {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
})

// After user grants consent
gtag('consent', 'update', {
  analytics_storage: 'granted',
})
```

#### Cookie Banner Integration

```typescript
// In your cookie consent handler
function handleConsentUpdate(granted: boolean) {
  gtag('consent', 'update', {
    analytics_storage: granted ? 'granted' : 'denied',
  })
}
```

### Data Deletion

1. Admin → Data Settings → Data Retention
2. Use **User Explorer** to find specific users
3. Click user → **Delete user data**

For bulk deletion, use GA4 API:
```bash
curl -X POST \
  'https://analyticsadmin.googleapis.com/v1alpha/properties/PROPERTY_ID:deleteUserData' \
  -H 'Authorization: Bearer ACCESS_TOKEN' \
  -d '{"userDeletionRequest": {"userId": "USER_ID"}}'
```

### Privacy Policy Requirements

Include in your privacy policy:
- What data is collected (page views, events, user ID)
- How data is used (analytics, improvement)
- Third-party sharing (Google)
- User rights (access, deletion)
- Cookie information

---

## Part K: Troubleshooting

### Events Not Appearing

1. **Check gtag is loaded:**
   ```javascript
   console.log(typeof window.gtag)  // Should be "function"
   ```

2. **Verify Measurement ID:**
   - Check `G-HKVXQT8XRY` is correct
   - Ensure no typos

3. **Check for ad blockers:**
   - Disable ad blocker temporarily
   - Test in incognito mode

4. **Verify network requests:**
   - DevTools → Network → Filter "collect"
   - Should see requests to google-analytics.com

### Duplicate Events

1. **Check for multiple gtag configs:**
   - Search codebase for `gtag('config'`
   - Should only be one per measurement ID

2. **Check React strict mode:**
   - In development, effects run twice
   - This is normal, won't happen in production

### Missing User Properties

1. **Ensure setUserProperties is called:**
   ```typescript
   setUserProperties({ user_plan: 'pro' })
   ```

2. **Check custom dimension is created:**
   - Admin → Custom Definitions
   - Verify dimension exists with correct parameter name

### Real-Time Shows Events, Reports Don't

- Reports have 24-48 hour delay
- Use Realtime or DebugView for immediate verification
- Check date range in reports

---

## Checklist

### Initial Setup
- [ ] GA4 property created
- [ ] Data stream configured
- [ ] Enhanced measurement enabled
- [ ] User-ID tracking enabled
- [ ] Data retention set to 14 months
- [ ] Search Console linked

### Code Implementation
- [ ] GA4 script in layout.tsx
- [ ] analytics.ts utility created
- [ ] AnalyticsProvider added
- [ ] TypeScript types added
- [ ] Key events tracked in components

### GA4 Configuration
- [ ] Custom dimensions created
- [ ] Custom metrics created
- [ ] Key events marked as conversions
- [ ] Audiences created

### Testing
- [ ] DebugView tested
- [ ] Real-time reports verified
- [ ] Network requests confirmed

### Compliance
- [ ] Consent mode implemented (if EU users)
- [ ] Privacy policy updated
- [ ] Cookie banner integrated

---

## Quick Links

- [GA4 Documentation](https://developers.google.com/analytics/devguides/collection/ga4)
- [Event Reference](https://developers.google.com/analytics/devguides/collection/ga4/reference/events)
- [Custom Dimensions](https://support.google.com/analytics/answer/10075209)
- [Audiences](https://support.google.com/analytics/answer/9267572)
- [Consent Mode](https://developers.google.com/tag-platform/security/guides/consent)
- [BigQuery Export](https://support.google.com/analytics/answer/9358801)
- [GTM Documentation](https://developers.google.com/tag-platform/tag-manager)
