# Monthly Habit Tracker

## Overview
Notion-style habit tracker grid showing habits as rows and days (1-31) as columns. Only TODAY is clickable for completing habits.

## Location
- **Dashboard**: `/dashboard` - Fixed section (no collapse)
- **Component**: `MonthlyTrackerSection` → `MonthlyHabitTracker`

## Design

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  ◀  December 2025  ▶                                            🔄         │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │ My Habits      │ 1  2  3 ... 28 [29] 30 31 │  Progress              │   │
│  ├─────────────────────────────────────────────────────────────────────┤   │
│  │ 🏃 Exercise    │ ✓  ✓  ✓ ... ✓  [·]  ·  ·  │  78% ████████░░       │   │
│  │ 📚 Read        │ ✓  ✓  ✓ ... ✓  [✓]  ·  ·  │  96% █████████░       │   │
│  │ 🧘 Meditate    │ ·  ✓  · ... ·  [⏱]  ·  ·  │  45% ████░░░░░░       │   │
│  │   ↳ Focus req  │                           │                        │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                             │
│  Legend: [29] = Today (clickable) | ✓ = Done | · = Not done | ⏱ = Focus   │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│  📈 Monthly Progress                                    [Chart] [Calendar] │
│  ┌──────────────────┬───────────────────────────────────────────────────┐  │
│  │                  │                                                   │  │
│  │    ╭────────╮    │   ▁▂▃▄▅▆▇█▇▆▅▄▃▂▁▂▃▄▅▆▇█▇▆▅▄▃▂▁                  │  │
│  │    │  72%   │    │   Daily completion rate bar chart                 │  │
│  │    │ ○────○ │    │                                                   │  │
│  │    │Goal:80%│    │   Day 1          Today           Day 31           │  │
│  │    ╰────────╯    │                                                   │  │
│  │                  │                                                   │  │
│  │  145/201 done    │                                                   │  │
│  └──────────────────┴───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Features

### Habit Grid
- **Rows**: Each habit with icon + name
- **Columns**: Days 1-31 (scrollable)
- **Cells**: 
  - ✓ Green gradient = completed (with shadow)
  - · Empty border = not completed
  - Gray/disabled = past or future dates
  - Ring highlight = today (ONLY clickable)
  - ⏱ Timer icon = focus habit (redirects to /focus)

### Interaction Rules
| Date | Action |
|------|--------|
| Past | Disabled (view only) |
| Today | Clickable - toggle completion |
| Future | Disabled (grayed out) |
| Focus Habit | Redirects to `/focus` page |

### XP System
- **Complete**: Shows `+10 XP` toast (or habit's xp_reward)
- **Undo**: Shows `-10 XP` toast in red
- Toast animates and disappears after 2s

### Progress Column
- Percentage with color coding
- Mini progress bar below percentage
  - 🟢 ≥80% green
  - 🟡 ≥50% amber  
  - 🔴 <50% red

### Monthly Progress Section
- **Goal Ring**: Circular progress with gradient
  - Shows current % vs 80% goal
  - Green when goal met, blue otherwise
- **View Modes** (2 only):
  - **Chart**: Bar chart with gradient bars, tooltips on hover
  - **Calendar**: 7-column grid with color intensity + percentage

## API

### GET `/api/habits/monthly?month=YYYY-MM`
```json
{
  "success": true,
  "data": {
    "month": { "year": 2025, "month": 12, "totalDays": 31 },
    "habits": [{
      "id": "uuid",
      "name": "Exercise",
      "icon": "🏃",
      "xp_reward": 10,
      "requires_focus": false,
      "completions": { "2025-12-01": 1 },
      "completionRate": 69
    }],
    "stats": { "overallRate": 72, "goalRate": 80 },
    "dailyRates": [{ "date": "2025-12-01", "rate": 80 }]
  }
}
```

### POST `/api/habits/monthly`
Toggle completion for TODAY only.
```json
{ "habitId": "uuid", "date": "2025-12-29" }
```

## Files
- `src/app/api/habits/monthly/route.ts`
- `src/components/features/habits/MonthlyHabitTracker.tsx`
- `src/components/features/dashboard/MonthlyTrackerSection.tsx`
