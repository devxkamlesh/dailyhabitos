# Error Handling System

**Author:** Kiro (automated)  
**Date:** 2026-01-19  
**Purpose:** Low-level documentation of error classes, error propagation, API error response mapping, logging behavior, and production vs development differences

---

## Error Classes

### ServiceResult Pattern

**Type Definition:**
```typescript
type ServiceResult<T> = 
  | { success: true; data: T }
  | { success: false; error: string }
```

**Usage:**
```typescript
// Service layer
async function getHabits(userId: string): Promise<ServiceResult<Habit[]>> {
  try {
    const { data, error } = await supabase.from('habit').select('*')
    if (error) throw error
    return { success: true, data }
  } catch (error) {
    console.error('Error:', error)
    return { success: false, error: 'Failed to fetch habits' }
  }
}

// API route
const result = await habitService.getHabits(userId)
if (!result.success) {
  return NextResponse.json({ error: result.error }, { status: 500 })
}
return NextResponse.json({ success: true, data: result.data })
```

### Database Errors

**Supabase Error Structure:**
```typescript
{
  message: string
  details: string
  hint: string
  code: string  // PostgreSQL error code
}
```

**Common Codes:**
- `23505` - Unique constraint violation
- `23503` - Foreign key violation
- `42P01` - Table does not exist
- `PGRST116` - Row not found

### Application Errors

**Custom Error Classes:**
```typescript
class ValidationError extends Error {
  constructor(message: string, public field?: string) {
    super(message)
    this.name = 'ValidationError'
  }
}

class AuthenticationError extends Error {
  constructor(message: string = 'Unauthorized') {
    super(message)
    this.name = 'AuthenticationError'
  }
}

class RateLimitError extends Error {
  constructor(public retryAfter: number) {
    super('Rate limit exceeded')
    this.name = 'RateLimitError'
  }
}
```

---

## Error Propagation

### Flow Diagram

```
Database Error
  ↓
Service Layer (catches, logs, returns ServiceResult)
  ↓
API Route Handler (checks success, maps to HTTP status)
  ↓
Error Sanitizer (removes sensitive info)
  ↓
JSON Response (formatted error)
  ↓
Client (displays error)
```

### Example: Database Constraint Violation

```typescript
// 1. Database throws error
INSERT INTO habit_completion (user_id, habit_id, completion_date)
VALUES ('user-123', 'habit-456', '2026-01-19')
-- ERROR: duplicate key value violates constraint "unique_habit_completion_per_day"

// 2. Service layer catches
try {
  const { error } = await supabase.from('habit_completion').insert(...)
  if (error) throw error
} catch (error) {
  console.error('Error completing habit:', error)
  
  // Check error code
  if (error.code === '23505') {
    return { success: false, error: 'Habit already completed today' }
  }
  
  return { success: false, error: 'Failed to complete habit' }
}

// 3. API route maps to HTTP status
const result = await habitService.complete(...)
if (!result.success) {
  return NextResponse.json(
    { success: false, error: result.error },
    { status: 400 }  // Bad Request
  )
}

// 4. Client receives
{
  "success": false,
  "error": "Habit already completed today"
}
```

---

## API Error Response Mapping

### HTTP Status Codes

| Status | Meaning | When to Use |
|--------|---------|-------------|
| 200 | OK | Successful request |
| 400 | Bad Request | Validation error, duplicate action |
| 401 | Unauthorized | Missing/invalid auth token |
| 403 | Forbidden | Authenticated but not authorized |
| 404 | Not Found | Resource doesn't exist |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Unexpected server error |

### Error Response Format

**Standard Format:**
```json
{
  "success": false,
  "error": "Human-readable error message"
}
```

**With Details (optional):**
```json
{
  "success": false,
  "error": "Validation failed",
  "details": {
    "name": "Name is required",
    "email": "Invalid email format"
  }
}
```

**Rate Limit Error:**
```json
{
  "success": false,
  "error": "Rate limit exceeded",
  "retryAfter": 60
}
```

### Mapping Logic

```typescript
function mapErrorToStatus(error: unknown): number {
  if (error instanceof AuthenticationError) return 401
  if (error instanceof ValidationError) return 400
  if (error instanceof RateLimitError) return 429
  
  // Database errors
  if (error.code === '23505') return 400  // Duplicate
  if (error.code === '23503') return 400  // Foreign key
  if (error.code === 'PGRST116') return 404  // Not found
  
  return 500  // Default
}
```

---

## Logging Behavior

### Console Logging

**Development:**
```typescript
console.error('Error completing habit:', error)
// Logs full error object with stack trace
```

**Production:**
```typescript
console.error('Error completing habit:', sanitizeError(error))
// Logs sanitized error without sensitive info
```

### API Request Logging

**File:** `src/lib/middleware/with-logging.ts`

```typescript
export function withLogging(handler: Handler) {
  return async (request: NextRequest) => {
    const start = Date.now()
    const method = request.method
    const url = request.nextUrl.pathname
    
    console.log(`${method} ${url} - START`)
    
    try {
      const response = await handler(request)
      const duration = Date.now() - start
      const status = response.status
      
      console.log(`${method} ${url} - ${status} - ${duration}ms`)
      
      // Optional: Insert into api_log table
      if (process.env.ENABLE_API_LOGGING === 'true') {
        await supabase.from('api_log').insert({
          method,
          path: url,
          status,
          duration_ms: duration,
          user_id: request.user?.id,
          ip_address: request.ip,
          user_agent: request.headers.get('user-agent')
        })
      }
      
      return response
    } catch (error) {
      const duration = Date.now() - start
      console.error(`${method} ${url} - ERROR - ${duration}ms`, error)
      
      return NextResponse.json(
        { success: false, error: 'Internal server error' },
        { status: 500 }
      )
    }
  }
}
```

### Database Logging

**Table:** `api_log`
```sql
CREATE TABLE api_log (
  id UUID PRIMARY KEY,
  method VARCHAR(10),
  path TEXT,
  status INTEGER,
  duration_ms INTEGER,
  user_id UUID,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Retention:** Logs older than 30 days are deleted by cron job

---

## Production vs Development Differences

### Error Messages

**Development:**
```json
{
  "success": false,
  "error": "Database error: duplicate key value violates constraint \"unique_habit_completion_per_day\"",
  "stack": "Error: ...\n    at habitService.complete (/app/src/lib/services/habit-service.ts:123:15)\n    ..."
}
```

**Production:**
```json
{
  "success": false,
  "error": "Habit already completed today"
}
```

### Stack Traces

**Development:** Included in response  
**Production:** Logged server-side only, never sent to client

### Error Sanitization

**File:** `src/lib/utils/error-sanitizer.ts`

```typescript
export function sanitizeError(error: unknown): string {
  if (process.env.NODE_ENV === 'development') {
    return error instanceof Error ? error.message : String(error)
  }
  
  // Production: Remove sensitive info
  if (error instanceof Error) {
    let message = error.message
    
    // Remove IP addresses
    message = message.replace(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/g, '[IP]')
    
    // Remove file paths
    message = message.replace(/\/[^\s]+/g, '[PATH]')
    
    // Remove database details
    message = message.replace(/relation ".*?" does not exist/g, 'Resource not found')
    
    return message
  }
  
  return 'An unexpected error occurred'
}
```

### Logging Verbosity

**Development:**
- All errors logged with full details
- Stack traces included
- Database queries logged

**Production:**
- Errors logged with sanitized messages
- Stack traces logged but not sent to client
- Database queries not logged (performance)

### Error Monitoring

**Production Only:**
- Errors sent to monitoring service (e.g., Sentry)
- Alerts for critical errors
- Error rate tracking

```typescript
if (process.env.NODE_ENV === 'production' && process.env.SENTRY_DSN) {
  Sentry.captureException(error, {
    tags: {
      endpoint: request.nextUrl.pathname,
      method: request.method,
      userId: user?.id
    }
  })
}
```

---

## Error Handling Best Practices

### 1. Always Return ServiceResult

```typescript
// ✅ Good
async function getHabits(): Promise<ServiceResult<Habit[]>> {
  try {
    // ...
    return { success: true, data }
  } catch (error) {
    return { success: false, error: 'Failed to fetch habits' }
  }
}

// ❌ Bad
async function getHabits(): Promise<Habit[]> {
  const { data } = await supabase.from('habit').select('*')
  return data  // Throws if error
}
```

### 2. Map Database Errors to User-Friendly Messages

```typescript
// ✅ Good
if (error.code === '23505') {
  return { success: false, error: 'Habit already completed today' }
}

// ❌ Bad
return { success: false, error: error.message }
// "duplicate key value violates constraint..." (confusing)
```

### 3. Log Errors Before Returning

```typescript
// ✅ Good
catch (error) {
  console.error('Error completing habit:', error)
  return { success: false, error: 'Failed to complete habit' }
}

// ❌ Bad
catch (error) {
  return { success: false, error: 'Failed to complete habit' }
  // No logging, can't debug
}
```

### 4. Use Appropriate HTTP Status Codes

```typescript
// ✅ Good
if (!result.success) {
  const status = result.error.includes('already completed') ? 400 : 500
  return NextResponse.json({ error: result.error }, { status })
}

// ❌ Bad
if (!result.success) {
  return NextResponse.json({ error: result.error })
  // Always 200, client can't distinguish errors
}
```

---

## Summary

Error handling uses ServiceResult pattern:
- Service layer catches errors, returns { success, data/error }
- API routes map errors to HTTP status codes
- Errors are sanitized in production
- Logging is verbose in development, minimal in production
- Database errors are mapped to user-friendly messages

For service layer patterns, see `backend-internals.md`.
For request flow, see `request-lifecycle.md`.
