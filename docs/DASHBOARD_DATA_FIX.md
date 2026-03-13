# Dashboard Data Fix - Habits from Templates Not Showing

## Issue
Habits created from templates/onboarding were not showing in the dashboard:
- Stats cards (Completed, Completion %, Streak, Focus) showed incorrect data
- Progress Overview chart was missing data
- Only manually created habits with today's completion were visible

## Root Cause
The dashboard query had a circular dependency issue:

```typescript
// OLD CODE - BROKEN
const habitsResult = await supabase
  .from('habit')
  .select(`*, habit_completion!left (id, value, notes, xp_earned, completed_at)`)
  .eq('user_id', user.id)
  .eq('is_active', true)
  .eq('is_deleted', false)
  .eq('habit_completion.completion_date', today)  // ❌ This filters OUT habits without today's completion
  .order('sort_order', { ascending: true })
```

**The Problem:**
1. Query only returned habits that had a completion for TODAY
2. This created `activeHabitIds` array with only those habits
3. Historical completions were only fetched for `activeHabitIds`
4. Result: Habits without today's completion were completely excluded from dashboard

**Why This Affected Template Habits:**
- Habits created from templates start with 0 completions
- Until user completes them TODAY, they don't appear in the query
- Even if completed yesterday, they won't show up today unless completed again

## Solution
Changed the query to fetch ALL active habits first, then fetch completions separately:

```typescript
// NEW CODE - FIXED
// 1. Fetch ALL active habits (no completion filter)
const habitsResult = await supabase
  .from('habit')
  .select('*')
  .eq('user_id', user.id)
  .eq('is_active', true)
  .eq('is_deleted', false)
  .order('sort_order', { ascending: true })

// 2. Fetch today's completions separately
const todayCompletionsResult = activeHabitIds.length > 0
  ? await supabase
      .from('habit_completion')
      .select('habit_id, value, notes, xp_earned, completed_at')
      .eq('user_id', user.id)
      .in('habit_id', activeHabitIds)
      .eq('completion_date', today)
  : { data: [] }

// 3. Create a map of today's completions by habit_id
const todayCompletionsMap = new Map(
  (todayCompletionsResult.data || []).map((c: any) => [c.habit_id, c])
)

// 4. Map completions to habits
const habits = (habitsResult.data || []).map((habit: any) => {
  const log = todayCompletionsMap.get(habit.id)
  const currentValue = log?.value || 0
  const completedToday = habit.type === 'numeric' ? currentValue >= (habit.target_value || 1) : !!log
  return { ...habit, completed_today: completedToday, current_value: currentValue, requires_focus: habit.requires_focus || false }
})
```

## What This Fixes

### ✅ Stats Cards Now Show Correct Data
- **Completed**: Shows all habits completed today (including template habits)
- **Completion %**: Calculates based on ALL active habits
- **Streak**: Includes streaks from all habits
- **Focus**: Includes focus time from all habits

### ✅ Progress Overview Chart Shows All Data
- Fetches historical completions for ALL active habits
- Shows completion trends for template habits
- No longer excludes habits based on today's completion status

### ✅ Habits List Shows All Habits
- Displays ALL active habits (not just those completed today)
- Shows correct completion status for each habit
- Includes habits created from templates/onboarding

## Testing
1. Create a habit from a template (Browse Templates)
2. Complete the habit
3. Navigate to `/dashboard`
4. Verify:
   - Stats cards show the completion (1/X completed)
   - Completion % updates correctly
   - Progress Overview chart shows the completion
   - Habit appears in "Today's Habits" list

5. Create another habit from template but DON'T complete it
6. Verify:
   - Habit still appears in "Today's Habits" list
   - Stats show correct total count (X habits)
   - Completion % is calculated correctly

## Files Modified
- ✅ `src/app/(app)/dashboard/page.tsx` - Fixed habit fetching logic

## Impact
- All habits now appear in dashboard regardless of completion status
- Stats are calculated correctly across all active habits
- Historical data is properly fetched and displayed
- Template habits and onboarding habits work the same as manually created habits

## Status
✅ **FIXED** - Ready for testing
