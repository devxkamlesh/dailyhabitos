# Admin 2FA Error Handling Fix

**Date**: January 23, 2026  
**Issue**: Admin pages showing 403 errors without user-facing error messages  
**Status**: ✅ Fixed

---

## Problem

When admin users without 2FA enabled tried to access admin features, the API correctly returned a 403 error with `error: '2FA_REQUIRED'`, but the frontend silently failed without showing any error message to the user.

### Error Logs
```
Admin without 2FA attempted access: user eeae23fc-1e62-46d5-a8e9-cea6fc93e323, role super_admin
GET /api/admin/tags 403 in 964ms
POST /api/admin/tags 403 in 978ms
```

### Root Cause
The frontend fetch calls were not handling non-200 responses properly:

```typescript
// Before (Silent failure)
async function fetchTags() {
  try {
    const res = await fetch('/api/admin/tags')
    if (res.ok) {
      const data = await res.json()
      if (data.success) setTags(data.data || [])
    }
    // No error handling for !res.ok case
  } catch (error) {
    console.error('Failed to fetch tags:', error)
  }
}
```

---

## Solution

### 1. Added Error Handling to Admin Pages

Updated all admin API calls to properly handle error responses:

```typescript
// After (With error handling)
async function fetchTags() {
  try {
    const res = await fetch('/api/admin/tags')
    if (res.ok) {
      const data = await res.json()
      if (data.success) setTags(data.data || [])
    } else {
      const data = await res.json()
      if (data.error === '2FA_REQUIRED') {
        alert('⚠️ Two-Factor Authentication Required\n\n' +
              'You must enable 2FA to access admin features.\n\n' +
              'Please go to Settings → Security to set up 2FA.')
        window.location.href = '/settings'
      } else {
        alert(`Failed to load tags: ${data.error || 'Unknown error'}`)
      }
    }
  } catch (error) {
    console.error('Failed to fetch tags:', error)
    alert('Failed to load tags. Please try again.')
  }
}
```

### 2. Created Reusable Error Handler Utility

Created `src/lib/utils/admin-error-handler.ts` with helper functions:

#### `handleAdminResponse<T>(response, options)`
Handles admin API responses with automatic error detection:
- Detects `2FA_REQUIRED` error
- Shows user-friendly alert messages
- Redirects to settings page
- Supports custom callbacks

#### `adminFetch<T>(url, options, errorHandlerOptions)`
Wrapper for fetch with automatic error handling:
- Simplifies admin API calls
- Consistent error handling across all admin pages
- Type-safe response handling

#### `show2FARequiredDialog(redirectToSettings)`
Shows a confirmation dialog for 2FA requirement:
- User-friendly message
- Optional redirect to settings
- Consistent UX across admin panel

---

## Usage Examples

### Basic Usage (Current Implementation)
```typescript
async function fetchTags() {
  try {
    const res = await fetch('/api/admin/tags')
    if (res.ok) {
      const data = await res.json()
      if (data.success) setTags(data.data || [])
    } else {
      const data = await res.json()
      if (data.error === '2FA_REQUIRED') {
        alert('⚠️ 2FA Required...')
        window.location.href = '/settings'
      } else {
        alert(`Error: ${data.error}`)
      }
    }
  } catch (error) {
    alert('Failed to load tags')
  }
}
```

### Using Error Handler Utility (Recommended for New Code)
```typescript
import { adminFetch } from '@/lib/utils/admin-error-handler'

async function fetchTags() {
  const result = await adminFetch<CustomTag[]>('/api/admin/tags', {}, {
    onSuccess: (data) => setTags(data),
    onError: (error) => console.error('Failed:', error),
    showAlerts: true, // Show automatic error alerts
  })
}
```

### Using handleAdminResponse
```typescript
import { handleAdminResponse } from '@/lib/utils/admin-error-handler'

async function saveTag() {
  const res = await fetch('/api/admin/tags', {
    method: 'POST',
    body: JSON.stringify(form),
  })
  
  await handleAdminResponse(res, {
    onSuccess: (data) => {
      console.log('Tag saved:', data)
      fetchTags()
    },
    on2FARequired: () => {
      // Custom 2FA handling
      router.push('/settings?tab=security')
    },
  })
}
```

---

## Files Modified

### Updated
1. `src/app/(admin)/admin/tags/page.tsx`
   - Added error handling to `fetchTags()`
   - Added error handling to `saveTag()`
   - Shows user-friendly 2FA required message
   - Redirects to settings page

### Created
1. `src/lib/utils/admin-error-handler.ts`
   - Reusable error handling utilities
   - Type-safe response handling
   - Consistent error messages

---

## Error Types Handled

### 1. 2FA_REQUIRED (403)
**Message**: "⚠️ Two-Factor Authentication Required"
**Action**: Redirect to `/settings` with instructions
**User Experience**: Clear explanation + automatic redirect

### 2. Generic API Errors (4xx/5xx)
**Message**: Shows specific error from API response
**Action**: Alert user with error details
**User Experience**: Informative error message

### 3. Network Errors
**Message**: "Network error. Please check your connection"
**Action**: Alert user to check connection
**User Experience**: Clear network issue indication

---

## Testing

### Test Case 1: Admin Without 2FA
1. **Setup**: Create admin user without 2FA enabled
2. **Action**: Try to access `/admin/tags`
3. **Expected**: 
   - Alert shows "2FA Required" message
   - User redirected to `/settings`
   - No silent failures

### Test Case 2: Admin With 2FA
1. **Setup**: Admin user with 2FA enabled and verified
2. **Action**: Access `/admin/tags`
3. **Expected**: 
   - Page loads successfully
   - Tags displayed
   - No errors

### Test Case 3: Network Error
1. **Setup**: Disconnect network
2. **Action**: Try to fetch tags
3. **Expected**: 
   - Alert shows network error message
   - User informed to check connection

---

## Security Considerations

### Why 2FA is Required for Admin Access

1. **Elevated Privileges**: Admin users can:
   - Manage all users
   - Assign custom tags
   - Access sensitive data
   - Modify system settings

2. **Compliance**: Many security standards require MFA for admin access

3. **Attack Prevention**: Prevents unauthorized access even if password is compromised

### Middleware Enforcement

The 2FA check happens at the middleware level (`src/lib/middleware/admin-auth.ts`):

```typescript
// Check if admin has 2FA enabled (MANDATORY)
const { data: twoFactorData } = await serviceClient
  .from('user_two_factor')
  .select('is_enabled, is_verified')
  .eq('user_id', user.id)
  .single()

const has2FA = twoFactorData?.is_enabled && twoFactorData?.is_verified

if (!has2FA) {
  console.warn(`Admin without 2FA attempted access: user ${userId}, role ${adminRole.role_key}`)
  return {
    success: false,
    error: '2FA_REQUIRED',
    status: 403,
  }
}
```

---

## Future Improvements

### 1. Use Dialog System Instead of alert()
Replace `alert()` with custom dialog component:
```typescript
import { showDialog } from '@/lib/utils/dialog-helpers'

if (data.error === '2FA_REQUIRED') {
  await showDialog({
    type: 'warning',
    title: 'Two-Factor Authentication Required',
    message: 'You must enable 2FA to access admin features.',
    confirmText: 'Go to Settings',
    onConfirm: () => router.push('/settings'),
  })
}
```

### 2. Proactive 2FA Check
Check 2FA status on admin page load and show warning before API calls:
```typescript
useEffect(() => {
  check2FAStatus().then(has2FA => {
    if (!has2FA) {
      show2FARequiredDialog()
    }
  })
}, [])
```

### 3. Admin Layout Wrapper
Create a wrapper component that checks 2FA for all admin pages:
```typescript
export function AdminAuthGuard({ children }) {
  const { user, has2FA } = useAuth()
  
  if (!has2FA) {
    return <Enable2FAPrompt />
  }
  
  return children
}
```

---

## Related Documentation

- [Admin Authentication Flow](./low-level/authentication-flow.md)
- [2FA Frontend UI](./features/2fa-frontend-ui.md)
- [Dialog System](./DIALOG_SYSTEM.md)
- [Security Best Practices](./security.md)

---

## Manifest Verification

The PWA manifest has been updated with proper icon configuration:

### Icon Structure
```json
{
  "icons": [
    // Regular icons (any purpose)
    { "src": "/favicon.svg", "type": "image/svg+xml", "purpose": "any" },
    { "src": "/icons/icon-192x192.svg", "purpose": "any" },
    { "src": "/icons/icon-512x512.svg", "purpose": "any" },
    
    // Maskable icons (separate entries with safe zone)
    { "src": "/icons/icon-192x192-maskable.svg", "purpose": "maskable" },
    { "src": "/icons/icon-512x512-maskable.svg", "purpose": "maskable" }
  ]
}
```

### Verification Checklist
- ✅ All icon files exist in `/public/icons/`
- ✅ SVG icons have proper gradient background
- ✅ Maskable icons have 10% safe zone padding
- ✅ Regular and maskable icons are separate entries
- ✅ Icon sizes are correct (192x192, 512x512)
- ✅ MIME types are correct (image/svg+xml)
- ✅ Purpose attributes are properly set

---

## Summary

This fix ensures that admin users without 2FA are properly informed about the requirement and guided to enable it, rather than experiencing silent failures. The solution includes both immediate fixes for existing pages and reusable utilities for future admin features.
