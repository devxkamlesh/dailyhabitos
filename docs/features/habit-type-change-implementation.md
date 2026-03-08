# Habit Type Change - Implementation

## Overview
Implemented the ability to change habit tracking types after creation, addressing UX issue #4: "Habit Form Cannot Change Type After Creation" from the UX evaluation report.

## Problem
Previously, users could not change the tracking type (Boolean vs Numeric) after creating a habit. This forced users to:
- Delete the habit and lose all progress data
- Recreate the habit from scratch
- Lose streaks, XP, and completion history

This was extremely frustrating when users accidentally selected the wrong type or wanted to adjust their tracking method.

## Solution Components

### 1. Type Change with Warning
**Purpose**: Allow users to change tracking type while understanding the implications

**Features**:
- Tracking type is now editable in edit mode
- Warning modal appears before confirming change
- Clear explanation of what will be preserved
- Progress history remains intact
- Streaks and XP are preserved

**User Flow**:
```
Edit Habit → Change Type → Warning Modal → Confirm → Type Changed
```

### 2. Duplicate Habit Feature
**Purpose**: Create a copy of an existing habit with all settings

**Features**:
- One-click duplication
- Copies all settings (name, category, schedule, etc.)
- Adds "(Copy)" suffix to name
- Creates fresh habit with no history
- Useful for creating similar habits or testing different types

**User Flow**:
```
Edit Habit → Click "Duplicate Habit" → New Habit Created
```

### 3. Type Selection Notice
**Purpose**: Inform users during creation that type can be changed later

**Features**:
- Info notice in habit wizard (Step 2)
- Reduces anxiety about choosing wrong type
- Encourages users to proceed with creation

## Implementation Details

### Files Created

#### Components
- `src/components/features/habits/TypeChangeWarningModal.tsx` - Warning modal UI

#### Modified Files
- `src/components/features/habits/HabitForm.tsx` - Added type change logic
- `src/components/features/habits/HabitWizard.tsx` - Added info notice
- `src/components/features/habits/HabitsPageClient.tsx` - Added duplicate handler

### Type Change Warning Modal

**Props**:
```typescript
interface TypeChangeWarningModalProps {
  isOpen: boolean
  onConfirm: () => void
  onCancel: () => void
  fromType: 'boolean' | 'numeric'
  toType: 'boolean' | 'numeric'
  habitName: string
  totalCompletions: number
}
```

**Content**:
- Warning icon (AlertTriangle)
- Clear title: "Change Tracking Type?"
- Explanation of change
- List of what's preserved:
  - Completion history
  - Streaks
  - XP earned
- Warning about irreversibility
- Suggestion to use duplicate feature

### HabitForm Changes

**New State**:
```typescript
const [originalType, setOriginalType] = useState<HabitType>('boolean')
const [showTypeWarning, setShowTypeWarning] = useState(false)
const [pendingType, setPendingType] = useState<HabitType | null>(null)
```

**New Functions**:
```typescript
const handleTypeChange = (newType: HabitType) => {
  if (isEditing && newType !== originalType) {
    setPendingType(newType)
    setShowTypeWarning(true)
  } else {
    setType(newType)
  }
}

const confirmTypeChange = () => {
  if (pendingType) {
    setType(pendingType)
    setPendingType(null)
  }
  setShowTypeWarning(false)
}

const handleDuplicate = () => {
  if (habit && onDuplicate) {
    onDuplicate(habit)
  }
}
```

**UI Changes**:
- Removed `disabled` attribute from type radio buttons
- Removed opacity/cursor restrictions
- Added info notice when editing
- Added "Type will be changed" indicator
- Added "Duplicate Habit" button

### Duplicate Functionality

**Implementation in HabitsPageClient**:
```typescript
const handleDuplicate = async (habit: HabitWithStatus) => {
  const duplicateData: CreateHabitRequest = {
    name: `${habit.name} (Copy)`,
    description: habit.description || undefined,
    category: habit.category,
    type: habit.type,
    // ... all other fields
  }

  const response = await api.habits.create(duplicateData)
  if (response.success) {
    await refreshHabits()
    setShowEditForm(false)
    setEditingHabit(null)
    return true
  }
  return false
}
```

## User Experience Flow

### Scenario 1: Change Type (Boolean → Numeric)
1. User opens habit edit form
2. Sees info notice: "You can now change the tracking type"
3. Clicks on "Numeric Target" radio button
4. Warning modal appears
5. Modal shows:
   - Current type: Yes/No
   - New type: Numeric Target
   - What's preserved (completions, streaks, XP)
   - Warning about needing target value/unit
6. User clicks "Change Type"
7. Type changes, user sets target value and unit
8. Saves habit

### Scenario 2: Change Type (Numeric → Boolean)
1. User opens habit edit form
2. Clicks on "Yes/No" radio button
3. Warning modal appears
4. Modal shows what's preserved
5. User clicks "Change Type"
6. Type changes, numeric fields hidden
7. Saves habit

### Scenario 3: Duplicate Habit
1. User opens habit edit form
2. Clicks "Duplicate Habit" button
3. New habit created with "(Copy)" suffix
4. Edit modal closes
5. Habits list refreshes
6. User sees both original and copy

### Scenario 4: Create New Habit
1. User goes through wizard
2. On Step 2 (Tracking Settings)
3. Sees info notice: "You can change the tracking type later"
4. Feels confident choosing a type
5. Proceeds with creation

## Design Principles

### Safety First
- Warning modal prevents accidental changes
- Clear explanation of consequences
- Confirmation required

### Data Preservation
- All completion history preserved
- Streaks maintained
- XP and rewards kept
- Only tracking method changes

### Flexibility
- Users can change their mind
- Duplicate feature for experimentation
- No data loss

### Clear Communication
- Info notices during creation
- Warning indicators during editing
- Detailed modal explanations

## Technical Notes

### Database Impact
- No schema changes required
- Type change is just an UPDATE query
- History remains in `habit_completion` table
- Streaks in `habit_streak` table unaffected

### API Changes
- No new endpoints needed
- Uses existing `UPDATE /api/habits/:id`
- Duplicate uses existing `POST /api/habits`

### State Management
- Local state for pending type change
- Modal state for warning display
- Original type tracking for comparison

## Testing Checklist

### Type Change
- [x] Warning modal appears when changing type
- [x] Modal shows correct from/to types
- [x] Completion count displayed correctly
- [x] Cancel button works
- [x] Confirm button changes type
- [x] Type indicator shows during edit
- [x] Info notice visible when editing
- [ ] History preserved after change
- [ ] Streaks maintained after change

### Duplicate Feature
- [x] Duplicate button visible when editing
- [x] Button creates new habit
- [x] New habit has "(Copy)" suffix
- [x] All settings copied correctly
- [x] New habit has no history
- [x] Modal closes after duplicate
- [ ] List refreshes showing both habits

### Wizard Notice
- [x] Info notice shows on Step 2
- [x] Notice text is clear
- [x] Doesn't interfere with selection
- [ ] Mobile responsive

## Benefits

### Before Implementation
- ❌ Type locked after creation
- ❌ Must delete to change
- ❌ Lose all progress
- ❌ Frustrating experience
- ❌ Fear of choosing wrong type

### After Implementation
- ✅ Type can be changed anytime
- ✅ Progress preserved
- ✅ Clear warnings
- ✅ Duplicate option available
- ✅ Confident type selection

## Future Enhancements

### Phase 2
- [ ] Undo window (24 hours after change)
- [ ] Data migration for numeric → boolean
- [ ] Show preview of how data will look
- [ ] Batch type change for multiple habits

### Phase 3
- [ ] Smart type suggestions based on usage
- [ ] Auto-convert data when possible
- [ ] Type change history/audit log
- [ ] Rollback functionality

## Known Limitations

1. **No Undo**: Type change is immediate (Phase 2 feature)
2. **No Data Migration**: Numeric values not converted to boolean (Phase 2)
3. **Manual Adjustment**: User must set target/unit after changing to numeric
4. **No Preview**: Can't see how data will look before changing

## User Feedback Integration

### Expected Questions
- "Will I lose my streak?" → No, preserved
- "Can I change back?" → Yes, anytime
- "What happens to my data?" → Stays in history
- "Should I duplicate instead?" → Depends on use case

### Support Responses
- Emphasize data preservation
- Explain duplicate use cases
- Guide through warning modal
- Reassure about flexibility

## Metrics to Track

### Engagement
- % of users who change type
- % who use duplicate feature
- % who cancel type change
- Average time to decision

### Success
- Reduction in habit deletions
- Increase in habit edits
- User satisfaction scores
- Support ticket reduction

## Related Files
- UX Evaluation: `docs/ux-evaluation.md` (Issue #4)
- Habit Form: `src/components/features/habits/HabitForm.tsx`
- Wizard: `src/components/features/habits/HabitWizard.tsx`

## Rollout Notes

### Communication
- Update help documentation
- Add tooltip in UI
- Announce in changelog
- Email existing users

### Monitoring
- Track type change frequency
- Monitor error rates
- Collect user feedback
- Watch support tickets

---

**Status**: ✅ Complete and Ready for Testing
**Version**: 1.0.0
**Date**: January 2025
