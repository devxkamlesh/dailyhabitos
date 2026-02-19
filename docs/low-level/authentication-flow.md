# Authentication Flow

**Author:** Kiro (automated)  
**Date:** 2026-01-19  
**Purpose:** Low-level documentation of authentication mechanisms, cookie/bearer token flows, JWT validation, session management, and admin verification

---

## Cookie-Based Auth Lifecycle

### 1. Login Flow
```
User submits credentials
  ↓
POST /api/auth/login
  ↓
supabase.auth.signInWithPassword(email, password)
  ↓
Supabase validates credentials
  ↓
Returns session { access_token, refresh_token, expires_at }
  ↓
Next.js sets httpOnly cookie (sb-access-token, sb-refresh-token)
  ↓
Response: { success: true, user: {...} }
```

**Code:**
```typescript
// src/app/api/auth/login/route.ts
const { data, error } = await supabase.auth.signInWithPassword({
  email,
  password
})

if (error) return NextResponse.json({ error }, { status: 401 })

// Cookie is automatically set by Supabase client
return NextResponse.json({ success: true, user: data.user })
```

### 2. Session Validation
```
Request with cookie
  ↓
Middleware: createServerClient(request)
  ↓
supabase.auth.getSession()
  ↓
Reads sb-access-token cookie
  ↓
Validates JWT signature + expiration
  ↓
Returns session or null
```

**Code:**
```typescript
// src/middleware.ts
const { supabase, response } = createServerClient(request)
const { data: { session } } = await supabase.auth.getSession()

if (!session) {
  return NextResponse.redirect('/login')
}
```

### 3. Session Refresh
```
Access token expires (1 hour)
  ↓
Next request
  ↓
supabase.auth.getSession()
  ↓
Detects expired access_token
  ↓
Uses refresh_token to get new access_token
  ↓
Updates cookie
  ↓
Request proceeds
```

**Automatic:** Supabase SDK handles refresh transparently

---

## Bearer Token Flow

### 1. Token Extraction
```
Request with Authorization header
  ↓
Extract: "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  ↓
token = header.substring(7)
```

**Code:**
```typescript
// src/lib/middleware/auth.ts
const authHeader = request.headers.get('authorization')

if (authHeader?.startsWith('Bearer ')) {
  const token = authHeader.substring(7)
  
  const { data: { user }, error } = await supabase.auth.getUser(token)
  
  if (!error && user) {
    return handler(request, { user, supabase })
  }
}
```

### 2. JWT Validation
```
supabase.auth.getUser(token)
  ↓
Verify JWT signature using project JWT secret
  ↓
Check expiration (exp claim)
  ↓
Check issuer (iss claim)
  ↓
Return user object or error
```

**JWT Structure:**
```json
{
  "sub": "eeae23fc-1e62-46d5-a8e9-cea6fc93e323",
  "email": "user@example.com",
  "role": "authenticated",
  "iat": 1737331463,
  "exp": 1768867463,
  "iss": "https://zkkvrlelruhxvzluduhk.supabase.co/auth/v1"
}
```

---

## Admin Role Verification

### Database Function
```sql
CREATE FUNCTION is_admin(p_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM user_admin_role
    WHERE user_id = p_user_id
    AND (expires_at IS NULL OR expires_at > NOW())
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### Middleware Check
```typescript
// src/lib/middleware/admin-auth.ts
export function withAdminAuth(handler: Handler) {
  return withAuth(async (request, { user, supabase }) => {
    const { data: isAdmin } = await supabase.rpc('is_admin', {
      p_user_id: user.id
    })
    
    if (!isAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    
    return handler(request, { user, supabase })
  })
}
```

---

## API Key Validation

### Database Table
```sql
CREATE TABLE api_key (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES "user"(id),
  key_hash TEXT NOT NULL,
  name VARCHAR(100),
  last_used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true
);
```

### Validation Flow
```
Request with X-API-Key header
  ↓
Extract key
  ↓
Hash key using SHA-256
  ↓
SELECT api_key WHERE key_hash = hash AND is_active = true
  ↓
Check expiration
  ↓
UPDATE last_used_at
  ↓
Return user_id
```

---

## Session Refresh Logic

### Automatic Refresh
```typescript
// Supabase SDK handles this internally
const { data: { session } } = await supabase.auth.getSession()

// If access_token expired but refresh_token valid:
// 1. POST to /auth/v1/token?grant_type=refresh_token
// 2. Get new access_token
// 3. Update cookie
// 4. Return new session
```

### Manual Refresh
```typescript
// src/app/api/auth/refresh/route.ts
const { data, error } = await supabase.auth.refreshSession({
  refresh_token: body.refreshToken
})

if (error) return NextResponse.json({ error }, { status: 401 })

return NextResponse.json({
  accessToken: data.session.access_token,
  refreshToken: data.session.refresh_token,
  expiresAt: data.session.expires_at
})
```

---

## Middleware Pseudocode

```
FUNCTION middleware(request):
  // 1. Update Supabase session
  supabase = createServerClient(request)
  session = supabase.auth.getSession()
  
  // 2. Check if route is public
  IF isPublicRoute(request.pathname):
    RETURN response
  
  // 3. Verify authentication
  IF NOT session:
    RETURN redirect('/login')
  
  user = supabase.auth.getUser()
  IF NOT user:
    RETURN redirect('/login')
  
  // 4. Check ban status
  userData = SELECT * FROM "user" WHERE id = user.id
  IF userData.is_banned:
    RETURN redirect('/banned')
  
  // 5. Check feature flags (if applicable)
  IF featureFlagEnabled('maintenance_mode'):
    RETURN redirect('/maintenance')
  
  // 6. Proceed to route handler
  RETURN response
END FUNCTION
```

---

## Summary

Authentication uses Supabase Auth with two mechanisms:
- **Cookie-based:** Default for web app, httpOnly cookies, auto-refresh
- **Bearer token:** For API clients, manual token management

JWT validation checks signature, expiration, and issuer. Admin verification uses database function. Session refresh is automatic via Supabase SDK.

For API authentication in routes, see `backend-internals.md`.
For frontend auth state, see `frontend-internals.md`.
