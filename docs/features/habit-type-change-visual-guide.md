# Habit Type Change - Visual Guide

## 🎬 User Flows

### Flow 1: Change Type (Boolean → Numeric)

```
Step 1: Edit Habit
┌─────────────────────────────────────────┐
│  Edit Habit: "Morning Exercise"         │
│                                         │
│  Tracking Type *                        │
│  ℹ️ You can now change the tracking     │
│     type. Your progress will be saved.  │
│                                         │
│  ┌─────────────┐  ┌─────────────┐     │
│  │ ● Yes/No    │  │ ○ Numeric   │     │
│  │   Simple    │  │   Target    │     │
│  └─────────────┘  └─────────────┘     │
│                                         │
│  45 completions • 12 day streak         │
└─────────────────────────────────────────┘
                    ↓
              User clicks
              "Numeric"
                    ↓
Step 2: Warning Modal
┌─────────────────────────────────────────┐
│              ⚠️                         │
│                                         │
│      Change Tracking Type?              │
│                                         │
│  You're about to change                 │
│  "Morning Exercise" from                │
│  Yes/No to Numeric Target.              │
│                                         │
│  ┌─────────────────────────────────┐  │
│  │ ⚠️ Important:                   │  │
│  │ • Your 45 completions remain    │  │
│  │ • Streak and XP preserved       │  │
│  │ • Future tracking uses new type │  │
│  │ • You'll need to set target     │  │
│  └─────────────────────────────────┘  │
│                                         │
│  This cannot be undone. Consider        │
│  using "Duplicate Habit" instead.       │
│                                         │
│  ┌──────────┐  ┌──────────────────┐  │
│  │  Cancel  │  │  Change Type     │  │
│  └──────────┘  └──────────────────┘  │
└─────────────────────────────────────────┘
                    ↓
            User clicks
            "Change Type"
                    ↓
Step 3: Set Target
┌─────────────────────────────────────────┐
│  Edit Habit: "Morning Exercise"         │
│                                         │
│  Tracking Type *                        │
│  ⚠️ Type will be changed                │
│                                         │
│  ┌─────────────┐  ┌─────────────┐     │
│  │ ○ Yes/No    │  │ ● Numeric   │     │
│  │   Simple    │  │   Target    │     │
│  └─────────────┘  └─────────────┘     │
│                                         │
│  ┌─────────────────────────────────┐  │
│  │ Target Value *                  │  │
│  │ [30        ]                    │  │
│  │                                 │  │
│  │ Unit *                          │  │
│  │ [Minutes] [Pages] [Glasses]    │  │
│  └─────────────────────────────────┘  │
│                                         │
│  ┌─────────────────────────────────┐  │
│  │        Save Changes             │  │
│  └─────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

### Flow 2: Duplicate Habit

```
Step 1: Edit Habit
┌─────────────────────────────────────────┐
│  Edit Habit: "Read Books"               │
│                                         │
│  Name: Read Books                       │
│  Type: Numeric (20 pages)               │
│  Category: Learning                     │
│  Frequency: Daily                       │
│                                         │
│  23 completions • 8 day streak          │
│                                         │
│  ┌─────────────────────────────────┐  │
│  │  📋 Duplicate Habit             │  │
│  └─────────────────────────────────┘  │
│                                         │
│  ┌──────────┐  ┌──────────────────┐  │
│  │  Cancel  │  │  Save Changes    │  │
│  └──────────┘  └──────────────────┘  │
└─────────────────────────────────────────┘
                    ↓
            User clicks
            "Duplicate Habit"
                    ↓
Step 2: Habit Duplicated
┌─────────────────────────────────────────┐
│  Habits                                  │
│                                         │
│  ┌─────────────────────────────────┐  │
│  │ 📚 Read Books                   │  │
│  │ 20 pages • Daily                │  │
│  │ 23 completions • 8 day streak   │  │
│  └─────────────────────────────────┘  │
│                                         │
│  ┌─────────────────────────────────┐  │
│  │ 📚 Read Books (Copy)            │  │
│  │ 20 pages • Daily                │  │
│  │ 0 completions • 0 day streak    │  │
│  └─────────────────────────────────┘  │
│                                         │
│  ✅ Habit duplicated successfully!      │
└─────────────────────────────────────────┘
```

### Flow 3: Create with Confidence

```
Wizard Step 2: Tracking Settings
┌─────────────────────────────────────────┐
│  ━━━━━━━━░░░░                           │
│  Step 2 of 4                            │
│                                         │
│  Tracking Settings                      │
│                                         │
│  ┌─────────────────────────────────┐  │
│  │ ℹ️ You can change the tracking  │  │
│  │    type later if needed, but    │  │
│  │    your progress history will   │  │
│  │    be preserved.                │  │
│  └─────────────────────────────────┘  │
│                                         │
│  How do you want to track? *            │
│                                         │
│  ┌─────────────────────────────────┐  │
│  │ ✓ Yes / No                      │  │
│  │   Simple completion tracking    │  │
│  └─────────────────────────────────┘  │
│                                         │
│  ┌─────────────────────────────────┐  │
│  │   Numeric Target                │  │
│  │   Track values (30 min, 10 pg)  │  │
│  └─────────────────────────────────┘  │
│                                         │
│  ┌──────────┐  ┌──────────────────┐  │
│  │   Back   │  │      Next →      │  │
│  └──────────┘  └──────────────────┘  │
└─────────────────────────────────────────┘
```

## 🎨 Component States

### Type Selection - Before Edit
```
┌─────────────────────────────────────────┐
│ Tracking Type *                         │
│ ┌─────────────┐  ┌─────────────┐      │
│ │ ● Yes/No    │  │ ○ Numeric   │      │
│ │  (locked)   │  │  (locked)   │      │
│ │  🔒         │  │  🔒         │      │
│ └─────────────┘  └─────────────┘      │
│                                         │
│ ⚠️ Cannot be changed after creation     │
└─────────────────────────────────────────┘
```

### Type Selection - After Edit (New)
```
┌─────────────────────────────────────────┐
│ Tracking Type *                         │
│ ℹ️ You can now change the tracking type │
│                                         │
│ ┌─────────────┐  ┌─────────────┐      │
│ │ ● Yes/No    │  │ ○ Numeric   │      │
│ │  Simple     │  │  Target     │      │
│ │  ✏️         │  │  ✏️         │      │
│ └─────────────┘  └─────────────┘      │
│                                         │
│ Your progress history will be preserved │
└─────────────────────────────────────────┘
```

### Type Change Indicator
```
┌─────────────────────────────────────────┐
│ Tracking Type *        ⚠️ Type will be  │
│                           changed       │
│ ┌─────────────┐  ┌─────────────┐      │
│ │ ○ Yes/No    │  │ ● Numeric   │      │
│ │             │  │  (new)      │      │
│ └─────────────┘  └─────────────┘      │
└─────────────────────────────────────────┘
```

## 📱 Mobile Views

### Warning Modal (Mobile)
```
┌───────────────────────────┐
│          ⚠️              │
│                           │
│  Change Tracking Type?    │
│                           │
│  "Exercise"               │
│  Yes/No → Numeric         │
│                           │
│  ┌─────────────────────┐ │
│  │ ⚠️ Important:       │ │
│  │ • 45 completions    │ │
│  │   remain            │ │
│  │ • Streak preserved  │ │
│  │ • XP preserved      │ │
│  └─────────────────────┘ │
│                           │
│  Cannot be undone.        │
│  Consider duplicating.    │
│                           │
│  ┌─────────────────────┐ │
│  │      Cancel         │ │
│  └─────────────────────┘ │
│  ┌─────────────────────┐ │
│  │   Change Type       │ │
│  └─────────────────────┘ │
└───────────────────────────┘
```

### Duplicate Button (Mobile)
```
┌───────────────────────────┐
│  Edit Habit               │
│                           │
│  [Form fields...]         │
│                           │
│  ┌─────────────────────┐ │
│  │ 📋 Duplicate Habit  │ │
│  └─────────────────────┘ │
│                           │
│  ┌─────────────────────┐ │
│  │      Cancel         │ │
│  └─────────────────────┘ │
│  ┌─────────────────────┐ │
│  │   Save Changes      │ │
│  └─────────────────────┘ │
└───────────────────────────┘
```

## 🔄 State Transitions

### Type Change State Machine
```
┌─────────────┐
│   Editing   │
│   Habit     │
└──────┬──────┘
       │
       │ Click different type
       ↓
┌─────────────┐
│   Pending   │
│   Change    │
└──────┬──────┘
       │
       ├─ Cancel ──→ Back to Editing
       │
       │ Confirm
       ↓
┌─────────────┐
│    Type     │
│   Changed   │
└──────┬──────┘
       │
       │ Save
       ↓
┌─────────────┐
│   Updated   │
│    Habit    │
└─────────────┘
```

### Duplicate State Machine
```
┌─────────────┐
│   Editing   │
│   Habit     │
└──────┬──────┘
       │
       │ Click Duplicate
       ↓
┌─────────────┐
│  Creating   │
│    Copy     │
└──────┬──────┘
       │
       │ Success
       ↓
┌─────────────┐
│  2 Habits   │
│   Exist     │
└─────────────┘
```

## 🎯 Interactive Elements

### Radio Button States
```
Unselected:
┌─────────────┐
│ ○ Yes/No    │
│   Simple    │
└─────────────┘

Selected:
┌─────────────┐
│ ● Yes/No    │
│   Simple    │
└─────────────┘

Disabled (Old):
┌─────────────┐
│ ● Yes/No    │
│   🔒        │
└─────────────┘

Editable (New):
┌─────────────┐
│ ● Yes/No    │
│   ✏️        │
└─────────────┘
```

### Button States
```
Duplicate Button:
┌─────────────────────────┐
│  📋 Duplicate Habit     │
└─────────────────────────┘

Hover:
┌─────────────────────────┐
│  📋 Duplicate Habit     │
│  (lighter background)   │
└─────────────────────────┘

Change Type Button:
┌─────────────────────────┐
│    Change Type          │
│    (warning color)      │
└─────────────────────────┘
```

## 📊 Data Flow

### Type Change Data Flow
```
User Action
    ↓
handleTypeChange()
    ↓
setPendingType(newType)
    ↓
setShowTypeWarning(true)
    ↓
TypeChangeWarningModal
    ↓
User Confirms
    ↓
confirmTypeChange()
    ↓
setType(pendingType)
    ↓
Form Updates
    ↓
User Saves
    ↓
API Call
    ↓
Database Update
    ↓
History Preserved ✓
```

### Duplicate Data Flow
```
User Action
    ↓
handleDuplicate()
    ↓
Create duplicateData
    ↓
Add "(Copy)" to name
    ↓
API Call (create)
    ↓
New Habit Created
    ↓
refreshHabits()
    ↓
Close Modal
    ↓
List Updates
    ↓
2 Habits Visible ✓
```

## 🎨 Color Scheme

### Warning Modal
- Background: `bg-card`
- Border: `border-border`
- Icon: `text-accent-warning`
- Warning Box: `bg-accent-warning/5`
- Warning Border: `border-accent-warning/20`
- Button: `bg-accent-warning`

### Info Notice
- Background: `bg-blue-500/5`
- Border: `border-blue-500/20`
- Icon: `text-blue-400`
- Text: `text-foreground-muted`

### Type Indicator
- Text: `text-accent-warning`
- Icon: `AlertTriangle`
- Size: `text-xs`

## 📐 Spacing

### Modal
- Padding: `p-6`
- Icon margin: `mb-4`
- Title margin: `mb-2`
- Content margin: `mb-6`
- Button gap: `gap-3`

### Info Notice
- Padding: `p-3`
- Margin: `mb-3`
- Text size: `text-xs`

### Duplicate Button
- Margin: `mb-3`
- Padding: `py-3`
- Full width: `w-full`

## ✨ Animations

### Modal Entrance
```css
Backdrop: fade-in + blur
Modal: scale-up (0.95 → 1.0)
Duration: 300ms
Easing: ease-out
```

### Button Hover
```css
Transform: scale(1.02)
Background: opacity change
Duration: 200ms
Easing: ease-in-out
```

### Type Change Indicator
```css
Fade-in: opacity 0 → 1
Duration: 200ms
Slide-in: translateX(-10px → 0)
```

---

This visual guide helps understand the complete user experience and implementation details.
