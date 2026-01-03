# Admin APIs

**Analysis Date:** December 25, 2025  
**Status:** ✅ SECURE - All endpoints properly protected with admin authentication  
**Total Endpoints:** 15+ admin endpoints across 7 categories  

## Overview

The admin API system provides comprehensive administrative capabilities for user management, system analytics, content moderation, and system configuration. All endpoints are properly secured with admin authentication middleware.

## Security Implementation

### Admin Authentication
- **Middleware:** `validateAdminAuth()` - Validates admin status before any operation
- **Database Check:** Verifies `admins` table with `is_active: true`
- **Service Layer:** `adminService.isAdmin()` provides additional verification
- **Rate Limiting:** All endpoints protected with API rate limiting

### Admin Verification Process
1. Extract user ID from JWT token
2. Query `admins` table for active admin record
3. Verify `is_active: true` status
4. Return admin context with role and permissions

## API Categories

### 1. User Management APIs

#### GET /api/admin/users
**Purpose:** Get paginated list of all users  
**Security:** ✅ Admin auth required  
**Features:**
- Pagination (page, pageSize)
- Search by email/name/username
- Filter by plan (free/pro/premium)
- Filter by status (active/banned)
- Sort by created_at/last_sign_in/habits_count

#### GET /api/admin/users/[id]
**Purpose:** Get detailed user information  
**Security:** ✅ Admin auth required  
**Returns:**
- Profile information
- Rewards (coins, gems, XP, level, streaks)
- Subscription details
- Habits count and completions

#### PUT /api/admin/users/[id]
**Purpose:** Update user plan and grant rewards  
**Security:** ✅ Admin auth required  
**Capabilities:**
- Update subscription plan (free/pro/premium)
- Set plan expiration date
- Grant coins, gems, XP
- All actions logged to audit trail

#### POST /api/admin/users/[id]/ban
**Purpose:** Ban user account  
**Security:** ✅ Admin auth required  
**Process:**
- Requires ban reason (1-500 characters)
- Updates profile with ban status and timestamp
- Logs action to audit trail

#### DELETE /api/admin/users/[id]/ban
**Purpose:** Unban user account  
**Security:** ✅ Admin auth required  
**Process:**
- Removes ban status and reason
- Clears ban timestamp
- Logs action to audit trail

#### POST /api/admin/users/[id]/admin
**Purpose:** Grant admin access to user  
**Security:** ✅ Admin auth required  
**Process:**
- Updates `profiles.is_admin = true`
- Adds record to `admins` table
- Uses service client for elevated permissions

#### DELETE /api/admin/users/[id]/admin
**Purpose:** Revoke admin access from user  
**Security:** ✅ Admin auth required + Self-protection  
**Protection:** Prevents self-demotion (`id === adminId` check)  
**Process:**
- Updates `profiles.is_admin = false`
- Removes from `admins` table
- Logs action to audit trail

### 2. System Analytics APIs

#### GET /api/admin/analytics
**Purpose:** Get comprehensive system analytics  
**Security:** ✅ Admin auth required  
**Metrics:**
- User statistics (total, new, active, by plan)
- Habit statistics (total, active, completions)
- Revenue analytics (total, monthly, by plan)
- Engagement metrics (retention, session duration)

### 3. System Settings APIs

#### GET /api/admin/settings
**Purpose:** Get system configuration settings  
**Security:** ✅ Admin auth required  
**Features:**
- Optional category filtering
- Returns all system settings with metadata

#### PUT /api/admin/settings
**Purpose:** Update existing system setting  
**Security:** ✅ Admin auth required  
**Validation:**
- Key and value required
- Updates timestamp and admin ID
- Logs action to audit trail

#### POST /api/admin/settings
**Purpose:** Create new system setting  
**Security:** ✅ Admin auth required  
**Validation:**
- Key (1-100 chars), value, category required
- Optional description and public flag
- Logs creation to audit trail

### 4. Badge Management APIs

#### GET /api/admin/badges
**Purpose:** Get all system badges  
**Security:** ✅ Admin auth required  
**Returns:** Complete badge catalog with metadata

#### POST /api/admin/badges
**Purpose:** Create new badge  
**Security:** ✅ Admin auth required  
**Validation Schema:**
- Name (1-100 chars), rarity (enum), category (enum)
- XP/coin rewards, requirements, purchasability
- Icon, description, time limits, sort order

### 5. Audit & Logging APIs

#### GET /api/admin/audit-logs
**Purpose:** Get admin action audit trail  
**Security:** ✅ Admin auth required  
**Features:**
- Pagination with configurable page size
- Filter by admin ID, action type, target type
- Date range filtering (startDate, endDate)
- Ordered by creation time (newest first)

### 6. Content Moderation APIs

#### Content Reports Management
**Purpose:** Handle user-reported content  
**Security:** ✅ Admin auth required  
**Capabilities:**
- View reported content by status
- Review and action reports
- Track moderation decisions

### 7. System Broadcast APIs

#### Announcement System
**Purpose:** Send system-wide announcements  
**Security:** ✅ Admin auth required  
**Features:**
- Target specific user tiers
- Set expiration dates
- Multiple announcement types

## Security Analysis

### ✅ Properly Secured Endpoints

1. **Admin Authentication:** All endpoints use `validateAdminAuth()` middleware
2. **Rate Limiting:** API rate limiting applied to all endpoints
3. **Input Validation:** Zod schemas validate all input data
4. **Audit Logging:** All admin actions logged with details
5. **Self-Protection:** Admin demotion prevents self-removal
6. **Service Client:** Uses elevated Supabase service key for admin operations

### ✅ Security Best Practices

1. **Principle of Least Privilege:** Admin verification on every request
2. **Audit Trail:** Complete logging of all administrative actions
3. **Input Sanitization:** Zod validation prevents injection attacks
4. **Error Handling:** Consistent error responses without information leakage
5. **Database Security:** Uses service client with proper permissions

## Oracle Cloud Migration Notes

### Database Considerations
- Admin tables (`admins`, `audit_logs`, `system_settings`) migrate to Oracle PostgreSQL
- Service client configuration needs Oracle connection string
- Audit logging continues with same schema

### Authentication Integration
- Keep Supabase Auth for admin JWT validation
- Admin status verification moves to Oracle database
- Service client uses Oracle for admin operations

### Performance Optimizations
- Index admin lookups on `user_id` and `is_active`
- Audit log pagination with proper indexing
- Analytics queries optimized for Oracle PostgreSQL

## Implementation Quality

**Rating:** ⭐⭐⭐⭐⭐ Excellent  
**Security:** ✅ All endpoints properly secured  
**Architecture:** ✅ Clean service layer separation  
**Validation:** ✅ Comprehensive input validation  
**Logging:** ✅ Complete audit trail  
**Error Handling:** ✅ Consistent error responses  

## Related Documentation

- [[03-apis/auth#Admin Authentication]] - Admin auth middleware
- [[05-security/checklist#Admin Security]] - Admin security requirements
- [[01-architecture/backend#Admin Service]] - Service layer architecture
- [[06-launch/checklist#Admin Setup]] - Oracle Cloud admin setup