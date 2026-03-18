# Admin User Search Fix

**Date**: January 23, 2026  
**Issue**: User search in admin tags page not showing results when searching by email  
**Status**: ✅ Fixed

---

## Problem

When searching for users in the admin tags assignment modal (`/admin/tags`), the search was not returning results even when typing valid email addresses or usernames.

### Root Causes

1. **Limited Search Scope**: The API only searched the `email` field in the `user` table
2. **Missing Profile Search**: Did not search `username` or `display_name` in `user_profile` table
3. **Response Format Mismatch**: Frontend expected `data.data` but was accessing `data` directly

---

## Solution

### 1. Enhanced Search Query

Updated `/api/admin/users` to search across multiple fields:
- Email (user table)
- Username (user_profile table)
- Display name (user_profile table)

**Implementation**:
```typescript
// Apply search filter - search in email, username, and display_name
if (search) {
  // First, get matching profile IDs
  const { data: matchingProfiles } = await supabase
    .from('user_profile')
    .select('user_id')
    .or(`username.ilike.%${search}%,display_name.ilike.%${search}%`)
  
  const matchingUserIds = matchingProfiles?.map(p => p.user_id) || []
  
  // Then filter users by email OR matching profile user_ids
  if (matchingUserIds.length > 0) {
    query = query.or(`email.ilike.%${search}%,id.in.(${matchingUserIds.join(',')})`)
  } else {
    query = query.ilike('email', `%${search}%`)
  }
}
```

### 2. Fixed Response Parsing

Updated tags page to correctly parse nested response:

**Before**:
```typescript
const data = await res.json()
if (data.success) setSearchResults(data.data || [])
```

**After**:
```typescript
const data = await res.json()
if (data.success) {
  // API returns { success: true, data: { data: [...], total, page, ... } }
  setSearchResults(data.data?.data || [])
}
```

### 3. Updated Query Parameter

Changed from `limit=10` to `pageSize=10` to match API expectations:

**Before**: `/api/admin/users?search=${query}&limit=10`  
**After**: `/api/admin/users?search=${query}&pageSize=10`

---

## Search Behavior

### Search Fields (Case-Insensitive)
1. **Email**: `user.email` (e.g., "john@example.com")
2. **Username**: `user_profile.username` (e.g., "@johndoe")
3. **Display Name**: `user_profile.display_name` (e.g., "John Doe")

### Search Examples

| Search Query | Matches |
|-------------|---------|
| "john" | Email: john@example.com<br>Username: @johndoe<br>Name: John Smith |
| "@user" | Username: @username123 |
| "example.com" | Email: any@example.com |
| "Smith" | Display Name: John Smith |

### Search Logic
- Uses `ILIKE` for case-insensitive partial matching
- Searches all three fields simultaneously
- Returns users matching ANY of the fields (OR logic)
- Minimum 2 characters required to trigger search

---

## Files Modified

### 1. `/src/app/api/admin/users/route.ts`
**Changes**:
- Added search across `user_profile` table
- Implemented two-step query (profiles first, then users)
- Combined email and profile matches with OR logic

### 2. `/src/app/(admin)/admin/tags/page.tsx`
**Changes**:
- Fixed response parsing to access nested `data.data`
- Changed query parameter from `limit` to `pageSize`
- Added comment explaining response structure

---

## Testing

### Test Case 1: Search by Email
1. **Input**: "test@example.com"
2. **Expected**: Returns user with that email
3. **Result**: ✅ Works

### Test Case 2: Search by Username
1. **Input**: "@testuser"
2. **Expected**: Returns user with username containing "testuser"
3. **Result**: ✅ Works

### Test Case 3: Search by Display Name
1. **Input**: "John"
2. **Expected**: Returns all users with "John" in display name
3. **Result**: ✅ Works

### Test Case 4: Partial Match
1. **Input**: "test"
2. **Expected**: Returns users with "test" in email, username, or name
3. **Result**: ✅ Works

### Test Case 5: No Results
1. **Input**: "nonexistent"
2. **Expected**: Returns empty array
3. **Result**: ✅ Works (no errors)

---

## Performance Considerations

### Query Optimization

The current implementation uses two queries:
1. Search `user_profile` for matching usernames/display names
2. Search `user` table with email OR matching user IDs

**Pros**:
- Simple to implement
- Works with Supabase's query builder
- Handles OR logic across tables

**Cons**:
- Two database queries instead of one
- Could be slow with large datasets

### Future Optimization

For better performance with large user bases, consider:

1. **Full-Text Search**:
```sql
CREATE INDEX user_search_idx ON user USING gin(to_tsvector('english', email));
CREATE INDEX profile_search_idx ON user_profile USING gin(
  to_tsvector('english', coalesce(username, '') || ' ' || coalesce(display_name, ''))
);
```

2. **Materialized View**:
```sql
CREATE MATERIALIZED VIEW user_search_view AS
SELECT 
  u.id,
  u.email,
  p.username,
  p.display_name,
  u.email || ' ' || coalesce(p.username, '') || ' ' || coalesce(p.display_name, '') as search_text
FROM user u
LEFT JOIN user_profile p ON u.id = p.user_id;

CREATE INDEX user_search_view_idx ON user_search_view USING gin(to_tsvector('english', search_text));
```

3. **Database Function**:
```sql
CREATE OR REPLACE FUNCTION search_users(search_query TEXT)
RETURNS TABLE (
  id UUID,
  email TEXT,
  username TEXT,
  display_name TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT u.id, u.email, p.username, p.display_name
  FROM user u
  LEFT JOIN user_profile p ON u.id = p.us