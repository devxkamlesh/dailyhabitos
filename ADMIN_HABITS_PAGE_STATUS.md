# Admin Habits Page - Status & Implementation Guide
**Date:** January 23, 2026  
**Status:** ⚠️ READ-ONLY MODE

---

## 📊 Current Status

The `/admin/habits` page is currently in **READ-ONLY MODE** because the required API endpoints for write operations don't exist yet.

### ✅ What Works

- **View Templates** - Can fetch and display all habit templates
- **Search** - Filter templates by name
- **Category Filter** - Filter by category
- **Icon Display** - Lucide icons render properly with colors
- **UI/UX** - Full admin interface with modals and forms

### ❌ What Doesn't Work (Yet)

- **Create Template** - No POST endpoint
- **Edit Template** - No PATCH endpoint
- **Delete Template** - No DELETE endpoint
- **Toggle Active** - No PATCH endpoint

---

## 🔧 Missing API Endpoints

### 1. Create Template
**Endpoint:** `POST /api/templates`

**Request Body:**
```json
{
  "name": "Morning Meditation",
  "description": "Start your day with mindfulness",
  "category": "mindfulness",
  "icon": "sun",
  "color": "#f59e0b",
  "frequency": "daily",
  "default_target": 1,
  "is_featured": false,
  "is_active": true
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "Morning Meditation",
    ...
  }
}
```

---

### 2. Update Template
**Endpoint:** `PATCH /api/templates/[id]`

**Request Body:**
```json
{
  "name": "Updated Name",
  "is_active": false,
  // ... any fields to update
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "Updated Name",
    ...
  }
}
```

---

### 3. Delete Template
**Endpoint:** `DELETE /api/templates/[id]`

**Response:**
```json
{
  "success": true,
  "message": "Template deleted successfully"
}
```

---

## 📝 Implementation Steps

### Step 1: Create API Route File
Create: `src/app/api/templates/[id]/route.ts`

### Step 2: Implement PATCH Handler
```typescript
export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = await createClient()
  
  // Check admin auth
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  
  // Get request body
  const body = await request.json()
  
  // Update template
  const { data, error } = await supabase
    .from('habit_template')
    .update(body)
    .eq('id', params.id)
    .select()
    .single()
  
  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
  
  return NextResponse.json({ success: true, data })
}
```

### Step 3: Implement DELETE Handler
```typescript
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = await createClient()
  
  // Check admin auth
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  
  // Delete template
  const { error } = await supabase
    .from('habit_template')
    .delete()
    .eq('id', params.id)
  
  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
  
  return NextResponse.json({ success: true, message: 'Template deleted' })
}
```

### Step 4: Update POST Handler
Update: `src/app/api/templates/route.ts`

Add POST handler:
```typescript
export async function POST(request: Request) {
  const supabase = await createClient()
  
  // Check admin auth
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  
  // Get request body
  const body = await request.json()
  
  // Create template
  const { data, error } = await supabase
    .from('habit_template')
    .insert({
      ...body,
      is_official: true,
      usage_count: 0
    })
    .select()
    .single()
  
  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
  
  return NextResponse.json({ success: true, data })
}
```

### Step 5: Enable Frontend Functions
In `src/app/(admin)/admin/habits/page.tsx`:

1. Remove the alert() calls
2. Uncomment the API call code blocks
3. Remove the warning banner
4. Test all operations

---

## 🎨 Icon System

### How Icons Work

**Database Storage:**
- Icons are stored as Lucide icon names (strings)
- Examples: "coffee", "pill", "dumbbell", "heart"

**Frontend Rendering:**
```typescript
// Helper function converts name to component
function getIconComponent(iconName: string) {
  // "pen-tool" → "PenTool"
  const pascalCase = iconName
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join('')
  
  return (LucideIcons as any)[pascalCase] || LucideIcons.Target
}

// Usage
const IconComponent = getIconComponent(template.icon)
<IconComponent className="h-6 w-6" />
```

### Supported Icons

All Lucide React icons are supported. Popular ones:
- **Health:** heart, activity, thermometer, pill
- **Fitness:** dumbbell, bike, run, footprints
- **Food:** coffee, apple, utensils, droplets
- **Productivity:** target, check-circle, calendar, clock
- **Mindfulness:** sun, moon, cloud, flower
- **Learning:** book, graduation-cap, pen-tool, lightbulb
- **Social:** users, message-circle, phone, mail

Full list: https://lucide.dev/icons/

---

## 🔒 Security Considerations

### Admin Authentication
All write endpoints should:
1. Check if user is authenticated
2. Verify user has admin role
3. Use service client for database operations

```typescript
// Check admin role
const { data: profile } = await supabase
  .from('user_profile')
  .select('role')
  .eq('user_id', user.id)
  .single()

if (profile?.role !== 'admin') {
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
}
```

### Input Validation
Validate all input fields:
- Name: required, max 100 chars
- Icon: valid Lucide icon name
- Color: valid hex color
- Category: one of allowed categories
- Frequency: one of allowed frequencies

---

## 📊 Database Schema

### habit_template Table

```sql
CREATE TABLE habit_template (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  category VARCHAR(50) NOT NULL,
  icon VARCHAR(50) NOT NULL,
  color VARCHAR(7) NOT NULL,
  frequency VARCHAR(20) NOT NULL,
  default_target INTEGER DEFAULT 1,
  is_featured BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  is_official BOOLEAN DEFAULT false,
  usage_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

---

## ✅ Testing Checklist

Once API endpoints are implemented:

- [ ] Create new template
- [ ] Edit existing template
- [ ] Toggle template active/inactive
- [ ] Delete template
- [ ] Search templates
- [ ] Filter by category
- [ ] Icon displays correctly
- [ ] Color displays correctly
- [ ] Form validation works
- [ ] Error handling works
- [ ] Success messages show
- [ ] List refreshes after operations

---

## 🐛 Known Issues

### Current Issues
1. ✅ Icons not displaying - **FIXED** (now using Lucide components)
2. ✅ 404 API errors - **FIXED** (disabled write operations)
3. ⚠️ Write operations disabled - **PENDING** (need API endpoints)

### Future Improvements
- Add bulk operations (activate/deactivate multiple)
- Add template duplication
- Add template preview
- Add usage statistics
- Add template categories management
- Add icon picker UI
- Add color picker with presets

---

## 📚 Related Files

**Frontend:**
- `src/app/(admin)/admin/habits/page.tsx` - Main page
- `src/components/admin/AdminSidebar.tsx` - Navigation

**Backend:**
- `src/app/api/templates/route.ts` - GET endpoint (exists)
- `src/app/api/templates/[id]/route.ts` - PATCH/DELETE (needs creation)

**Database:**
- `supabase/migrations-v3/` - Database schema

---

## 🎯 Priority

**High Priority:**
- Implement PATCH /api/templates/[id] (for toggle and edit)
- Implement DELETE /api/templates/[id] (for delete)

**Medium Priority:**
- Implement POST /api/templates (for create)
- Add admin role verification

**Low Priority:**
- Add bulk operations
- Add template preview
- Add usage analytics

---

**Last Updated:** January 23, 2026  
**Status:** Awaiting API implementation
