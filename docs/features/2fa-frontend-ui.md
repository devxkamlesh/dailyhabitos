---
feature_id: FEAT-069
name: 2FA Frontend UI
type: user
status: in-progress
priority: high
version: 1.1.0
created_at: 2026-01-20
last_updated: 2026-01-20
owner: Kiro (automated)
reviewed_by: null
risk_level: medium
security_impact: high
performance_impact: low
database_changes: no
api_changes: no
frontend_changes: yes
admin_panel_changes: no
dependencies:
  - FEAT-002 (2FA Backend)
tags:
  - security
  - authentication
  - 2fa
  - frontend
---

# Feature Overview

Complete frontend user interface for Two-Factor Authentication (2FA) setup, validation, and management. Provides users with an intuitive flow to enable TOTP-based 2FA using authenticator apps like Google Authenticator, Authy, or 1Password.

## Business Value

- **Security Enhancement**: Protects user accounts from unauthorized access
- **User Trust**: Demonstrates commitment to security
- **Compliance**: Meets security requirements for sensitive applications
- **Competitive Advantage**: Premium security feature

## User Problems Solved

1. Account security concerns
2. Need for additional authentication layer
3. Protection against password theft
4. Secure account recovery options

---

# User Flow

## Setup Flow

```
1. User navigates to Settings → Security
2. Clicks "Enable Two-Factor Authentication"
3. System generates QR code and secret
4. User scans QR code with authenticator app
   OR manually enters secret
5. System displays 10 backup codes
6. User saves backup codes (downloads/copies)
7. User enters verification code from app
8. System validates code and enables 2FA
9. Success confirmation shown
```

## Login Flow (2FA Enabled)

```
1. User enters email/password
2. System validates credentials
3. System detects 2FA is enabled
4. Shows 2FA validation modal
5. User enters 6-digit code
   OR enters backup code
6. System validates code
7. Success → Full session created
8. Redirect to dashboard
```

## Management Flow

```
1. User navigates to Settings → Security
2. Views 2FA status (enabled/disabled)
3. Can perform actions:
   - View remaining backup codes count
   - Regenerate backup codes
   - Disable 2FA (requires code)
```

---

# Frontend Design

## Components

### 1. TwoFactorSetup Component
**Location**: `src/components/features/settings/TwoFactorSetup.tsx`

**Features**:
- QR code display
- Manual secret entry option
- Backup codes display with download/copy
- Verification code input
- Step-by-step wizard UI
- Loading states
- Error handling

**Props**:
```typescript
interface TwoFactorSetupProps {
  onComplete: () => void
  onCancel: () => void
}
```

### 2. TwoFactorValidation Component
**Location**: `src/components/features/settings/TwoFactorValidation.tsx`

**Features**:
- 6-digit code input (auto-focus, auto-submit)
- Backup code option toggle
- "Trust this device" checkbox (future)
- Error messages
- Loading state
- Resend option (if applicable)

**Props**:
```typescript
interface TwoFactorValidationProps {
  onSuccess: () => void
  onCancel?: () => void
  mode: 'login' | 'verify' | 'disable'
}
```

### 3. TwoFactorManagement Component
**Location**: `src/components/features/settings/TwoFactorManagement.tsx`

**Features**:
- 2FA status indicator
- Enable/disable toggle
- Backup codes remaining count
- Regenerate backup codes button
- Last used timestamp
- Security recommendations

**Props**:
```typescript
interface TwoFactorManagementProps {
  userId: string
}
```

### 4. BackupCodesDisplay Component
**Location**: `src/components/features/settings/BackupCodesDisplay.tsx`

**Features**:
- Grid display of backup codes
- Copy all button
- Download as text file
- Print option
- Warning about saving codes
- Checkbox confirmation

**Props**:
```typescript
interface BackupCodesDisplayProps {
  codes: string[]
  onConfirm: () => void
}
```

## Pages

### 1. Security Settings Page
**Location**: `src/app/(app)/settings/security/page.tsx`

**Sections**:
- Two-Factor Authentication card
- Session Management
- Login History
- Security Recommendations

### 2. 2FA Setup Page (Modal/Drawer)
**Location**: `src/app/(app)/settings/security/2fa/setup/page.tsx`

**Flow**:
1. Introduction screen
2. QR code display
3. Backup codes display
4. Verification
5. Success confirmation

---

# API Integration

## Endpoints Used

### Setup Flow
```typescript
// 1. Initialize setup
POST /api/auth/2fa/setup
Response: { qrCode, secret, backupCodes, uri }

// 2. Verify and enable
POST /api/auth/2fa/verify
Body: { code: string }
Response: { enabled: true }
```

### Login Flow
```typescript
// Validate during login
POST /api/auth/2fa/validate
Body: { code: string }
Response: { valid: true }
```

### Management
```typescript
// Get status
GET /api/auth/2fa/status
Response: { enabled, verified, backupCodesRemaining, lastUsed }

// Regenerate backup codes
POST /api/auth/2fa/regenerate-backup-codes
Body: { code: string }
Response: { backupCodes: string[] }

// Disable 2FA
POST /api/auth/2fa/disable
Body: { code: string }
Response: { disabled: true }
```

---

# Security Considerations

## Frontend Security

1. **No Secret Storage**: Never store TOTP secret in localStorage/sessionStorage
2. **Secure Code Input**: Clear input after submission
3. **Rate Limiting**: Show rate limit errors gracefully
4. **HTTPS Only**: Enforce HTTPS for all 2FA operations
5. **No Autocomplete**: Disable autocomplete on code inputs

## User Education

1. **Backup Codes Warning**: Emphasize importance of saving codes
2. **App Recommendations**: Suggest trusted authenticator apps
3. **Recovery Process**: Explain what happens if device is lost
4. **Security Benefits**: Educate on why 2FA matters

## Error Handling

1. **Invalid Code**: Clear, actionable error message
2. **Expired Code**: Explain 30-second window
3. **Rate Limited**: Show cooldown timer
4. **Network Error**: Retry mechanism
5. **Already Enabled**: Redirect to management

---

# Performance Considerations

## Optimization

1. **QR Code Generation**: Server-side (already implemented)
2. **Code Validation**: Debounce input (prevent spam)
3. **Image Loading**: Lazy load QR code
4. **Modal Performance**: Use React.lazy for modals
5. **State Management**: Local state (no global store needed)

## Metrics

- Time to complete setup: Target < 2 minutes
- Code validation latency: Target < 500ms
- QR code load time: Target < 1 second

---

# Accessibility

## WCAG 2.1 AA Compliance

1. **Keyboard Navigation**: Full keyboard support
2. **Screen Readers**: ARIA labels on all inputs
3. **Focus Management**: Proper focus trapping in modals
4. **Color Contrast**: 4.5:1 minimum ratio
5. **Error Announcements**: Live regions for errors

## Specific Considerations

- QR code alt text: "Two-factor authentication QR code"
- Manual entry option: Always available
- Large touch targets: 44x44px minimum
- Clear instructions: Simple, concise language

---

# Testing Strategy

## Unit Tests

```typescript
// TwoFactorSetup.test.tsx
- Renders QR code correctly
- Shows backup codes
- Validates code input format
- Handles API errors
- Calls onComplete on success

// TwoFactorValidation.test.tsx
- Accepts 6-digit codes
- Accepts backup codes (XXXX-XXXX)
- Shows error on invalid code
- Disables submit while loading
- Auto-submits on 6 digits

// BackupCodesDisplay.test.tsx
- Displays all codes
- Copy functionality works
- Download creates file
- Requires confirmation
```

## Integration Tests

```typescript
// 2FA Setup Flow
1. Navigate to security settings
2. Click enable 2FA
3. Verify QR code displayed
4. Enter valid code
5. Verify 2FA enabled
6. Check status updated

// 2FA Login Flow
1. Login with 2FA-enabled account
2. Verify 2FA modal shown
3. Enter valid code
4. Verify redirected to dashboard

// 2FA Management
1. View 2FA status
2. Regenerate backup codes
3. Disable 2FA
4. Verify status updated
```

## E2E Tests

```typescript
// Complete 2FA Journey
1. Create new account
2. Enable 2FA
3. Logout
4. Login with 2FA
5. Regenerate backup codes
6. Disable 2FA
```

---

# Migration Plan

## Rollout Strategy

### Phase 1: Soft Launch (Week 1)
- Deploy to staging
- Internal testing
- Fix critical bugs
- Performance validation

### Phase 2: Beta (Week 2)
- Enable for 10% of users
- Monitor adoption rate
- Collect feedback
- Monitor error rates

### Phase 3: General Availability (Week 3)
- Enable for all users
- Announce via email/blog
- Update documentation
- Monitor support tickets

## Feature Flags

```typescript
// Feature flag for 2FA UI
const ENABLE_2FA_UI = process.env.NEXT_PUBLIC_ENABLE_2FA_UI === 'true'

// Gradual rollout
const user2FAEnabled = ENABLE_2FA_UI && (
  user.isAdmin || 
  user.isBetaTester || 
  Math.random() < 0.1 // 10% rollout
)
```

---

# Monitoring & Metrics

## Key Metrics

1. **Adoption Rate**: % of users with 2FA enabled
2. **Setup Completion Rate**: % who complete setup after starting
3. **Setup Time**: Average time to complete setup
4. **Validation Success Rate**: % of successful code validations
5. **Backup Code Usage**: Frequency of backup code usage
6. **Support Tickets**: 2FA-related support requests

## Alerts

- **High Priority**: Setup completion rate < 50%
- **Medium Priority**: Validation success rate < 90%
- **Low Priority**: Setup time > 5 minutes

## Analytics Events

```typescript
// Track user actions
analytics.track('2FA Setup Started')
analytics.track('2FA Setup Completed', { duration: 120 })
analytics.track('2FA Setup Abandoned', { step: 'verification' })
analytics.track('2FA Validation Success')
analytics.track('2FA Validation Failed', { reason: 'invalid_code' })
analytics.track('2FA Disabled')
analytics.track('Backup Codes Regenerated')
```

---

# Rollback Plan

## Criteria for Rollback

1. Setup completion rate < 30%
2. Critical security vulnerability discovered
3. High error rate (> 10%)
4. Negative user feedback (> 50%)

## Rollback Procedure

```bash
# 1. Disable feature flag
NEXT_PUBLIC_ENABLE_2FA_UI=false

# 2. Redeploy
vercel --prod

# 3. Notify users
# Send email to users who enabled 2FA

# 4. Keep backend active
# Users with 2FA can still use it via API
```

## Data Preservation

- All 2FA data remains in database
- Users can still validate via API
- Re-enable UI when issues resolved

---

# Open Questions

1. **Device Trust**: Should we implement "trust this device" feature?
   - **Decision**: Phase 2 feature, not MVP

2. **Recovery Flow**: What if user loses device AND backup codes?
   - **Decision**: Email-based recovery (future feature)

3. **Mandatory 2FA**: Should we force 2FA for all users?
   - **Decision**: Optional for users, mandatory for admins

4. **SMS Backup**: Should we support SMS as backup method?
   - **Decision**: No, TOTP only (SMS is less secure)

---

# Related Features

- **FEAT-002**: 2FA Backend (dependency)
- **FEAT-001**: Email/Password Authentication
- **FEAT-022**: User Settings
- **FEAT-023**: Session Management
- **FEAT-073**: Refresh Token Rotation (future)

---

# References

- [2FA Implementation Guide](../2FA_IMPLEMENTATION.md)
- [Security Audit Checklist](../SECURITY_AUDIT_CHECKLIST.md)
- [OWASP 2FA Guidelines](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html)
- [RFC 6238 - TOTP](https://tools.ietf.org/html/rfc6238)

---

## Document Metadata

```yaml
document:
  generated_by: Kiro AI
  generation_mode: autonomous
  confidence_level: high
  source_analysis:
    - 2FA backend implementation
    - API endpoints
    - security requirements
    - UX best practices
  verification_status: pending
  related_features:
    - FEAT-002
    - FEAT-001
    - FEAT-022
    - FEAT-023
  change_log:
    - date: 2026-01-20
      author: Kiro
      change: Initial creation
  hash: auto-generated
  signature: kiro-system-v1
```
