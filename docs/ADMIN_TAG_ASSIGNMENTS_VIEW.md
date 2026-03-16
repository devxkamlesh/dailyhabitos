# Admin Tag Assignments View Feature

**Date**: January 23, 2026  
**Feature**: View and manage users assigned to custom tags  
**Status**: ✅ Implemented

---

## Overview

Added functionality to view all users who have been assigned a specific custom tag in the admin panel. Admins can now see who has each tag, when it was assigned, and remove assignments if needed.

---

## Features

### 1. View Assigned Users
- Click the **Users icon** (👥) on any tag card
- Opens a modal showing all users with that tag
- Displays user information:
  - Avatar/initial
  - Display name
  - Email address
  - Assignment note (if provided)
  - Assignment date
  - Expiration date (if set)

### 2. Remove Assignments
- Click the trash icon next to any user in the assignments modal
- Confirms before removing
- Instantly updates the list

### 3. Quick Assign from Assignments View
- "Assign to Another User" button at the bottom
- Seamlessly switches to the assign modal
- Maintains context of the current tag

---

## User Interface

### Tag Card Actions
Each tag card now has these action buttons:
1. **👥 Users** - View assigned users (NEW)
2. **➕ User Plus** - Assign to new user
3. **👁️ Eye** - Toggle active/inactive
4. **✏️ Edit** - Edit tag details
5. **🗑️ Trash** - Delete tag

### Assignments Modal

**Header:**
- Tag icon and name
- Close button

**Content:**
- Loading spinner while fetching
- Empty state if no assignments
- List of assigned users with:
  - User avatar/initial
  - Display name and email
  - Assignment note (if any)
  - Assignment date and expiration
  - Remove button

**Footer:**
- "Assign to Another User" button
- "Close" button

---

## API Integration

### Endpoint Used
```
GET /api/admin/tags/[id]
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "tag-id",
    "name": "Creator",
    "icon": "star",
    "color": "#6366F1",
    "assignments": [
      {
        "id": "assignment-id",
        "assigned_at": "2026-01-23T10:00:00Z",
        "expires_at": null,
        "note": "Content creator",
        "user": {
          "id": "user-id",
          "email": "user@example.com",
          "display_name": "John Doe",
          "avatar_url": null
        },
        "assigned_by_user": {
          "id": "admin-id",
          "email": "admin@example.com",
          "display_name": "Admin"
        }
      }
    ]
  }
}
```

### Remove Assignment
```
DELETE /api/admin/tags/assign
```

**Body:**
```json
{
  "user_id": "user-id",
  "tag_id": "tag-id"
}
```

---

## Implementation Details

### State Management
```typescript
const [showAssignmentsModal, setShowAssignmentsModal] = useState(false)
const [viewingAssignments, setViewingAssignments] = useState<any[]>([])
const [loadingAssignments, setLoadingAssignments] = useState(false)
```

### Key Functions

#### `viewAssignments(tag: CustomTag)`
- Opens the assignments modal
- Fetches tag details with assignments
- Handles loading and error states

#### `removeAssignment(userId: string)`
- Confirms before removing
- Calls DELETE API
- Refreshes the assignments list

---

## User Flow

### Viewing Assignments
1. Admin navigates to `/admin/tags`
2. Clicks the **Users icon** on a tag card
3. Modal opens showing all assigned users
4. Can scroll through the list
5. Can remove assignments or assign to more users

### Removing an Assignment
1. In the assignments modal
2. Click trash icon next to a user
3. Confirm the removal
4. Assignment is removed
5. List updates automatically

### Assigning More Users
1. In the assignments modal
2. Click "Assign to Another User"
3. Switches to assign modal
4. Search and assign as usual
5. Can return to view assignments

---

## Empty States

### No Assignments Yet
```
👥 (icon)
No users have this tag yet
[Assign to a user] (link)
```

### Loading State
```
⏳ (spinner)
Loading assignments...
```

---

## Related Fixes

### User Search Enhancement
Also fixed the user search functionality to search by:
- Email address
- Display name
- Username

**Before:** Only searched by email  
**After:** Searches across all user fields

**Implementation:**
```typescript
// Search in user_profile table first
const { data: matchingProfiles } = await supabase
  .from('user_profile')
  .select('user_id')
  .or(`username.ilike.%${search}%,display_name.ilike.%${search}%`)

// Then combine with email search
if (matchingUserIds.length > 0) {
  query = query.or(`email.ilike.%${search}%,id.in.(${matchingUserIds.join(',')})`)
}
```

---

## Files Modified

### Frontend
1. `src/app/(admin)/admin/tags/page.tsx`
   - Added `viewAssignments()` function
   - Added `removeAssignment()` function
   - Added assignments modal UI
   - Added Users button to tag cards
   - Fixed search results parsing

### Backend
1. `src/app/api/admin/users/route.ts`
   - Enhanced search to include username and display_name
   - Fixed search query to search across user_profile table

---

## Testing Checklist

### View Assignments
- [ ] Click Users icon on a tag
- [ ] Modal opens with loading spinner
- [ ] Assignments load and display correctly
- [ ] User information shows properly
- [ ] Assignment dates format correctly
- [ ] Notes display when present

### Remove Assignment
- [ ] Click trash icon on an assignment
- [ ] Confirmation dialog appears
- [ ] Assignment is removed on confirm
- [ ] List updates without refresh
- [ ] Cancel works properly

### Empty State
- [ ] View assignments for tag with no users
- [ ] Empty state displays correctly
- [ ] "Assign to a user" link works

### User Search
- [ ] Search by email works
- [ ] Search by display name works
- [ ] Search by username works
- [ ] Partial matches work
- [ ] Case-insensitive search works

---

## Future Enhancements

### 1. Bulk Operations
- Select multiple users
- Bulk assign/remove tags
- Export assignments list

### 2. Assignment History
- Track who assigned the tag
- Track when it was removed
- Show assignment history timeline

### 3. Tag Statistics
- Show assignment count on tag card
- Most assigned tags
- Recently assigned tags

### 4. Filters and Sorting
- Filter by assignment date
- Sort by user name/email
- Filter by expiration status

### 5. Assignment Notifications
- Notify users when tagged
- Email notification option
- In-app notification

---

## Screenshots (Conceptual)

### Tag Card with Users Button
```
┌─────────────────────────────────┐
│ ⭐ Creator                      │
│ Content creator                 │
│                                 │
│ Preview: [⭐ Creator]           │
│                                 │
│ [👥] [➕] [👁️] [✏️] [🗑️]      │
└─────────────────────────────────┘
```

### Assignments Modal
```
┌──────────────────────────────────────┐
│ ⭐ Users with "Creator" Tag      [X] │
├──────────────────────────────────────┤
│                                      │
│ ┌──────────────────────────────┐    │
│ │ [JD] John Doe                │    │
│ │      john@example.com        │    │
│ │      Note: Content creator   │    │
│ │      Assigned Jan 23, 2026   │ 🗑️ │
│ └──────────────────────────────┘    │
│                                      │
│ ┌──────────────────────────────┐    │
│ │ [AS] Alice Smith             │    │
│ │      alice@example.com       │    │
│ │      Assigned Jan 20, 2026   │ 🗑️ │
│ └──────────────────────────────┘    │
│                                      │
├──────────────────────────────────────┤
│ [Assign to Another User] [Close]    │
└──────────────────────────────────────┘
```

---

## Related Documentation

- [Admin 2FA Error Handling](./ADMIN_2FA_ERROR_HANDLING.md)
- [Admin User Search Fix](./ADMIN_USER_SEARCH_FIX.md)
- [Custom Tags System](../architecture.md#custom-tags)

---

## Summary

This feature provides admins with complete visibility into tag assignments, making it easy to:
- See who has each tag
- Understand why tags were assigned (via notes)
- Manage assignments efficiently
- Track assignment dates and expirations

The enhanced user search also makes it much easier to find and assign tags to users by searching across multiple fields.
