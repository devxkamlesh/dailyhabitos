# UI Design System - Daily Habit OS

**Inspired by:** Apple iOS/macOS, Samsung One UI 7  
**Version:** 1.0  
**Last Updated:** December 2024

---

## 1. Design Philosophy

### Core Principles

| Principle | Description |
|-----------|-------------|
| **Clarity** | Content is king. UI should be invisible, letting users focus on their habits |
| **Depth** | Use subtle shadows, blur, and layering to create visual hierarchy |
| **Consistency** | Same patterns everywhere. Users learn once, use everywhere |
| **Deference** | UI defers to content. Minimal chrome, maximum focus |
| **Fluidity** | Smooth animations, natural gestures, responsive feedback |

### Design References

- **Apple Human Interface Guidelines** - Clean typography, generous whitespace, subtle depth
- **Samsung One UI 7** - Rounded corners, soft gradients, accessible touch targets
- **Material You** - Dynamic color, expressive motion, personalization

---

## 2. Current Folder Structure

```
src/
├── app/                          # Next.js App Router
│   ├── (admin)/                  # Admin route group
│   │   └── admin/                # Admin pages
│   ├── (app)/                    # Main app route group
│   │   ├── dashboard/
│   │   ├── habits/
│   │   ├── focus/
│   │   └── ...
│   ├── (auth)/                   # Auth route group
│   │   ├── login/
│   │   ├── signup/
│   │   └── ...
│   ├── (marketing)/              # Marketing route group
│   ├── api/                      # API routes
│   └── globals.css               # Global styles & theme
│
├── components/
│   ├── ui/                       # Primitive UI components
│   ├── layout/                   # Layout components
│   ├── features/                 # Feature-specific components
│   ├── shared/                   # Shared/common components
│   └── providers/                # Context providers
│
├── lib/
│   ├── hooks/                    # Custom React hooks
│   ├── services/                 # Business logic services
│   ├── utils/                    # Utility functions
│   └── config/                   # Configuration
│
└── types/                        # TypeScript types
```

### Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| **Pages** | `page.tsx` (Next.js convention) | `app/(app)/dashboard/page.tsx` |
| **Components** | PascalCase | `HabitCard.tsx`, `DashboardChart.tsx` |
| **Client Components** | `{Name}Client.tsx` suffix | `HabitsPageClient.tsx` |
| **Hooks** | `use-{name}.ts` kebab-case | `use-habits.ts`, `use-auth.ts` |
| **Services** | `{name}-service.ts` kebab-case | `habit-service.ts` |
| **Utils** | `{name}.ts` kebab-case | `date.ts`, `format.ts` |
| **Types** | `{name}.ts` kebab-case | `api.ts`, `database.ts` |
| **CSS Variables** | `--{category}-{name}` | `--color-primary`, `--border-radius-lg` |

---

## 3. Color System

### Semantic Colors

```css
/* Base Colors */
--background        /* App background */
--surface           /* Card/container background */
--foreground        /* Primary text */
--foreground-muted  /* Secondary text */

/* Brand Colors */
--primary           /* Primary actions, links */
--primary-hover     /* Primary hover state */

/* Status Colors */
--accent-success    /* Success, completed, positive */
--accent-warning    /* Warning, caution */
--accent-error      /* Error, destructive */

/* Border Colors */
--border            /* Default borders */
--border-hover      /* Hover state borders */
--border-subtle     /* Very subtle dividers */

/* Interactive Colors */
--card              /* Card background */
--card-hover        /* Card hover state */
--input             /* Input background */
--input-border      /* Input border */
```

### Dark Theme (Default)

```css
:root {
  --background: #050505;        /* Near black */
  --surface: #0a0a0a;           /* Slightly lighter */
  --foreground: #f5f5f5;        /* Off-white */
  --foreground-muted: #737373;  /* Gray */
  --primary: #6366f1;           /* Indigo */
  --primary-hover: #4f46e5;     /* Darker indigo */
  --accent-success: #22c55e;    /* Green */
  --accent-warning: #f59e0b;    /* Amber */
  --accent-error: #ef4444;      /* Red */
  --border: #171717;            /* Dark gray */
  --card: #0a0a0a;              /* Same as surface */
  --card-hover: #0f0f0f;        /* Slightly lighter */
}
```

---

## 4. Typography

### Font Stack

```css
font-family: var(--font-inter), system-ui, -apple-system, BlinkMacSystemFont, 
             'Segoe UI', Roboto, 'Helvetica Neue', sans-serif;
```

### Type Scale

| Name | Size | Weight | Line Height | Usage |
|------|------|--------|-------------|-------|
| `text-xs` | 12px | 400 | 1.5 | Labels, captions |
| `text-sm` | 14px | 400 | 1.5 | Secondary text |
| `text-base` | 16px | 400 | 1.6 | Body text |
| `text-lg` | 18px | 500 | 1.5 | Subheadings |
| `text-xl` | 20px | 600 | 1.4 | Section titles |
| `text-2xl` | 24px | 600 | 1.3 | Page titles |
| `text-3xl` | 30px | 700 | 1.2 | Hero text |

---

## 5. Spacing System

### Base Unit: 4px

| Token | Value | Usage |
|-------|-------|-------|
| `space-1` | 4px | Tight spacing |
| `space-2` | 8px | Icon gaps |
| `space-3` | 12px | Small padding |
| `space-4` | 16px | Default padding |
| `space-5` | 20px | Card padding |
| `space-6` | 24px | Section gaps |
| `space-8` | 32px | Large gaps |
| `space-10` | 40px | Page margins |
| `space-12` | 48px | Section margins |

---

## 6. Border Radius

### Apple/Samsung Style: Generous Curves

| Token | Value | Usage |
|-------|-------|-------|
| `rounded-md` | 6px | Buttons, inputs |
| `rounded-lg` | 8px | Small cards |
| `rounded-xl` | 12px | Cards, modals |
| `rounded-2xl` | 16px | Large cards, sections |
| `rounded-3xl` | 24px | Hero sections |
| `rounded-full` | 9999px | Avatars, pills |

---

## 7. Component Patterns

### Card Component

```tsx
// Standard Card
<div className="rounded-2xl border border-border bg-card p-5 
                hover:border-primary/20 transition-all">
  {children}
</div>

// Gradient Card (Featured)
<div className="rounded-2xl border border-primary/20 
                bg-gradient-to-br from-primary/10 to-primary/5 p-6">
  {children}
</div>

// Glass Card (Apple style)
<div className="rounded-2xl border border-white/10 
                bg-white/5 backdrop-blur-xl p-6">
  {children}
</div>
```

### Button Variants

```tsx
// Primary Button
<button className="rounded-xl bg-primary px-6 py-3 font-medium text-white 
                   shadow-lg shadow-primary/20 hover:bg-primary-hover 
                   transition-all active:scale-[0.98]">
  Primary Action
</button>

// Secondary Button
<button className="rounded-xl border border-border bg-surface px-6 py-3 
                   font-medium text-foreground hover:bg-card-hover 
                   transition-all">
  Secondary
</button>
```

---

## 8. Animation Guidelines

### Timing Functions

```css
/* Apple-style easing */
--ease-out: cubic-bezier(0.16, 1, 0.3, 1);
--ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
--spring: cubic-bezier(0.34, 1.56, 0.64, 1);
```

### Duration Guidelines

| Type | Duration | Usage |
|------|----------|-------|
| Micro | 100-150ms | Button press, toggle |
| Fast | 200ms | Hover states, small transitions |
| Normal | 300ms | Page transitions, modals |
| Slow | 400-500ms | Complex animations |

---

## 9. Responsive Design

### Breakpoints

| Name | Width | Usage |
|------|-------|-------|
| `sm` | 640px | Mobile landscape |
| `md` | 768px | Tablets |
| `lg` | 1024px | Desktop |
| `xl` | 1280px | Large desktop |
| `2xl` | 1536px | Extra large |

### Touch Targets

- Minimum touch target: 44x44px (Apple guideline)
- Recommended: 48x48px for primary actions

---

## 10. Accessibility

### Color Contrast

| Element | Minimum Ratio |
|---------|---------------|
| Normal text | 4.5:1 |
| Large text (18px+) | 3:1 |
| UI components | 3:1 |

### Focus States

```tsx
// Visible focus ring
<button className="focus:outline-none focus:ring-2 focus:ring-primary 
                   focus:ring-offset-2 focus:ring-offset-background">
```

---

## Summary Checklist

- [ ] Use semantic color variables (`bg-card`, `text-foreground`)
- [ ] Test both dark and light themes
- [ ] Use consistent border radius (`rounded-xl`, `rounded-2xl`)
- [ ] Add hover/focus states to interactive elements
- [ ] Ensure 44px minimum touch targets
- [ ] Use mobile-first responsive design
- [ ] Follow naming conventions (PascalCase components, kebab-case files)
- [ ] Export via barrel files (`index.ts`)
- [ ] Add reduced motion support
- [ ] Maintain 4.5:1 contrast ratio for text
