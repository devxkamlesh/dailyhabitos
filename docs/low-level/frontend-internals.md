# Frontend Internals

**Author:** Kiro (automated)  
**Date:** 2026-01-19  
**Purpose:** Low-level documentation of frontend architecture, route groups, component patterns, state management, and rendering lifecycle

---

## Table of Contents

1. [Route Groups Behavior](#route-groups-behavior)
2. [Server vs Client Components](#server-vs-client-components)
3. [State Management Design](#state-management-design)
4. [API Client Layer](#api-client-layer)
5. [Form Validation Flow](#form-validation-flow)
6. [Error Boundaries](#error-boundaries)
7. [Authentication State Flow](#authentication-state-flow)
8. [Rendering Lifecycle](#rendering-lifecycle)

---

## Route Groups Behavior

### Next.js Route Groups

**Location:** `src/app/`

Route groups organize routes without affecting URL structure. They use parentheses `(group)`.

**Structure:**
```
src/app/
├── (marketing)/          → Public pages (/, /about, /pricing)
│   ├── layout.tsx        → Marketing layout (header, footer)
│   ├── page.tsx          → Home page
│   ├── about/page.tsx
│   └── pricing/page.tsx
├── (auth)/               → Auth pages (/login, /signup)
│   ├── layout.tsx        → Auth layout (centered, minimal)
│   ├── login/page.tsx
│   └── signup/page.tsx
├── (app)/                → Protected app pages (/dashboard, /habits)
│   ├── layout.tsx        → App layout (sidebar, header)
│   ├── dashboard/page.tsx
│   └── habits/page.tsx
└── (admin)/              → Admin pages (/admin/*)
    ├── layout.tsx        → Admin layout (admin sidebar)
    └── admin/page.tsx
```

**URL Mapping:**
- `(marketing)/page.tsx` → `/`
- `(marketing)/about/page.tsx` → `/about`
- `(auth)/login/page.tsx` → `/login`
- `(app)/dashboard/page.tsx` → `/dashboard`
- `(admin)/admin/page.tsx` → `/admin`

**Layout Inheritance:**
```
Root Layout (app/layout.tsx)
  ├── Marketing Layout ((marketing)/layout.tsx)
  │   └── Home Page (page.tsx)
  ├── Auth Layout ((auth)/layout.tsx)
  │   └── Login Page (login/page.tsx)
  ├── App Layout ((app)/layout.tsx)
  │   └── Dashboard Page (dashboard/page.tsx)
  └── Admin Layout ((admin)/layout.tsx)
      └── Admin Page (admin/page.tsx)
```

### Layout Behavior

**File:** `src/app/(app)/layout.tsx`

```typescript
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen">
      {/* Sidebar - persists across navigation */}
      <Sidebar />
      
      <div className="flex-1 overflow-auto">
        {/* Header - persists across navigation */}
        <Header />
        
        {/* Page content - re-renders on navigation */}
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
```

**Key Behavior:**
- Layouts persist across navigation within the same group
- Only `{children}` re-renders when navigating between pages
- Sidebar and Header remain mounted (no re-render)

---

## Server vs Client Components

### Default: Server Components

**All components are Server Components by default** unless marked with `'use client'`.

**Server Component Example:**
```typescript
// src/app/(app)/dashboard/page.tsx
// No 'use client' directive = Server Component

export default async function DashboardPage() {
  // Can directly query database
  const supabase = createServerClient()
  const { data: habits } = await supabase
    .from('habit')
    .select('*')
  
  return <DashboardView habits={habits} />
}
```

**Benefits:**
- Direct database access
- No JavaScript sent to client
- SEO-friendly
- Faster initial load

### Client Components

**Marked with `'use client'` directive:**

```typescript
// src/components/features/habits/HabitCard.tsx
'use client'

import { useState } from 'react'

export function HabitCard({ habit }: { habit: Habit }) {
  const [completed, setCompleted] = useState(habit.completed)
  
  const handleToggle = async () => {
    const result = await api.habits.toggle(habit.id)
    if (result.success) {
      setCompleted(result.data.completed)
    }
  }
  
  return (
    <div onClick={handleToggle}>
      {/* Interactive UI */}
    </div>
  )
}
```

**When to use Client Components:**
- Need React hooks (`useState`, `useEffect`, etc.)
- Event handlers (`onClick`, `onChange`, etc.)
- Browser APIs (`localStorage`, `window`, etc.)
- Third-party libraries that use hooks

### Composition Pattern

**Server Component wraps Client Component:**

```typescript
// Server Component (page.tsx)
export default async function HabitsPage() {
  const habits = await fetchHabits()
  
  return (
    <div>
      <h1>Habits</h1>
      {/* Pass data to Client Component */}
      <HabitList habits={habits} />
    </div>
  )
}

// Client Component (HabitList.tsx)
'use client'
export function HabitList({ habits }: { habits: Habit[] }) {
  const [filter, setFilter] = useState('all')
  // Interactive logic
}
```

---

## State Management Design

### Global State: React Context

**File:** `src/components/providers/AuthProvider.tsx`

**Pattern:** Context + Provider

```typescript
'use client'

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  
  const supabase = createClient()
  
  // Initialize auth state
  useEffect(() => {
    const initAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      setSession(session)
      setUser(transformUser(session?.user ?? null))
      setLoading(false)
    }
    
    initAuth()
    
    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, newSession) => {
        setSession(newSession)
        setUser(transformUser(newSession?.user ?? null))
      }
    )
    
    return () => subscription.unsubscribe()
  }, [])
  
  return (
    <AuthContext.Provider value={{ user, session, loading, ... }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
```

**Usage:**
```typescript
'use client'
import { useAuth } from '@/components/providers/AuthProvider'

export function ProfileButton() {
  const { user, signOut } = useAuth()
  
  return (
    <button onClick={signOut}>
      {user?.fullName}
    </button>
  )
}
```

### UI State: Zustand Store

**File:** `src/lib/stores/ui-store.ts`

**Pattern:** Zustand (lightweight state management)

```typescript
'use client'

import { create } from 'zustand'

interface UIState {
  sidebarOpen: boolean
  theme: 'light' | 'dark' | 'system'
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
  setTheme: (theme: 'light' | 'dark' | 'system') => void
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  theme: 'system',
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setTheme: (theme) => set({ theme }),
}))
```

**Usage:**
```typescript
'use client'
import { useUIStore } from '@/lib/stores/ui-store'

export function Sidebar() {
  const { sidebarOpen, toggleSidebar } = useUIStore()
  
  return (
    <aside className={sidebarOpen ? 'open' : 'closed'}>
      <button onClick={toggleSidebar}>Toggle</button>
    </aside>
  )
}
```

### Local State: useState

**For component-specific state:**

```typescript
'use client'

export function HabitForm() {
  const [name, setName] = useState('')
  const [category, setCategory] = useState('general')
  const [loading, setLoading] = useState(false)
  
  const handleSubmit = async () => {
    setLoading(true)
    await api.habits.create({ name, category })
    setLoading(false)
  }
  
  return (
    <form onSubmit={handleSubmit}>
      <input value={name} onChange={(e) => setName(e.target.value)} />
      {/* ... */}
    </form>
  )
}
```

---

## API Client Layer

### Centralized API Client

**File:** `src/lib/api/client.ts`

**Purpose:** Single source of truth for all API calls. Components never call `fetch` directly.

**Pattern:**
```typescript
const API_BASE = '/api'

async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })
    
    const data = await response.json()
    
    if (!response.ok) {
      return {
        success: false,
        error: data.error || `Request failed with status ${response.status}`,
      }
    }
    
    return data
  } catch (error) {
    console.error('API request failed:', error)
    return {
      success: false,
      error: 'Network error. Please try again.',
    }
  }
}

export const api = {
  habits: {
    async getAll(): Promise<ApiResponse<HabitResponse[]>> {
      return fetchApi<HabitResponse[]>('/habits')
    },
    
    async create(data: CreateHabitRequest): Promise<ApiResponse<HabitResponse>> {
      return fetchApi<HabitResponse>('/habits', {
        method: 'POST',
        body: JSON.stringify(data),
      })
    },
    
    async toggle(id: string): Promise<ApiResponse<{ completed: boolean }>> {
      return fetchApi(`/habits/${id}/toggle`, { method: 'POST' })
    },
  },
  
  auth: {
    async login(email: string, password: string) {
      return fetchApi('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
    },
  },
  
  // ... other endpoints
}
```

**Usage in Components:**
```typescript
'use client'
import { api } from '@/lib/api/client'

export function HabitList() {
  const [habits, setHabits] = useState<Habit[]>([])
  
  useEffect(() => {
    const fetchHabits = async () => {
      const result = await api.habits.getAll()
      if (result.success) {
        setHabits(result.data)
      }
    }
    fetchHabits()
  }, [])
  
  return <div>{/* Render habits */}</div>
}
```

**Benefits:**
- Type-safe API calls
- Centralized error handling
- Easy to mock for testing
- Single place to add auth headers

---

## Form Validation Flow

### Client-Side Validation

**Pattern:** Validate before API call

```typescript
'use client'

export function CreateHabitForm() {
  const [name, setName] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  
  const validate = () => {
    const newErrors: Record<string, string> = {}
    
    if (!name.trim()) {
      newErrors.name = 'Name is required'
    } else if (name.length < 3) {
      newErrors.name = 'Name must be at least 3 characters'
    } else if (name.length > 100) {
      newErrors.name = 'Name must be less than 100 characters'
    }
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validate()) return
    
    const result = await api.habits.create({ name })
    
    if (!result.success) {
      setErrors({ submit: result.error })
    }
  }
  
  return (
    <form onSubmit={handleSubmit}>
      <input 
        value={name} 
        onChange={(e) => setName(e.target.value)}
        onBlur={validate}
      />
      {errors.name && <span className="error">{errors.name}</span>}
      {errors.submit && <span className="error">{errors.submit}</span>}
      <button type="submit">Create</button>
    </form>
  )
}
```

### Server-Side Validation

**File:** `src/app/api/habits/route.ts`

```typescript
export async function POST(request: NextRequest) {
  const body = await request.json()
  
  // Validate
  if (!body.name || body.name.length < 3) {
    return NextResponse.json(
      { success: false, error: 'Name must be at least 3 characters' },
      { status: 400 }
    )
  }
  
  // Process
  const result = await habitService.create(user.id, body)
  return NextResponse.json(result)
}
```

---

## Error Boundaries

### React Error Boundary

**File:** `src/components/shared/ErrorBoundary.tsx`

```typescript
'use client'

import { Component, ReactNode } from 'react'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }
  
  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }
  
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo)
  }
  
  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="error-container">
          <h2>Something went wrong</h2>
          <p>{this.state.error?.message}</p>
          <button onClick={() => this.setState({ hasError: false, error: null })}>
            Try again
          </button>
        </div>
      )
    }
    
    return this.props.children
  }
}
```

**Usage:**
```typescript
// src/app/(app)/layout.tsx
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary>
      <Sidebar />
      <main>{children}</main>
    </ErrorBoundary>
  )
}
```

### Next.js Error Page

**File:** `src/app/error.tsx`

```typescript
'use client'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div>
      <h2>Something went wrong!</h2>
      <p>{error.message}</p>
      <button onClick={reset}>Try again</button>
    </div>
  )
}
```

---

## Authentication State Flow

### Initial Load

```
1. App loads
   ↓
2. AuthProvider mounts
   ↓
3. getSession() called
   ↓
4. Session retrieved from cookie
   ↓
5. User state set
   ↓
6. loading = false
   ↓
7. App renders
```

### Login Flow

```
1. User submits login form
   ↓
2. api.auth.login(email, password)
   ↓
3. POST /api/auth/login
   ↓
4. Supabase signInWithPassword()
   ↓
5. Session cookie set
   ↓
6. onAuthStateChange fires
   ↓
7. AuthProvider updates user state
   ↓
8. App re-renders with authenticated user
```

### Logout Flow

```
1. User clicks logout
   ↓
2. signOut() called
   ↓
3. Supabase auth.signOut()
   ↓
4. Session cookie cleared
   ↓
5. onAuthStateChange fires
   ↓
6. AuthProvider sets user = null
   ↓
7. Middleware redirects to /login
```

### Session Refresh

```
1. Session expires (1 hour)
   ↓
2. Next request to API
   ↓
3. Middleware calls getSession()
   ↓
4. Supabase auto-refreshes using refresh token
   ↓
5. New session cookie set
   ↓
6. Request proceeds
```

---

## Rendering Lifecycle

### Server Component Lifecycle

```
1. Request received
   ↓
2. Server Component executes
   ↓
3. Data fetched (await)
   ↓
4. Component rendered to HTML
   ↓
5. HTML sent to client
   ↓
6. Client hydrates (if Client Components present)
```

### Client Component Lifecycle

```
1. Component mounts
   ↓
2. useEffect runs
   ↓
3. State updates trigger re-renders
   ↓
4. Component unmounts (cleanup)
```

### Navigation Lifecycle

```
1. User clicks link
   ↓
2. Next.js intercepts navigation
   ↓
3. Fetch new page data (Server Component)
   ↓
4. Layout persists (no re-render)
   ↓
5. Page content swaps
   ↓
6. Client Components re-mount
```

### Loading States

**File:** `src/app/(app)/dashboard/loading.tsx`

```typescript
export default function Loading() {
  return <LoadingSpinner />
}
```

**Behavior:**
- Shown while Server Component is fetching data
- Automatically replaced when data is ready
- Prevents layout shift

---

## Summary

This document covers frontend architecture:
- Route groups organize pages without affecting URLs
- Server Components are default, Client Components use `'use client'`
- State management uses Context (global), Zustand (UI), useState (local)
- API client centralizes all API calls with type safety
- Form validation happens client-side and server-side
- Error boundaries catch React errors
- Auth state flows through Context Provider
- Rendering lifecycle differs for Server vs Client Components

For backend internals, see `backend-internals.md`.
For authentication flow details, see `authentication-flow.md`.
