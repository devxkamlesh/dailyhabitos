---
title: API Reference
description: Complete REST API documentation for Daily Habit OS with authentication, endpoints, request/response examples, and error codes
document_type: api_reference
version: 3.0.0
last_updated: 2026-01-20
api_version: v1
base_url:
  development: http://localhost:3000/api
  production: https://dailyhabitos.online/api
authentication:
  - Cookie-based (Supabase Auth)
  - Bearer Token (JWT)
  - API Keys (Admin only)
rate_limiting:
  default: 60 requests/minute
  auth: 20 requests/minute
  admin: 100 requests/minute
  public: 30 requests/minute
response_format: JSON
error_format: RFC 7807 Problem Details
http_methods:
  - GET
  - POST
  - PUT
  - PATCH
  - DELETE
status_codes:
  - 200 OK
  - 201 Created
  - 400 Bad Request
  - 401 Unauthorized
  - 403 Forbidden
  - 404 Not Found
  - 429 Too Many Requests
  - 500 Internal Server Error
endpoint_categories:
  - Authentication
  - Habits
  - Rewards
  - Social
  - Billing
  - Admin
  - Analytics
related_docs:
  - docs/POSTMAN_TESTING_GUIDE.md
  - ../POSTMAN_QUICK_START.md
  - docs/security.md
tags:
  - api
  - rest
  - endpoints
  - authentication
  - documentation
---

# API Reference

**Version:** 3.0.0  
**Last Updated:** 2026-01-20  
**API Version:** v1

---

## Base URL

- **Development:** `http://localhost:3000/api`
- **Production:** `https://dailyhabitos.online/api`

---

## Authentication

### Bearer Token (Recommended for API Testing)

```http
Authorization: Bearer <supabase_jwt_token>
```

**Supported as of:** 2026-01-19  
**Implementation:** `src/lib/middleware/auth.ts`

The auth middleware now supports both:
1. **Cookie-based auth** (default for browser requests)
2. **Bearer token auth** (for API testing tools like Postman)

### Cookie-based (Browser)

Supabase auth cookies are automatically included in browser requests.

### API Key (External Integrations)

```http
X-API-Key: dhOS_<your_api_key>
```

**Format:** `dhOS_` prefix + 32+ character key  
**Management:** Admin panel → API Keys

---

## Rate Limiting

| Endpoint Type | Limit | Window |
|---------------|-------|--------|
| Public API | 100 requests | 15 minutes |
| Authenticated API | 300 requests | 15 minutes |
| Admin API | 1000 requests | 15 minutes |
| Webhook | 50 requests | 1 minute |

**Headers:**
```http
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1705680000
```

**429 Response:**
```json
{
  "success": false,
  "error": "Too many requests"
}
```

---

## Response Format

### Success Response

```json
{
  "success": true,
  "data": {
    // Response data
  }
}
```

### Error Response

```json
{
  "success": false,
  "error": "Error message"
}
```

### HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 429 | Too Many Requests |
| 500 | Internal Server Error |

---

## Core Endpoints

### Health Check

**GET** `/health`

Check API health status.

**Auth:** None required

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2026-01-19T10:30:00.000Z",
  "version": "1.0.0"
}
```

---

## Authentication Endpoints

### Get Current User

**GET** `/auth/me`

Get authenticated user information.

**Auth:** Required

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "fullName": "John Doe",
    "avatarUrl": "https://...",
    "plan": "free",
    "isAdmin": false
  }
}
```

---

## Habit Endpoints

### Get All Habits

**GET** `/habits`

Retrieve all habits for authenticated user.

**Auth:** Required

**Response:**
```json
{
  "success": true,
  "habits": [
    {
      "id": "uuid",
      "name": "Morning Exercise",
      "description": "30 minutes of exercise",
      "frequency": "daily",
      "category": "health",
      "target_days": [1, 2, 3, 4, 5, 6, 7],
      "streak": 5,
      "created_at": "2026-01-01T00:00:00.000Z"
    }
  ]
}
```

### Create Habit

**POST** `/habits`

Create a new habit.

**Auth:** Required

**Request Body:**
```json
{
  "name": "Morning Exercise",
  "description": "30 minutes of exercise every morning",
  "frequency": "daily",
  "category": "health",
  "target_days": [1, 2, 3, 4, 5, 6, 7]
}
```

**Validation:**
- `name`: Required, 1-100 characters
- `description`: Optional, max 500 characters
- `frequency`: Required, one of: `daily`, `weekly`, `custom`
- `category`: Required, one of: `health`, `productivity`, `mindfulness`, `social`, `learning`, `other`
- `target_days`: Required for daily/weekly, array of 1-7 (Monday=1, Sunday=7)

**Response:**
```json
{
  "success": true,
  "habit": {
    "id": "uuid",
    "name": "Morning Exercise",
    // ... full habit object
  }
}
```

### Get Habit by ID

**GET** `/habits/[id]`

Get specific habit details.

**Auth:** Required (must own habit)

**Response:**
```json
{
  "success": true,
  "habit": {
    "id": "uuid",
    "name": "Morning Exercise",
    "completions": [
      {
        "id": "uuid",
        "completed_at": "2026-01-19T08:00:00.000Z",
        "xp_earned": 10
      }
    ]
  }
}
```

### Update Habit

**PATCH** `/habits/[id]`

Update habit details.

**Auth:** Required (must own habit)

**Request Body:**
```json
{
  "name": "Updated Name",
  "description": "Updated description"
}
```

**Response:**
```json
{
  "success": true,
  "habit": {
    // Updated habit object
  }
}
```

### Delete Habit

**DELETE** `/habits/[id]`

Delete a habit.

**Auth:** Required (must own habit)

**Response:**
```json
{
  "success": true,
  "message": "Habit deleted successfully"
}
```

### Complete Habit

**POST** `/habits/[id]/complete`

Mark habit as completed for today.

**Auth:** Required (must own habit)

**Request Body:**
```json
{
  "completed_at": "2026-01-19T08:00:00.000Z"  // Optional, defaults to now
}
```

**Response:**
```json
{
  "success": true,
  "completion": {
    "id": "uuid",
    "habit_id": "uuid",
    "completed_at": "2026-01-19T08:00:00.000Z",
    "xp_earned": 10
  },
  "rewards": {
    "xp": 10,
    "coins": 5,
    "streak_bonus": 2
  }
}
```

### Get Monthly Habits

**GET** `/habits/monthly?month=2026-01`

Get habits and completions for a specific month.

**Auth:** Required

**Query Parameters:**
- `month`: Required, format `YYYY-MM`

**Response:**
```json
{
  "success": true,
  "habits": [
    {
      "id": "uuid",
      "name": "Morning Exercise",
      "completions": [
        {
          "date": "2026-01-01",
          "completed": true
        }
      ]
    }
  ]
}
```

---

## Profile Endpoints

### Get Profile

**GET** `/profile`

Get user profile with stats.

**Auth:** Required

**Response:**
```json
{
  "success": true,
  "profile": {
    "id": "uuid",
    "email": "user@example.com",
    "full_name": "John Doe",
    "avatar_url": "https://...",
    "level": 5,
    "xp": 1250,
    "coins": 500,
    "gems": 10,
    "streak": 15,
    "plan": "free",
    "created_at": "2026-01-01T00:00:00.000Z"
  }
}
```

### Update Profile

**PATCH** `/profile`

Update user profile.

**Auth:** Required

**Request Body:**
```json
{
  "full_name": "John Smith",
  "avatar_url": "https://...",
  "bio": "Habit tracking enthusiast"
}
```

**Response:**
```json
{
  "success": true,
  "profile": {
    // Updated profile object
  }
}
```

---

## Rewards Endpoints

### Get Rewards Balance

**GET** `/rewards/balance`

Get current rewards balance.

**Auth:** Required

**Response:**
```json
{
  "success": true,
  "coins": 500,
  "gems": 10,
  "xp": 1250,
  "level": 5
}
```

### Get Rewards History

**GET** `/rewards/history`

Get rewards transaction history.

**Auth:** Required

**Query Parameters:**
- `limit`: Optional, default 50, max 100
- `offset`: Optional, default 0

**Response:**
```json
{
  "success": true,
  "transactions": [
    {
      "id": "uuid",
      "type": "habit_completion",
      "coins": 5,
      "gems": 0,
      "xp": 10,
      "created_at": "2026-01-19T08:00:00.000Z"
    }
  ],
  "total": 150
}
```

---

## Focus Timer Endpoints

### Start Focus Session

**POST** `/focus/start`

Start a new focus timer session.

**Auth:** Required

**Request Body:**
```json
{
  "duration": 25,  // minutes
  "habit_id": "uuid"  // Optional
}
```

**Response:**
```json
{
  "success": true,
  "session": {
    "id": "uuid",
    "duration": 25,
    "started_at": "2026-01-19T10:00:00.000Z",
    "ends_at": "2026-01-19T10:25:00.000Z"
  }
}
```

### Complete Focus Session

**POST** `/focus/[id]/complete`

Mark focus session as completed.

**Auth:** Required (must own session)

**Response:**
```json
{
  "success": true,
  "session": {
    "id": "uuid",
    "completed": true,
    "completed_at": "2026-01-19T10:25:00.000Z"
  },
  "rewards": {
    "xp": 15,
    "coins": 10
  }
}
```

---

## Journal Endpoints

### Get Journal Entries

**GET** `/journal`

Get journal entries.

**Auth:** Required

**Query Parameters:**
- `start_date`: Optional, format `YYYY-MM-DD`
- `end_date`: Optional, format `YYYY-MM-DD`
- `limit`: Optional, default 30

**Response:**
```json
{
  "success": true,
  "entries": [
    {
      "id": "uuid",
      "date": "2026-01-19",
      "content": "Great day today!",
      "mood": "happy",
      "created_at": "2026-01-19T20:00:00.000Z"
    }
  ]
}
```

### Create Journal Entry

**POST** `/journal`

Create a new journal entry.

**Auth:** Required

**Request Body:**
```json
{
  "date": "2026-01-19",
  "content": "Today was productive!",
  "mood": "happy"
}
```

**Validation:**
- `date`: Required, format `YYYY-MM-DD`
- `content`: Required, 1-5000 characters
- `mood`: Optional, one of: `happy`, `sad`, `neutral`, `excited`, `stressed`

**Response:**
```json
{
  "success": true,
  "entry": {
    "id": "uuid",
    "date": "2026-01-19",
    "content": "Today was productive!",
    "mood": "happy"
  }
}
```

---

## Admin Endpoints

All admin endpoints require admin role verification.

### Get Users

**GET** `/admin/users`

Get paginated list of users.

**Auth:** Required (admin only)

**Query Parameters:**
- `page`: Optional, default 1
- `limit`: Optional, default 50, max 100
- `search`: Optional, search by email/name
- `plan`: Optional, filter by plan

**Response:**
```json
{
  "success": true,
  "users": [
    {
      "id": "uuid",
      "email": "user@example.com",
      "full_name": "John Doe",
      "plan": "free",
      "created_at": "2026-01-01T00:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 1250,
    "pages": 25
  }
}
```

### Ban User

**POST** `/admin/users/[id]/ban`

Ban a user account.

**Auth:** Required (admin only)

**Request Body:**
```json
{
  "reason": "Violation of terms",
  "duration": "permanent"  // or number of days
}
```

**Response:**
```json
{
  "success": true,
  "message": "User banned successfully"
}
```

---

## Webhook Endpoints

### Razorpay Webhook

**POST** `/billing/webhook`

Handle Razorpay payment webhooks.

**Auth:** Razorpay signature verification

**Headers:**
```http
X-Razorpay-Signature: <signature>
```

**Events Handled:**
- `payment.captured`
- `payment.failed`
- `subscription.activated`
- `subscription.cancelled`

---

## Cron Endpoints

### Daily Streak Reset

**POST** `/cron/daily-streak-reset`

Reset streaks for users who missed their habits.

**Auth:** Cron secret required

**Headers:**
```http
Authorization: Bearer <CRON_SECRET>
```

**Response:**
```json
{
  "success": true,
  "processed": 150,
  "reset": 25
}
```

---

## Error Codes

| Code | Message | Resolution |
|------|---------|------------|
| `AUTH_REQUIRED` | Authentication required | Provide valid auth token |
| `INVALID_TOKEN` | Invalid or expired token | Refresh auth token |
| `FORBIDDEN` | Insufficient permissions | Check user role/permissions |
| `NOT_FOUND` | Resource not found | Verify resource ID |
| `VALIDATION_ERROR` | Invalid request data | Check request body format |
| `RATE_LIMIT_EXCEEDED` | Too many requests | Wait for rate limit reset |
| `INTERNAL_ERROR` | Server error | Contact support |

---

## Testing with Postman

See `POSTMAN_QUICK_START.md` for complete Postman setup guide.

**Quick Test:**
1. Get auth token from browser localStorage
2. Create environment with `base_url` and `auth_token`
3. Test endpoint: `GET {{base_url}}/auth/me`

---

## Changelog

| Date | Change | Author |
|------|--------|--------|
| 2026-01-19 | Added Bearer token authentication support | Kiro |
| 2026-01-19 | Initial API documentation | Kiro |
