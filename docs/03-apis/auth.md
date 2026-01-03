# Authentication APIs

**Last Updated:** December 25, 2025  
**Status:** Comprehensive API Documentation  
**Total Endpoints:** 8 authentication endpoints

## Overview

Authentication system APIs handling user registration, login, session management, and profile creation. **Critical for Oracle Cloud integration** - these APIs will remain connected to Supabase Auth while all other data moves to Oracle PostgreSQL.

**Architecture Decision:** Keep Supabase Auth as external service, migrate user data to Oracle Cloud.

**Key Features:**
- Email/password authentication via Supabase Auth
- JWT-based session management with HTTP-only cookies
- Profile creation and initialization
- Password reset with email verification
- Ban system integration
- Rate limiting for security

## Core Authentication Flow

### POST /api/auth/signup

Create new user account with profile initialization.

**Authentication:** None required  
**Rate Limit:** Auth tier (stricter limits)  
**Idempotency:** Safe to retry with same email

**Request Body:**
```typescript
{
  email: "user@example.com",
  password: "securePassword123",
  fullName: "John Doe"
}
```

**Response (Success):**
```typescript
{
  success: true,
  data: {
    user: {
      id: "uuid",
      email: "user@example.com"
    },
    message: "Account created successfully"
    // OR "Please check your email to verify your account"
  }
}
```

**Response (Email Exists):**
```typescript
{
  success: false,
  error: "An account with this email already exists"
}
```

**Profile Initialization:**
Automatically creates:
- `profiles` record with user details
- `user_rewards` record with starting values (0 coins, 0 XP, level 1)
- `user_settings` record with default preferences

**Database Trigger Integration:**
Uses `handle_new_user()` trigger as backup for profile creation, with upsert logic to handle both cases gracefully.

**Oracle Cloud Integration:**
- **Supabase Auth:** Handles user creation and email verification
- **Oracle PostgreSQL:** Stores profile, rewards, and settings data
- **Migration Strategy:** Keep auth in Supabase, move profile data to Oracle

---

### POST /api/auth/login

Authenticate user with email and password.

**Authentication:** None required  
**Rate Limit:** Auth tier (stricter limits)  
**Session Management:** HTTP-only cookies

**Request Body:**
```typescript
{
  email: "user@example.com",
  password: "securePassword123"
}
```

**Response (Success):**
```typescript
{
  success: true,
  data: {
    user: {
      id: "uuid",
      email: "user@example.com"
    },
    session: {
      accessToken: "jwt-token",
      refreshToken: "refresh-token",
      expiresAt: 1640995200
    }
  }
}
```

**Response (Invalid Credentials):**
```typescript
{
  success: false,
  error: "Invalid email or password"
}
```

**Response (Banned User):**
```typescript
{
  success: false,
  error: "Account suspended: Violation of terms of service"
}
```

**Security Features:**
- **Ban Check:** Validates `is_banned` status after login
- **Auto Logout:** Banned users are immediately signed out
- **Cookie Security:** HTTP-only, secure cookies for session management
- **Rate Limiting:** Prevents brute force attacks

**Ban System Integration:**
```typescript
// After successful auth, check ban status
const { data: profile } = await supabase
  .from('profiles')
  .select('is_banned, ban_reason')
  .eq('id', data.user.id)
  .single()

if (profile?.is_banned) {
  await supabase.auth.signOut()
  return { error: `Account suspended: ${profile.ban_reason}` }
}
```

---

### GET /api/auth/me

Get current authenticated user information.

**Authentication:** Required (JWT)  
**Rate Limit:** Standard API tier  
**Caching:** None (real-time user data)

**Response:**
```typescript
{
  success: true,
  data: {
    id: "uuid",
    email: "user@example.com",
    fullName: "John Doe",
    avatarUrl: "https://...",
    plan: "free",
    isAdmin: false
  }
}
```

**Response (Unauthenticated):**
```typescript
{
  success: false,
  error: "Authentication required"
}
```

**Data Sources:**
- **User ID/Email:** From Supabase Auth JWT
- **Profile Data:** From Oracle PostgreSQL (after migration)
- **Plan Info:** From billing system
- **Admin Status:** From profiles table

---

### POST /api/auth/logout

Sign out user and clear session cookies.

**Authentication:** None required (logout should always work)  
**Rate Limit:** None  
**Idempotency:** Safe to call multiple times

**Response:**
```typescript
{
  success: true
}
```

**Cookie Management:**
- Clears Supabase auth cookies (`sb-access-token`, `sb-refresh-token`)
- Calls `supabase.auth.signOut()` to invalidate server-side session
- Always returns success (user wants to log out)

**Security Considerations:**
- No authentication required (users should always be able to log out)
- Graceful handling of already-logged-out users
- Proper cookie cleanup for security

---

## Session Management

### POST /api/auth/refresh

Refresh expired access token using refresh token.

**Authentication:** Refresh token required  
**Rate Limit:** Auth tier  
**Token Rotation:** Issues new refresh token

**Request Body:**
```typescript
{
  refreshToken: "refresh-token-string"
}
```

**Response (Success):**
```typescript
{
  success: true,
  data: {
    accessToken: "new-jwt-token",
    refreshToken: "new-refresh-token",
    expiresAt: 1640995200
  }
}
```

**Response (Invalid Token):**
```typescript
{
  success: false,
  error: "Invalid or expired refresh token"
}
```

**Token Security:**
- **Rotation:** New refresh token issued on each refresh
- **Expiration:** Access tokens expire in 1 hour
- **Validation:** Server-side validation via Supabase Auth

---

## Password Management

### POST /api/auth/reset-password

Request password reset email.

**Authentication:** None required  
**Rate Limit:** Auth tier (very strict)  
**Email Enumeration Protection:** Always returns success

**Request Body:**
```typescript
{
  email: "user@example.com"
}
```

**Response (Always Success):**
```typescript
{
  success: true,
  message: "If an account exists with this email, you will receive a password reset link."
}
```

**Security Features:**
- **Email Enumeration Protection:** Same response regardless of email existence
- **Rate Limiting:** Prevents spam and abuse
- **Redirect URL:** Configurable callback URL for password reset flow

**Email Flow:**
1. User requests reset
2. Supabase sends email with magic link
3. User clicks link → redirected to `/auth/callback?type=recovery`
4. Frontend handles password update form
5. Calls `update-password` endpoint

---

### POST /api/auth/update-password

Update user password (authenticated or via reset flow).

**Authentication:** Required (JWT or recovery session)  
**Rate Limit:** Auth tier  
**Session Validation:** Checks current user session

**Request Body:**
```typescript
{
  password: "newSecurePassword123"
}
```

**Response (Success):**
```typescript
{
  success: true,
  message: "Password updated successfully"
}
```

**Response (Unauthenticated):**
```typescript
{
  success: false,
  error: "Not authenticated"
}
```

**Use Cases:**
- **Password Reset:** After clicking email reset link
- **Password Change:** Authenticated users changing password
- **Account Recovery:** Users regaining access to accounts

---

## Profile Management

### POST /api/auth/profile

Create user profile after signup (internal endpoint).

**Authentication:** None (internal service call)  
**Rate Limit:** None  
**Usage:** Called during signup process

**Request Body:**
```typescript
{
  userId: "uuid",
  email: "user@example.com",
  fullName: "John Doe"
}
```

**Response:**
```typescript
{
  success: true
}
```

**Profile Creation:**
Creates comprehensive user profile:
```typescript
// profiles table
{
  id: userId,
  email: email,
  name: fullName,
  display_name: fullName,
  username: email.split('@')[0],
  plan: 'free',
  avatar_config: { style: 'adventurer', seed: userId },
  is_banned: false,
  is_admin: false
}

// user_rewards table
{
  user_id: userId,
  coins: 0,
  gems: 0,
  xp: 0,
  level: 1,
  current_streak: 0,
  // ... other reward fields
}

// user_settings table
{
  user_id: userId,
  theme: 'system',
  notifications_enabled: true,
  timezone: 'UTC',
  // ... other settings
}
```

---

## Oracle Cloud Migration Strategy

### Current Architecture (Supabase)
```
Frontend → Supabase Auth → Supabase Database
         ↓
    User Profile Data
```

### Target Architecture (Oracle Cloud)
```
Frontend → Supabase Auth (External) → Oracle PostgreSQL
         ↓                          ↓
    JWT Validation              User Profile Data
```

### Migration Steps

#### Phase 1: Dual Write
- Keep Supabase Auth for authentication
- Write profile data to both Supabase and Oracle
- Validate data consistency

#### Phase 2: Read from Oracle
- Switch profile reads to Oracle PostgreSQL
- Keep Supabase Auth for JWT validation
- Monitor performance and errors

#### Phase 3: Oracle Only
- Remove Supabase database dependencies
- Keep only Supabase Auth service
- Full Oracle PostgreSQL for user data

### Code Changes Required

#### Database Connection
```typescript
// lib/auth/oracle-profile.ts
import { pool } from '@/lib/database/connection'

export async function getProfile(userId: string) {
  const result = await pool.query(
    'SELECT * FROM profiles WHERE id = $1',
    [userId]
  )
  return result.rows[0]
}

export async function createProfile(userId: string, data: ProfileData) {
  await pool.query(
    'INSERT INTO profiles (id, email, name, ...) VALUES ($1, $2, $3, ...)',
    [userId, data.email, data.name, ...]
  )
}
```

#### Auth Middleware Update
```typescript
// lib/middleware/auth.ts
import { createClient } from '@supabase/supabase-js'
import { getProfile } from '@/lib/auth/oracle-profile'

export async function validateAuth(request: NextRequest) {
  // 1. Validate JWT with Supabase Auth
  const { data: { user } } = await supabase.auth.getUser(token)
  
  // 2. Get profile from Oracle PostgreSQL
  const profile = await getProfile(user.id)
  
  return { user: { ...user, ...profile } }
}
```

---

## Security Considerations

### Authentication Security
- **JWT Validation:** All protected endpoints validate Supabase JWT
- **Session Management:** HTTP-only cookies prevent XSS attacks
- **Rate Limiting:** Prevents brute force and spam attacks
- **Ban System:** Real-time ban checking on login

### Password Security
- **Supabase Handling:** Passwords never stored in application
- **Reset Flow:** Secure email-based password reset
- **Enumeration Protection:** Prevents email discovery attacks

### Session Security
- **Token Rotation:** Refresh tokens rotated on each use
- **Expiration:** Short-lived access tokens (1 hour)
- **Logout:** Proper session cleanup and cookie clearing

### Oracle Migration Security
- **Connection Security:** Encrypted connections to Oracle PostgreSQL
- **Data Validation:** Validate data integrity during migration
- **Rollback Plan:** Ability to rollback to Supabase if needed

## Rate Limiting Configuration

### Auth Tier Limits
```typescript
// Stricter limits for authentication endpoints
const AUTH_LIMITS = {
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window
  message: 'Too many authentication attempts'
}
```

### Endpoint-Specific Limits
- **Login/Signup:** 5 attempts per 15 minutes
- **Password Reset:** 3 attempts per hour
- **Token Refresh:** 10 attempts per 15 minutes
- **Profile Read:** Standard API limits

## Error Handling

### Authentication Errors
```typescript
// Invalid credentials
{ success: false, error: "Invalid email or password" }

// Account banned
{ success: false, error: "Account suspended: [reason]" }

// Rate limited
{ success: false, error: "Too many login attempts. Please try again later." }

// Validation error
{ success: false, error: "Email is required" }
```

### Session Errors
```typescript
// Expired token
{ success: false, error: "Token expired" }

// Invalid token
{ success: false, error: "Invalid token" }

// No token provided
{ success: false, error: "Authentication required" }
```

## Monitoring Metrics

### Authentication Metrics
- Login success/failure rates
- Signup conversion rates
- Password reset request rates
- Ban enforcement statistics

### Security Metrics
- Rate limiting triggers
- Failed authentication attempts
- Suspicious login patterns
- Token refresh patterns

### Performance Metrics
- Authentication endpoint response times
- Database query performance
- Session validation speed
- Profile creation success rates

## Database Schema

### profiles (Oracle PostgreSQL)
```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  display_name TEXT,
  username TEXT UNIQUE,
  avatar_url TEXT,
  avatar_config JSONB,
  plan plan_type DEFAULT 'free',
  is_banned BOOLEAN DEFAULT FALSE,
  ban_reason TEXT,
  is_admin BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### user_rewards (Oracle PostgreSQL)
```sql
CREATE TABLE user_rewards (
  user_id UUID PRIMARY KEY REFERENCES profiles(id),
  coins INTEGER DEFAULT 0,
  gems INTEGER DEFAULT 0,
  xp INTEGER DEFAULT 0,
  total_xp INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  perfect_days INTEGER DEFAULT 0,
  version INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### user_settings (Oracle PostgreSQL)
```sql
CREATE TABLE user_settings (
  user_id UUID PRIMARY KEY REFERENCES profiles(id),
  theme TEXT DEFAULT 'system',
  notifications_enabled BOOLEAN DEFAULT TRUE,
  timezone TEXT DEFAULT 'UTC',
  language TEXT DEFAULT 'en',
  sound_effects BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

## Related Documentation

- [[../01-architecture/backend#auth-service|Backend Architecture - Auth Service]]
- [[../06-launch/checklist#database-migration-strategy|Oracle Cloud Migration]]
- [[../05-security/checklist#authentication|Security Checklist - Authentication]]
- [[rewards|Rewards API]] - User rewards initialization
- [[../04-page-audits/auth|Auth Pages Audit]] (when created)

---

**Author:** Kiro (Senior Engineering Auditor)  
**Updated:** December 25, 2025  
**Next Review:** After Oracle Cloud migration planning