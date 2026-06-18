# Admin Users Search Fix - Testing Guide

**Date**: January 23, 2026  
**Modified File**: `src/app/api/admin/users/route.ts`  
**Issue**: Search only worked for email, not username or display_name  
**Status**: ✅ Fixed + Tests Added

---

## Problem

The admin users endpoint (`GET /api/admin/users`) only searched the `email` field when a search query was provided. Searching for usernames or display names returned no results, even when matching users existed.

### Original Code
```typescript
// Apply search filter
if (search) {
  query = query.or(`email.ilike.%${search}%`)
}
```

This only searched the `user` table's `email` column, ignoring the `user_profile` table where `username` and `display_name` are stored.

---

## Solution

The fix implements a two-step search process:

1. **Query user_profile table** for matching usernames or display names
2. **Combine results** with email search using OR logic

### New Code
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

### How It Works

1. **Profile Search**: Queries `user_profile` table for usernames/display names matching the search term
2. **Extract User IDs**: Gets the `user_id` values from matching profiles
3. **Combined Filter**: Filters users where:
   - Email matches the search term, OR
   - User ID is in the list of matching profile IDs
4. **Fallback**: If no profiles match, falls back to email-only search

---

## Postman Tests Added

I've added a new **Admin API** section to the Postman collection with 10 comprehensive tests:

### 1. Get All Users (No Filters)
- Tests basic endpoint functionality
- Verifies pagination structure
- Checks required fields in response

### 2. Search Users by Email
- Tests email search (original functionality)
- Verifies case-insensitive matching
- Confirms filtered results

### 3. Search Users by Username ⭐ NEW
- **CRITICAL FIX TEST**: Verifies username search now works
- Tests multi-table search integration
- Confirms case-insensitive matching

### 4. Search Users by Display Name ⭐ NEW
- **CRITICAL FIX TEST**: Verifies display_name search now works
- Tests user_profile table querying
- Confirms OR logic with email search

### 5. Search with No Results
- Tests empty result handling
- Verifies fallback to email-only search
- Confirms proper empty array response

### 6. Filter by Plan (Free)
- Tests subscription plan filtering
- Verifies client-side filtering works

### 7. Filter by Status (Active)
- Tests ban status filtering
- Verifies is_banned field filtering

### 8. Combined Search and Filters
- Tests multiple filters together
- Verifies search + status filter combination
- Confirms all filters apply correctly

### 9. Pagination Test (Page 2)
- Tests pagination with custom page size
- Verifies pagination metadata
- Confirms correct page of results

### 10. Unauthorized Access (No Auth)
- Tests authentication requirement
- Verifies 401 error for unauthenticated requests

---

## Running the Tests

### Prerequisites

1. **API Server Running**: Ensure the Next.js dev server is running
   ```bash
   cd dailyhabitos
   npm run dev
   ```

2. **Admin User**: You need an admin user account with 2FA enabled
   - Create admin user or use existing
   - Enable 2FA in Settings → Security
   - Get authentication token

3. **Postman Setup**:
   - Import the collection: `dailyhabitos/.postman.json`
   - Set environment variables:
     - `base_url`: `http://localhost:3000`
     - `auth_token`: Your admin user's JWT token

### Getting Your Auth Token

1. **Login to the app** as an admin user
2. **Open browser DevTools** (F12)
3. **Go to Application tab** → Cookies
4. **Copy the value** of the `sb-access-token` cookie
5. **Set in Postman**: Environment → `auth_token` variable

### Running Tests

#### Option 1: Run Entire Admin API Folder
1. Open Postman
2. Navigate to **Admin API** folder
3. Click **Run** button
4. Select all tests
5. Click **Run Admin API**

#### Option 2: Run Individual Tests
1. Open Postman
2. Navigate to **Admin API** folder
3. Click on individual test
4. Click **Send**
5. View test results in **Test Results** tab

#### Option 3: Run via Newman (CLI)
```bash
npm install -g newman
newman run dailyhabitos/.postman.json \
  --folder "Admin API" \
  --env-var "base_url=http://localhost:3000" \
  --env-var "auth_token=YOUR_TOKEN_HERE"
```

---

## Expected Results

### All Tests Should Pass ✅

**Search Tests:**
- Email search: Returns users with matching emails
- Username search: Returns users with matching usernames (NEW)
- Display name search: Returns users with matching display names (NEW)
- No results: Returns empty array gracefully

**Filter Tests:**
- Plan filter: Returns only users with specified plan
- Status filter: Returns only active/banned users
- Combined: All filters work together

**Pagination Tests:**
- Correct page returned
- Metadata accurate (page, pageSize, total, totalPages)

**Security Tests:**
- Unauthorized access returns 401

### Performance Expectations

- Response time: < 2000ms for user list
- Search queries: < 1500ms
- Pagination: < 2000ms

---

## Test Data Requirements

For comprehensive testing, ensure your database has:

1. **Users with various emails**: test@example.com, admin@example.com, etc.
2. **Users with usernames**: testuser, adminuser, etc.
3. **Users with display names**: Test User, Admin User, etc.
4. **Users with different plans**: free, pro, premium
5. **Some banned users**: For status filter testing
6. **At least 20+ users**: For pagination testing

---

## Troubleshooting

### Test Failures

**401 Unauthorized**
- Check that `auth_token` is set correctly
- Verify token hasn't expired (tokens expire after 1 hour)
- Ensure user has admin role

**403 Forbidden**
- Verify user has admin or super_admin role
- Check that 2FA is enabled and verified
- Review admin role assignment in database

**Empty Results for Username/Display Name Search**
- Verify users have usernames/display names set
- Check that search term matches existing data
- Ensure user_profile records exist

**Slow Response Times**
- Check database connection
- Verify indexes on user_profile table
- Monitor database query performance

### Database Verification

Check if users have profiles:
```sql
SELECT 
  u.email,
  p.username,
  p.display_name
FROM "user" u
LEFT JOIN user_profile p ON u.id = p.user_id
LIMIT 10;
```

Check for users without profiles:
```sql
SELECT u.id, u.email
FROM "user" u
LEFT JOIN user_profile p ON u.id = p.user_id
WHERE p.user_id IS NULL;
```

---

## API Documentation

### Endpoint
```
GET /api/admin/users
```

### Query Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `search` | string | - | Search term for email, username, or display_name |
| `page` | number | 1 | Page number (1-indexed) |
| `pageSize` | number | 20 | Number of results per page |
| `plan` | string | - | Filter by subscription plan (free, pro, premium) |
| `status` | string | - | Filter by status (active, banned) |

### Response Structure

```json
{
  "success": true,
  "data": {
    "data": [
      {
        "id": "uuid",
        "email": "user@example.com",
        "username": "username",
        "display_name": "Display Name",
        "avatar_url": "https://...",
        "plan": "free",
        "is_banned": false,
        "ban_type": null,
        "ban_reason": null,
        "banned_at": null,
        "banned_until": null,
        "created_at": "2026-01-23T...",
        "habits_count": 5
      }
    ],
    "total": 100,
    "page": 1,
    "pageSize": 20,
    "totalPages": 5
  }
}
```

### Error Responses

**401 Unauthorized**
```json
{
  "success": false,
  "error": "Unauthorized"
}
```

**403 Forbidden**
```json
{
  "success": false,
  "error": "Forbidden"
}
```

**500 Internal Server Error**
```json
{
  "success": false,
  "error": "Failed to fetch users"
}
```

---

## Performance Considerations

### Query Optimization

The fix adds an additional query to the user_profile table, but this is necessary for cross-table search functionality.

**Query Sequence:**
1. Query user_profile for matching usernames/display names (~50-100ms)
2. Query user table with combined filters (~100-200ms)
3. Query user_subscription for plan data (~50-100ms)
4. Query habit table for habit counts (~100-200ms)

**Total**: ~300-600ms for typical queries

### Optimization Opportunities

1. **Add indexes** on user_profile (username, display_name)
   ```sql
   CREATE INDEX idx_user_profile_username ON user_profile(username);
   CREATE INDEX idx_user_profile_display_name ON user_profile(display_name);
   ```

2. **Cache frequent searches** (future enhancement)
3. **Implement full-text search** for better performance (future enhancement)

---

## Related Files

- **Modified**: `src/app/api/admin/users/route.ts`
- **Tests**: `dailyhabitos/.postman.json` (Admin API section)
- **Documentation**: This file

---

## Next Steps

### Recommended Enhancements

1. **Add database indexes** for better search performance
2. **Implement full-text search** using PostgreSQL's tsvector
3. **Add search highlighting** in frontend
4. **Cache search results** for common queries
5. **Add search analytics** to track popular searches

### Frontend Integration

Update the admin users page to:
- Show search works for username/display name
- Add placeholder text: "Search by email, username, or display name"
- Display which field matched in search results
- Add search suggestions/autocomplete

---

## Commit Message (Suggested)

```
fix(admin): enable username and display_name search in admin users endpoint

- Query user_profile table for username/display_name matches
- Combine profile matches with email search using OR logic
- Add fallback to email-only search when no profiles match
- Add comprehensive Postman tests for search functionality
- Document API changes and testing procedures

Fixes: Admin user search only worked for email addresses
Tests: 10 new Postman tests in Admin API section
```

---

**Status**: ✅ Fix Complete + Tests Added  
**Testing**: Ready for QA  
**Documentation**: Complete
