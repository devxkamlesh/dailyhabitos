# Template Click Fix

## Issue
Templates were not working when clicked - habits were not being created from templates.

## Root Causes

### 1. Missing Required Fields (FIXED)
The `/api/templates/[id]/use` endpoint was missing several required fields when creating habits from templates:

1. **Missing `color` field** - Templates have a color, but it wasn't being passed to the habit
2. **Missing `days_of_week` field** - Critical for habits with custom frequency
3. **Missing `reminder_time` field** - Templates can have reminder times
4. **Missing `reminder_enabled` field** - Should default to false
5. **Missing `is_active` field** - Should be explicitly set to true

### 2. Non-existent Column Filter (FIXED)
The route was filtering templates by `.eq('is_active', true)` but the `habit_template` table doesn't have an `is_active` column, causing a 404 error.

### 3. Incorrect Type Definitions (FIXED)
The API client TypeScript types included `is_active` and `is_time_based` fields that don't exist in the database schema.

## Solution

### 1. Added Missing Fields to habitData
Updated `src/app/api/templates/[id]/use/route.ts` to include all required fields:

```typescript
const habitData = {
  user_id: user.id,
  name: customizations.name || template.name,
  description: customizations.description || template.description,
  category: customizations.category || template.category,
  type: template.type,
  target_value: customizations.target_value ?? template.target_value,
  target_unit: customizations.target_unit || template.target_unit,
  icon: customizations.icon || template.icon,
  color: customizations.color || template.color,  // ✅ Added
  frequency: customizations.frequency || template.frequency || 'daily',
  days_of_week: customizations.days_of_week || template.days_of_week || [1, 2, 3, 4, 5, 6, 7],  // ✅ Added
  xp_reward: template.xp_reward || 10,
  start_time: customizations.start_time || template.start_time,
  end_time: customizations.end_time || template.end_time,
  reminder_time: customizations.reminder_time || template.reminder_time,  // ✅ Added
  reminder_enabled: customizations.reminder_enabled ?? false,  // ✅ Added
  is_active: true,  // ✅ Added
}
```

### 2. Removed Non-existent Column Filter
Changed template query from:
```typescript
// BEFORE - BROKEN
const { data: template, error: templateError } = await supabase
  .from('habit_template')
  .select('*')
  .eq('id', id)
  .eq('is_active', true)  // ❌ Column doesn't exist
  .single()
```

To:
```typescript
// AFTER - FIXED
const { data: template, error: templateError } = await supabase
  .from('habit_template')
  .select('*')
  .eq('id', id)
  .single()
```

### 3. Fixed API Client Type Definitions
Removed non-existent fields from TypeScript types in `src/lib/api/client.ts`:
- Removed `is_active: boolean`
- Removed `is_time_based: boolean`

## Testing
To verify the fix:
1. Navigate to `/habits/new`
2. Click "Browse Templates" button
3. Select any template from the modal
4. Verify habit is created and appears in habits list
5. Check browser console for any errors

## Related Files
- ✅ `src/app/api/templates/[id]/use/route.ts` - Template usage endpoint (fixed missing fields + removed is_active filter)
- ✅ `src/lib/api/client.ts` - API client types (removed non-existent fields)
- `src/app/(app)/habits/new/page.tsx` - Browse Templates button
- `src/components/features/templates/BrowseTemplatesModal.tsx` - Template selection UI
- `supabase/migrations-v3/004_habits.sql` - Habit table schema
- `supabase/migrations-v3/022_onboarding_status.sql` - Template table schema

## Status
✅ Fixed - Ready for testing
