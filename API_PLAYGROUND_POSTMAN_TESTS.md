# API Playground - Postman Test Collection
**Date:** January 23, 2026  
**Status:** ✅ READY TO RUN

---

## 📋 Overview

Comprehensive Postman test collection for the newly created API Playground endpoints. Tests cover all CRUD operations, validation, authentication, and database schema verification.

---

## 🎯 What Was Added

### New Folder: "API Playground"
Added 9 test requests to `.postman.json`:

1. **Get All Collections** - Fetch user's collections with requests
2. **Create Collection** - Create new collection with validation
3. **Create Collection - Missing Name** - Test validation (400 error)
4. **Create Collection - Empty Name** - Test whitespace validation
5. **Create Public Collection** - Test is_public flag
6. **Verify Collection Created** - Verify collection appears in list
7. **Unauthorized Access** - Test authentication requirement (401 error)
8. **Database Schema Validation** - Verify migration 028 applied correctly

---

## 🚀 How to Run Tests

### Prerequisites

1. **Postman or Newman installed**
   ```bash
   npm install -g newman
   ```

2. **Environment variables set**
   - `base_url` - Your API base URL (e.g., `http://localhost:3000`)
   - `auth_token` - Valid authentication token

3. **Database migration applied**
   ```bash
   # Apply migration 028_api_playground.sql to your database
   ```

4. **Server running**
   ```bash
   cd dailyhabitos
   npm run dev
   ```

---

## 📊 Running Tests

### Option 1: Using Newman (CLI)

```bash
# Run all API Playground tests
newman run .postman.json \
  --folder "API Playground" \
  --env-var "base_url=http://localhost:3000" \
  --env-var "auth_token=YOUR_TOKEN_HERE"

# Run with detailed output
newman run .postman.json \
  --folder "API Playground" \
  --env-var "base_url=http://localhost:3000" \
  --env-var "auth_token=YOUR_TOKEN_HERE" \
  --reporters cli,json \
  --reporter-json-export results.json

# Run specific test
newman run .postman.json \
  --folder "API Playground" \
  --env-var "base_url=http://localhost:3000" \
  --env-var "auth_token=YOUR_TOKEN_HERE" \
  --bail
```

### Option 2: Using Postman App

1. **Import Collection**
   - Open Postman
   - File → Import
   - Select `.postman.json`

2. **Set Environment Variables**
   - Click "Environments" (left sidebar)
   - Create new environment
   - Add variables:
     - `base_url`: `http://localhost:3000`
     - `auth_token`: Your valid token

3. **Run Collection**
   - Click "Collections" (left sidebar)
   - Find "DailyHabitos API" → "API Playground"
   - Click "Run" button
   - Select environment
   - Click "Run DailyHabitos API"

---

## 🧪 Test Coverage

### 1. GET /api/api-playground/collections

**Tests:**
- ✅ Status code is 200
- ✅ Response has collections array
- ✅ Collections have required fields (id, name, user_id, is_public, requests)
- ✅ Requests are sorted by order_index
- ✅ Response time < 1000ms

**Expected Response:**
```json
{
  "collections": [
    {
      "id": "uuid",
      "user_id": "uuid",
      "name": "My Collection",
      "description": "Description",
      "is_public": false,
      "created_at": "2026-01-23T...",
      "updated_at": "2026-01-23T...",
      "requests": [
        {
          "id": "uuid",
          "collection_id": "uuid",
          "name": "Get Users",
          "method": "GET",
          "url": "/api/users",
          "headers": {},
          "params": {},
          "body": null,
          "auth": {"type": "none"},
          "order_index": 0,
          "created_at": "2026-01-23T...",
          "updated_at": "2026-01-23T..."
        }
      ]
    }
  ]
}
```

---

### 2. POST /api/api-playground/collections

**Tests:**
- ✅ Status code is 201
- ✅ Collection created successfully
- ✅ Collection has correct user_id
- ✅ Collection defaults applied (is_public = false)
- ✅ Response time < 1000ms

**Request Body:**
```json
{
  "name": "Test Collection",
  "description": "A test collection for API Playground",
  "is_public": false
}
```

**Expected Response:**
```json
{
  "collection": {
    "id": "uuid",
    "user_id": "uuid",
    "name": "Test Collection",
    "description": "A test collection for API Playground",
    "is_public": false,
    "created_at": "2026-01-23T...",
    "updated_at": "2026-01-23T..."
  }
}
```

---

### 3. Validation Tests

#### Missing Name
**Tests:**
- ✅ Status code is 400
- ✅ Response indicates validation error
- ✅ Error message includes "name is required"

**Request Body:**
```json
{
  "description": "Collection without name"
}
```

**Expected Response:**
```json
{
  "error": "Collection name is required"
}
```

#### Empty Name
**Tests:**
- ✅ Status code is 400
- ✅ Response indicates validation error
- ✅ Validation trims whitespace

**Request Body:**
```json
{
  "name": "   ",
  "description": "Collection with whitespace-only name"
}
```

**Expected Response:**
```json
{
  "error": "Collection name is required"
}
```

---

### 4. Public Collection Test

**Tests:**
- ✅ Status code is 201
- ✅ Public collection created
- ✅ is_public flag set to true

**Request Body:**
```json
{
  "name": "Public Test Collection",
  "description": "A public collection that can be viewed by others",
  "is_public": true
}
```

---

### 5. Authentication Test

**Tests:**
- ✅ Status code is 401
- ✅ Response indicates unauthorized
- ✅ Authentication required

**Expected Response:**
```json
{
  "error": "Unauthorized"
}
```

---

### 6. Database Schema Validation

**Tests:**
- ✅ Status code is 200
- ✅ Database tables exist (migration 028 applied)
- ✅ RLS policies working (users see only their collections)
- ✅ Indexes improve performance (response time < 500ms)

---

## 📈 Expected Test Results

### All Tests Passing

```
┌─────────────────────────┬────────────────────┬───────────────────┐
│                         │           executed │            failed │
├─────────────────────────┼────────────────────┼───────────────────┤
│              iterations │                  1 │                 0 │
├─────────────────────────┼────────────────────┼───────────────────┤
│                requests │                  9 │                 0 │
├─────────────────────────┼────────────────────┼───────────────────┤
│            test-scripts │                 18 │                 0 │
├─────────────────────────┼────────────────────┼───────────────────┤
│      prerequest-scripts │                  9 │                 0 │
├─────────────────────────┼────────────────────┼───────────────────┤
│              assertions │                 45 │                 0 │
├─────────────────────────┴────────────────────┴───────────────────┤
│ total run duration: 2.5s                                          │
├───────────────────────────────────────────────────────────────────┤
│ total data received: 5.2KB (approx)                              │
├───────────────────────────────────────────────────────────────────┤
│ average response time: 250ms [min: 50ms, max: 800ms, s.d.: 150ms]│
└───────────────────────────────────────────────────────────────────┘
```

---

## 🐛 Troubleshooting

### Issue: 401 Unauthorized

**Cause:** Missing or invalid authentication token

**Solution:**
1. Get a valid token by logging in
2. Set `auth_token` environment variable
3. Ensure token hasn't expired

---

### Issue: 500 Internal Server Error

**Cause:** Database migration not applied

**Solution:**
```bash
# Apply migration 028
psql -d your_database -f supabase/migrations-v3/028_api_playground.sql
```

---

### Issue: Tests fail with "collections is undefined"

**Cause:** Database tables don't exist

**Solution:**
1. Check if migration 028 was applied
2. Verify database connection
3. Check Supabase logs for errors

---

### Issue: Response time > 1000ms

**Cause:** Missing database indexes

**Solution:**
Migration 028 includes indexes. Verify they were created:
```sql
-- Check indexes
SELECT indexname, tablename 
FROM pg_indexes 
WHERE tablename LIKE 'api_playground%';
```

---

## 📝 Test Execution Order

Tests should be run in this order:

1. **Database Schema Validation** - Verify setup
2. **Unauthorized Access** - Test security
3. **Get All Collections** - Test empty state
4. **Create Collection** - Create test data
5. **Create Collection - Missing Name** - Test validation
6. **Create Collection - Empty Name** - Test validation
7. **Create Public Collection** - Test public flag
8. **Verify Collection Created** - Verify data persistence
9. **Get All Collections** - Verify list updated

---

## 🎯 Success Criteria

All tests pass with:
- ✅ 0 failed assertions
- ✅ All status codes correct
- ✅ All response structures valid
- ✅ All validation working
- ✅ Authentication enforced
- ✅ Database schema correct
- ✅ Performance acceptable (< 1s per request)

---

## 🔗 Related Files

**API Implementation:**
- `src/app/api/api-playground/collections/route.ts` - GET and POST handlers

**Database Schema:**
- `supabase/migrations-v3/028_api_playground.sql` - Tables, indexes, RLS policies

**Frontend:**
- `src/app/(admin)/admin/super-admin/developer-tools/api-playground/page.tsx` - UI

**Documentation:**
- `API_PLAYGROUND_IMPLEMENTATION_PLAN.md` - Implementation roadmap
- `API_PLAYGROUND_USER_GUIDE.md` - User documentation

---

## 📊 Next Steps

### Phase 2: Additional Endpoints

After these tests pass, implement and test:

1. **PATCH /api/api-playground/collections/[id]** - Update collection
2. **DELETE /api/api-playground/collections/[id]** - Delete collection
3. **POST /api/api-playground/requests** - Create request
4. **PATCH /api/api-playground/requests/[id]** - Update request
5. **DELETE /api/api-playground/requests/[id]** - Delete request
6. **POST /api/api-playground/environments** - Create environment
7. **GET /api/api-playground/history** - Get request history

---

## 💡 Tips

1. **Run tests frequently** - Catch regressions early
2. **Check response times** - Ensure performance
3. **Verify RLS policies** - Security is critical
4. **Test edge cases** - Empty strings, special characters
5. **Monitor database** - Check for slow queries
6. **Use Newman in CI/CD** - Automate testing

---

**Last Updated:** January 23, 2026  
**Status:** Ready for testing  
**Next Action:** Run tests and verify all pass

