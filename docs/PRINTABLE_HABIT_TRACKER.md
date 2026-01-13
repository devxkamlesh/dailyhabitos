# Printable Habit Tracker - Feature & Design Spec

## Overview
A free, public tool to create custom printable habit trackers for A4 paper. No login required. Users can design, customize, and download/print their offline habit tracker.

**URL:** `/tools/habit-tracker-printable` (public, no auth)

---

## Core Features

### 1. Template Selection
- **Monthly Tracker** - 30/31 day grid
- **Weekly Tracker** - 7 day detailed view
- **Mini Tracker** - Multiple small trackers on one page (2x2 or 3x2)
- **Yearly Overview** - 365 day dot grid (GitHub style)
- **Habit Stack** - Morning/Evening routine checklist

### 2. Habit Configuration
- Add up to 10-15 habits per tracker
- Custom habit names
- Optional habit icons/emojis
- Habit categories (Health, Productivity, Learning, etc.)
- Habit frequency (Daily, Weekdays only, Custom days)

### 3. Design Customization

#### Layout Options
- Portrait / Landscape orientation
- Grid style: Boxes, Circles, Dots, Lines
- Cell size: Small, Medium, Large
- Show/hide weekends highlight
- Show/hide week numbers

#### Typography
- Font family: Clean Sans, Handwritten, Minimal, Classic
- Title size: Small, Medium, Large
- Habit text size

#### Colors & Theme
- **Preset Themes:**
  - Minimal (Black & White)
  - Soft Pastel
  - Nature Green
  - Ocean Blue
  - Sunset Warm
  - Dark Mode (for dark paper)
- Custom accent color picker
- Border style: None, Thin, Medium, Thick

#### Header Section
- Month/Year or custom title
- Optional motivational quote
- Optional notes section
- Logo/branding area (optional)

### 4. Additional Elements
- Habit legend/key section
- Progress summary box
- Mini calendar for month overview
- Notes/reflection area
- Goal setting section
- Streak counter boxes

### 5. Export Options
- **Download PDF** (A4 size, 300 DPI)
- **Download PNG** (High resolution)
- **Print directly** (Browser print)
- Save design as template (localStorage)

---

## Page Layout Design

```
┌─────────────────────────────────────────────────────────────┐
│                     HEADER BAR                               │
│  Logo    "Free Printable Habit Tracker Generator"    [CTA]  │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────────┐  ┌──────────────────────────────────┐ │
│  │                  │  │                                  │ │
│  │   CUSTOMIZATION  │  │         LIVE PREVIEW             │ │
│  │      PANEL       │  │                                  │ │
│  │                  │  │    ┌────────────────────────┐    │ │
│  │  [Template]      │  │    │                        │    │ │
│  │  [Habits]        │  │    │     A4 PAPER VIEW      │    │ │
│  │  [Design]        │  │    │                        │    │ │
│  │  [Colors]        │  │    │    (Real-time update)  │    │ │
│  │  [Extras]        │  │    │                        │    │ │
│  │                  │  │    └────────────────────────┘    │ │
│  │                  │  │                                  │ │
│  │  [Download PDF]  │  │    [Zoom In] [Zoom Out] [Reset]  │ │
│  │  [Download PNG]  │  │                                  │ │
│  │  [Print]         │  │                                  │ │
│  │                  │  │                                  │ │
│  └──────────────────┘  └──────────────────────────────────┘ │
│                                                              │
├─────────────────────────────────────────────────────────────┤
│                    TEMPLATE GALLERY                          │
│   [Monthly]  [Weekly]  [Yearly]  [Mini]  [Routine]          │
│                                                              │
│   Preview thumbnails of each template style                  │
└─────────────────────────────────────────────────────────────┘
```

---

## UI Components

### Left Panel - Customization (Collapsible Sections)

#### 1. Template Section
```
┌─ Template Type ─────────────────┐
│ ○ Monthly (30 days)             │
│ ● Weekly (7 days)               │
│ ○ Yearly (365 days)             │
│ ○ Mini (4 per page)             │
│                                 │
│ Month: [January ▼] Year: [2026] │
└─────────────────────────────────┘
```

#### 2. Habits Section
```
┌─ Your Habits ───────────────────┐
│ + Add Habit                     │
│                                 │
│ 1. 💧 Drink Water        [×]   │
│ 2. 🏃 Exercise           [×]   │
│ 3. 📚 Read 30 mins       [×]   │
│ 4. 🧘 Meditate           [×]   │
│ 5. 💤 Sleep 8 hours      [×]   │
│                                 │
│ [↑↓ Drag to reorder]           │
└─────────────────────────────────┘
```

#### 3. Design Section
```
┌─ Design Options ────────────────┐
│ Orientation: [Portrait ▼]       │
│                                 │
│ Grid Style:                     │
│ [□] [○] [•] [—]                │
│ Box  Circle Dot Line            │
│                                 │
│ Cell Size: ○S ●M ○L            │
│                                 │
│ ☑ Highlight weekends           │
│ ☐ Show week numbers            │
└─────────────────────────────────┘
```

#### 4. Theme Section
```
┌─ Colors & Theme ────────────────┐
│ Preset Themes:                  │
│ [⬜] [🟦] [🟩] [🟧] [⬛]        │
│ B&W  Blue Green Warm Dark       │
│                                 │
│ Accent Color: [████████] 🎨    │
│                                 │
│ Font: [Clean Sans ▼]           │
│                                 │
│ Border: ○None ○Thin ●Medium    │
└─────────────────────────────────┘
```

#### 5. Extras Section
```
┌─ Additional Elements ───────────┐
│ ☑ Show title header            │
│ ☑ Include habit legend         │
│ ☐ Add motivational quote       │
│ ☐ Notes section                │
│ ☐ Progress summary box         │
│ ☐ Mini month calendar          │
│                                 │
│ Custom Title: [____________]    │
└─────────────────────────────────┘
```

### Right Panel - Live Preview
- Real A4 aspect ratio (210mm × 297mm)
- Zoom controls (50%, 75%, 100%, 125%)
- Pan/scroll for detailed view
- "Full Preview" modal option

---

## Template Designs

### Monthly Tracker Layout
```
┌────────────────────────────────────────────┐
│           JANUARY 2026                      │
│         Habit Tracker                       │
├────────────────────────────────────────────┤
│ HABIT          │ 1 2 3 4 5 ... 29 30 31    │
├────────────────┼───────────────────────────┤
│ 💧 Drink Water │ □ □ □ □ □ ... □  □  □     │
│ 🏃 Exercise    │ □ □ □ □ □ ... □  □  □     │
│ 📚 Read        │ □ □ □ □ □ ... □  □  □     │
│ 🧘 Meditate    │ □ □ □ □ □ ... □  □  □     │
│ 💤 Sleep 8hrs  │ □ □ □ □ □ ... □  □  □     │
├────────────────┴───────────────────────────┤
│ NOTES:                                      │
│ ___________________________________________ │
│ ___________________________________________ │
├────────────────────────────────────────────┤
│ ■ Complete  □ Incomplete  ○ Skip           │
└────────────────────────────────────────────┘
```

### Weekly Tracker Layout
```
┌────────────────────────────────────────────┐
│        WEEK OF JAN 6-12, 2026              │
├────────────────────────────────────────────┤
│         │ MON │ TUE │ WED │ THU │ FRI │SAT│SUN│
├─────────┼─────┼─────┼─────┼─────┼─────┼───┼───┤
│ Morning │     │     │     │     │     │   │   │
│ ☐ Wake 6AM    │     │     │     │     │   │   │
│ ☐ Meditate    │     │     │     │     │   │   │
│ ☐ Exercise    │     │     │     │     │   │   │
├─────────┼─────┼─────┼─────┼─────┼─────┼───┼───┤
│ Evening │     │     │     │     │     │   │   │
│ ☐ Read        │     │     │     │     │   │   │
│ ☐ Journal     │     │     │     │     │   │   │
│ ☐ Sleep 10PM  │     │     │     │     │   │   │
├─────────┴─────┴─────┴─────┴─────┴─────┴───┴───┤
│ Weekly Goal: ________________________________ │
│ Reflection: _________________________________ │
└────────────────────────────────────────────┘
```

### Yearly Overview (GitHub Style)
```
┌────────────────────────────────────────────┐
│              2026 HABIT TRACKER            │
│              [Habit Name]                   │
├────────────────────────────────────────────┤
│     Jan  Feb  Mar  Apr  May  Jun           │
│ M   ○○○○ ○○○○ ○○○○ ○○○○ ○○○○ ○○○○          │
│ T   ○○○○ ○○○○ ○○○○ ○○○○ ○○○○ ○○○○          │
│ W   ○○○○ ○○○○ ○○○○ ○○○○ ○○○○ ○○○○          │
│ T   ○○○○ ○○○○ ○○○○ ○○○○ ○○○○ ○○○○          │
│ F   ○○○○ ○○○○ ○○○○ ○○○○ ○○○○ ○○○○          │
│ S   ○○○○ ○○○○ ○○○○ ○○○○ ○○○○ ○○○○          │
│ S   ○○○○ ○○○○ ○○○○ ○○○○ ○○○○ ○○○○          │
│                                            │
│     Jul  Aug  Sep  Oct  Nov  Dec           │
│ M   ○○○○ ○○○○ ○○○○ ○○○○ ○○○○ ○○○○          │
│ ... (continues)                            │
├────────────────────────────────────────────┤
│ Total: ___/365  Streak: ___ Best: ___     │
└────────────────────────────────────────────┘
```

---

## Technical Implementation

### Tech Stack
- Next.js page (public route, no auth)
- React state for customization
- html2canvas + jsPDF for export
- localStorage for saving designs
- Tailwind CSS for styling

### File Structure
```
src/app/(marketing)/tools/
  └── habit-tracker-printable/
      └── page.tsx

src/components/printable-tracker/
  ├── TrackerCustomizer.tsx
  ├── TrackerPreview.tsx
  ├── templates/
  │   ├── MonthlyTemplate.tsx
  │   ├── WeeklyTemplate.tsx
  │   ├── YearlyTemplate.tsx
  │   └── MiniTemplate.tsx
  ├── HabitInput.tsx
  ├── ThemeSelector.tsx
  └── ExportButtons.tsx
```

### Key Libraries
```json
{
  "html2canvas": "^1.4.1",
  "jspdf": "^2.5.1"
}
```

---

## SEO & Marketing

### Page Meta
- **Title:** "Free Printable Habit Tracker Generator 2026 | Custom A4 Templates"
- **Description:** "Create and download free printable habit trackers. Customize monthly, weekly, or yearly templates. No signup required. Perfect for bullet journals and offline tracking."
- **Keywords:** printable habit tracker, free habit tracker template, A4 habit tracker, monthly habit tracker PDF, bullet journal habit tracker

### Target Keywords
- printable habit tracker
- free habit tracker template
- habit tracker PDF download
- monthly habit tracker printable
- bullet journal habit tracker
- offline habit tracker
- custom habit tracker generator

### Internal Linking
- Link from blog posts about habit tracking
- Link from main features page
- Cross-promote with digital tracker

---

## User Flow

1. **Land on page** → See default template preview
2. **Select template** → Monthly/Weekly/Yearly
3. **Add habits** → Type habit names, add emojis
4. **Customize design** → Colors, fonts, grid style
5. **Preview** → See real-time A4 preview
6. **Export** → Download PDF/PNG or Print
7. **Optional** → Save design to browser for later

---

## Future Enhancements
- [ ] Template sharing via URL
- [ ] Pre-made habit bundles (Fitness, Study, Wellness)
- [ ] Multiple pages (habit tracker + notes page)
- [ ] QR code linking to digital tracker
- [ ] Community templates gallery
- [ ] Email template to self
