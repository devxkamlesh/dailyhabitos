 # Admin API Reference

## Overview

All admin API endpoints are located under `/api/admin/*`. They require authentication and admin role verification.

## Authentication

All requests must include a valid JWT token:

```
Authorization: Bearer <jwt_token>
```

Or via HttpOnly cookie (automatic with Supabase client).

## Common Response Format

### Success Response

```json
{
  "success": true,
  "data": { ... }
}
```

### Error Response

```json
{
  "success": false,
  "error": "Error message"
}
```

### Paginated Response

```json
{
  "success": true,
  "data": {
    "data": [ ... ],
    "total": 100,
    "page": 1,
    "pageSize": 20,
    "totalPages": 5
  }
}
```

## Rate Limiting

All endpoints are rate limited. When exceeded:

```
HTTP 429 Too Many Requests

Headers:
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1703500000
```

---

## User Management

### List Users

```
GET /api/admin/users
```

**Query Parameters:**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| page | number | 1 | Page number |
| pageSize | number | 20 | Results per page (max 100) |
| search | string | - | Search email, name, username |
| plan | string | - | Filter by plan (free/pro/premium) |
| status | string | - | Filter by status (active/banned) |
| sortBy | string | created_at | Sort field |
| sortOrder | string | desc | Sort direction (asc/desc) |

**Required Role:** admin, moderator

**Response:** Paginated list of users

---

### Get User Details

```
GET /api/admin/users/[id]
```

**Required Role:** admin, moderator

**Response:** Full user profile with rewards and subscription

---

### Update User

```
PUT /api/admin/users/[id]
```

**Request Body:**

```json
{
  "plan": "pro",
  "expiresAt": "2026-12-31T23:59:59Z",
  "grantCoins": 100,
  "grantGems": 10,
  "grantXp": 500
}
```

All fields optional. Include only what you want to change.

**Required Role:** admin

**Response:** `{ "success": true }`

---

## Analytics

### Get Analytics

```
GET /api/admin/analytics
```

**Required Role:** admin, analyst

**Response:**

```json
{
  "success": true,
  "data": {
    "users": {
      "total": 1000,
      "active_today": 150,
      "new_today": 10,
      "by_plan": { "free": 800, "pro": 150, "premium": 50 }
    },
    "habits": {
      "total": 5000,
      "completions_today": 800
    },
    "revenue": {
      "total": 50000,
      "this_month": 5000
    },
    "engagement": { ... }
  }
}
```

---

## Metrics

### Get Metrics

```
GET /api/admin/metrics
```

**Required Role:** admin, analyst

**Response:**

```json
{
  "success": true,
  "timestamp": "2025-12-25T10:00:00Z",
  "metrics": {
    "payments": { ... },
    "users": { ... },
    "activity": { ... },
    "plans": { ... }
  }
}
```

---

## Feature Flags

### List Feature Flags

```
GET /api/admin/feature-flags
```

**Required Role:** admin

**Response:** Array of all feature flags

---

### Get Feature Flag

```
GET /api/admin/feature-flags/[id]
```

**Required Role:** admin

**Response:** Flag details with change history

---

### Create Feature Flag

```
POST /api/admin/feature-flags
```

**Request Body:**

```json
{
  "feature_key": "new_feature",
  "feature_name": "New Feature",
  "feature_type": "page",
  "description": "Description",
  "enabled": false,
  "status": "coming_soon",
  "required_plan": "pro",
  "category": "premium",
  "sort_order": 10
}
```

**Required Role:** admin

**Response:** Created flag

---

### Update Feature Flag

```
PATCH /api/admin/feature-flags/[id]
```

**Request Body:**

```json
{
  "enabled": true,
  "status": "active",
  "reason": "Feature ready for production"
}
```

**Required Role:** admin

**Response:** Updated flag

---

### Delete Feature Flag

```
DELETE /api/admin/feature-flags/[id]
```

**Request Body:**

```json
{
  "reason": "Feature deprecated"
}
```

**Required Role:** admin

**Response:** `{ "success": true }`

---

## Badges

### List Badges

```
GET /api/admin/badges
```

**Required Role:** admin

**Response:** Array of all badges

---

### Create Badge

```
POST /api/admin/badges
```

**Request Body:**

```json
{
  "name": "Week Warrior",
  "description": "Complete habits for 7 days",
  "icon": "fire",
  "rarity": "common",
  "category": "streak",
  "requirement_type": "streak",
  "requirement_value": 7,
  "xp_reward": 100,
  "coin_reward": 50
}
```

**Required Role:** admin

**Response:** Created badge

---

### Update Badge

```
PUT /api/admin/badges/[id]
```

**Request Body:** Partial badge object

**Required Role:** admin

**Response:** Updated badge

---

### Delete Badge

```
DELETE /api/admin/badges/[id]
```

**Required Role:** admin

**Response:** `{ "success": true }`

Note: Soft delete (sets is_active = false)

---

## System Settings

### List Settings

```
GET /api/admin/settings
```

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| category | string | Filter by category |

**Required Role:** admin

**Response:** Array of settings

---

### Update Setting

```
PUT /api/admin/settings
```

**Request Body:**

```json
{
  "key": "max_habits_free",
  "value": "7"
}
```

**Required Role:** admin

**Response:** Updated setting

---

### Create Setting

```
POST /api/admin/settings
```

**Request Body:**

```json
{
  "key": "new_setting",
  "value": "value",
  "description": "What it does",
  "category": "limits",
  "is_public": false
}
```

**Required Role:** admin

**Response:** Created setting

---

## Audit Logs

### List Audit Logs

```
GET /api/admin/audit-logs
```

**Query Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| page | number | Page number |
| pageSize | number | Results per page |
| adminId | string | Filter by admin |
| action | string | Filter by action type |
| targetType | string | Filter by target type |
| startDate | string | Filter from date (ISO 8601) |
| endDate | string | Filter to date (ISO 8601) |

**Required Role:** admin, analyst

**Response:** Paginated list of audit logs

---

## Health Check

### Get Health Status

```
GET /api/health
```

**Authentication:** None required

**Response:**

```json
{
  "status": "healthy",
  "timestamp": "2025-12-25T10:00:00Z",
  "response_time_ms": 45,
  "version": "1.0.0",
  "checks": [
    { "name": "database", "status": "pass", "latency_ms": 25 },
    { "name": "auth", "status": "pass", "latency_ms": 50 }
  ]
}
```

**HTTP Status:**
- 200: healthy or degraded
- 503: unhealthy

---

## Cron Jobs

All cron endpoints require `CRON_SECRET`:

```
Authorization: Bearer <CRON_SECRET>
```

### Cleanup Orders

```
POST /api/cron/cleanup-orders
```

Expires stale orders and subscriptions.

---

### Plan Expiry Notifications

```
POST /api/cron/plan-expiry-notifications
```

Sends notifications for expiring plans.

---

### Process Deletions

```
POST /api/cron/process-deletions
```

Processes scheduled account deletions.

---

## Error Codes

| HTTP Status | Meaning |
|-------------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request (validation error) |
| 401 | Unauthorized (no/invalid token) |
| 403 | Forbidden (insufficient role) |
| 404 | Not Found |
| 429 | Too Many Requests |
| 500 | Internal Server Error |
| 503 | Service Unavailable |
| 504 | Gateway Timeout |
