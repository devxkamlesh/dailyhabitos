# Two-Factor Authentication (2FA) Implementation

**Status:** ✅ Backend Complete | ⚠️ Frontend Pending  
**Last Updated:** 2026-01-19  
**Security Level:** High

---

## Overview

Daily Habit OS implements TOTP (Time-based One-Time Password) 2FA compatible with:
- Google Authenticator
- Authy
- 1Password
- Microsoft Authenticator
- Any RFC 6238 compliant authenticator app

---

## Architecture

### Database Schema

**Table: `user_two_factor`**
```sql
- id: UUID (primary key)
- user_id: UUID (foreign key to user table)
- totp_secret: TEXT (encrypted with AES-256-GCM)
- backup_codes: TEXT[] (hashed with SHA-256)
- is_enabled: BOOLEAN
- is_verified: BOOLEAN
- enabled_at: TIMESTAMPTZ
- last_used_at: TIMESTAMPTZ
```

**Table: `user_two_factor_log`**
```sql
- id: UUID (primary key)
- user_id: UUID (foreign key)
- event_type: TEXT (enabled, disabled, verified, failed_attempt, backup_code_used)
- ip_address: TEXT
- user_agent: TEXT
- success: BOOLEAN
- metadata: JSONB
- created_at: TIMESTAMPTZ
```

### Security Features

#### 1. **Encryption at Rest**
- TOTP secrets encrypted with AES-256-GCM
- Random IV (12 bytes) per encryption
- Authentication tag prevents tampering
- Format: `iv:authTag:encryptedData` (hex-encoded)

#### 2. **Backup Codes**
- 10 backup codes generated during setup
- Format: `XXXX-XXXX` (8 characters, uppercase hex)
- Hashed with SHA-256 before storage
- One-time use (removed after validation)
- Can be regenerated with valid TOTP code

#### 3. **Constant-Time Comparison**
- All security-sensitive comparisons use `crypto.timingSafeEqual()`
- Prevents timing attacks on:
  - TOTP code validation
  - Backup code validation
  - Signature verification

#### 4. **Audit Logging**
- All 2FA events logged to `user_two_factor_log`
- Includes IP address and user agent
- Event types:
  - `enabled` - 2FA activated
  - `disabled` - 2FA deactivated
  - `verified` - Successful TOTP validation
  - `failed_attempt` - Invalid code attempt
  - `backup_code_used` - Backup code consumed
  - `backup_codes_regenerated` - New backup codes generated

#### 5. **Rate Limiting**
- All 2FA endpoints use `auth` rate limit tier
- Prevents brute force attacks on TOTP codes
- Returns 429 status when limit exceeded

---

## API Endpoints

### 1. Setup 2FA
**Endpoint:** `POST /api/auth/2fa/setup`  
**Auth:** Required (Bearer token or session cookie)  
**Rate Limit:** Yes

**Response:**
```json
{
  "success": true,
  "data": {
    "qrCode": "data:image/png;base64,...",
    "secret": "JBSWY3DPEHPK3PXP",
    "backupCodes": [
      "A1B2-C3D4",
      "E5F6-G7H8",
      ...
    ],
    "uri": "otpauth://totp/Daily%20Habit%20OS:user@example.com?secret=..."
  }
}
```

**Notes:**
- Returns QR code for easy scanning
- Returns plain-text secret for manual entry
- Returns backup codes (SAVE THESE!)
- 2FA not enabled until verification

### 2. Verify and Enable 2FA
**Endpoint:** `POST /api/auth/2fa/verify`  
**Auth:** Required  
**Rate Limit:** Yes

**Request:**
```json
{
  "code": "123456"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "enabled": true
  }
}
```

**Notes:**
- Validates TOTP code from authenticator app
- Enables 2FA on success
- Logs event to audit log

### 3. Validate 2FA During Login
**Endpoint:** `POST /api/auth/2fa/validate`  
**Auth:** Required (partial session after email/password)  
**Rate Limit:** Yes

**Request:**
```json
{
  "code": "123456"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "valid": true
  }
}
```

**Notes:**
- Called after successful email/password login
- Accepts TOTP code or backup code
- Backup codes are one-time use

### 4. Disable 2FA
**Endpoint:** `POST /api/auth/2fa/disable`  
**Auth:** Required  
**Rate Limit:** Yes

**Request:**
```json
{
  "code": "123456"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "disabled": true
  }
}
```

**Notes:**
- Requires valid TOTP code to disable
- Prevents unauthorized disabling
- Logs event to audit log

### 5. Regenerate Backup Codes
**Endpoint:** `POST /api/auth/2fa/regenerate-backup-codes`  
**Auth:** Required  
**Rate Limit:** Yes

**Request:**
```json
{
  "code": "123456"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "backupCodes": [
      "A1B2-C3D4",
      "E5F6-G7H8",
      ...
    ]
  }
}
```

**Notes:**
- Requires valid TOTP code
- Invalidates all existing backup codes
- Returns new set of 10 codes

### 6. Get 2FA Status
**Endpoint:** `GET /api/auth/2fa/status`  
**Auth:** Required  
**Rate Limit:** No

**Response:**
```json
{
  "success": true,
  "data": {
    "enabled": true,
    "verified": true,
    "backupCodesRemaining": 8,
    "lastUsed": "2026-01-19T10:30:00Z"
  }
}
```

---

## Login Flow with 2FA

### Standard Login (No 2FA)
```
1. POST /api/auth/login { email, password }
2. ✅ Success → Full session created
3. Redirect to dashboard
```

### Login with 2FA Enabled
```
1. POST /api/auth/login { email, password }
2. ✅ Success → Partial session created
   Response: { requiresTwoFactor: true }
3. Frontend shows 2FA input
4. POST /api/auth/2fa/validate { code }
5. ✅ Success → Full session activated
6. Redirect to dashboard
```

---

## Environment Variables

### Required for Production

**`TWO_FACTOR_ENCRYPTION_KEY`**
- **Purpose:** Encrypts TOTP secrets at rest
- **Format:** Base64-encoded 32-byte key
- **Generate:** `openssl rand -base64 32`
- **Rotation:** Quarterly (requires re-encryption of all secrets)
- **Storage:** Environment variable, KMS, or Vault

**Example:**
```bash
TWO_FACTOR_ENCRYPTION_KEY=YourBase64EncodedKeyHere==
```

### Fallback Behavior
If `TWO_FACTOR_ENCRYPTION_KEY` is not set:
- Development: Derives key from `SUPABASE_SERVICE_ROLE_KEY` (insecure)
- Production: Logs warning and uses derived key (NOT RECOMMENDED)

---

## Security Considerations

### ✅ Implemented
- [x] AES-256-GCM encryption for secrets
- [x] SHA-256 hashing for backup codes
- [x] Constant-time comparison for codes
- [x] Rate limiting on all endpoints
- [x] Audit logging for all events
- [x] IP address and user agent tracking
- [x] One-time use backup codes
- [x] TOTP time window tolerance (±30 seconds)

### ⚠️ Pending
- [ ] Mandatory 2FA for admin users
- [ ] 2FA recovery flow (email verification)
- [ ] Admin dashboard for 2FA statistics
- [ ] Encryption key rotation procedure
- [ ] Frontend UI implementation

### 🔴 Critical for Production
1. **Set `TWO_FACTOR_ENCRYPTION_KEY`** - Do not use derived key
2. **Enable mandatory 2FA for admins** - Protect privileged accounts
3. **Test backup code flow** - Ensure users can recover access
4. **Monitor failed attempts** - Alert on brute force attacks
5. **Document recovery procedure** - Support team needs process

---

## Testing

### Manual Testing Checklist
- [ ] Setup 2FA with QR code scan
- [ ] Setup 2FA with manual secret entry
- [ ] Verify TOTP code enables 2FA
- [ ] Login with 2FA (TOTP code)
- [ ] Login with 2FA (backup code)
- [ ] Backup code is consumed after use
- [ ] Regenerate backup codes
- [ ] Disable 2FA with valid code
- [ ] Rate limiting triggers on repeated attempts
- [ ] Audit log records all events

### Automated Testing
```bash
# Unit tests for 2FA service
npm run test:unit -- two-factor-service

# Integration tests for 2FA endpoints
npm run test:integration -- 2fa

# E2E tests for 2FA flow
npm run test:e2e -- 2fa-flow
```

---

## Troubleshooting

### Issue: "Invalid code" error
**Causes:**
- Time drift between server and authenticator app
- User entering code too slowly (30-second window)
- Wrong secret configured in authenticator

**Solutions:**
- Check server time: `date` (should be NTP-synced)
- Increase TOTP_WINDOW in service (currently 1 = ±30 seconds)
- Regenerate 2FA setup

### Issue: "Encryption key not set" warning
**Cause:** `TWO_FACTOR_ENCRYPTION_KEY` environment variable missing

**Solution:**
```bash
# Generate key
openssl rand -base64 32

# Add to .env.local
TWO_FACTOR_ENCRYPTION_KEY=<generated-key>

# Restart server
npm run dev
```

### Issue: Backup codes not working
**Causes:**
- Code already used (one-time use)
- Incorrect format (must include dash: XXXX-XXXX)
- Case sensitivity (codes are uppercase)

**Solutions:**
- Regenerate backup codes
- Ensure format is correct
- Check audit log for usage history

---

## Admin Enforcement (Pending Implementation)

### Requirements
1. Check if user has admin role (`user_admin_role` table)
2. On admin login, check if 2FA is enabled
3. If not enabled, redirect to mandatory 2FA setup
4. Block admin access until 2FA is configured

### Implementation Plan
```typescript
// In admin middleware
const isAdmin = await checkAdminRole(userId)
if (isAdmin) {
  const has2FA = await twoFactorService.isEnabled(userId)
  if (!has2FA) {
    return redirect('/admin/setup-2fa?required=true')
  }
}
```

---

## Monitoring & Alerts

### Metrics to Track
- 2FA adoption rate (% of users with 2FA enabled)
- Failed 2FA attempts per user
- Backup code usage frequency
- Time to complete 2FA setup

### Alerts to Configure
- **High Priority:** >10 failed 2FA attempts from same IP
- **Medium Priority:** Admin account without 2FA
- **Low Priority:** User regenerates backup codes >3 times/day

---

## References

- [RFC 6238 - TOTP](https://tools.ietf.org/html/rfc6238)
- [RFC 4226 - HOTP](https://tools.ietf.org/html/rfc4226)
- [OWASP 2FA Guidelines](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html)
- [otpauth Library](https://github.com/hectorm/otpauth)

---

**Next Steps:**
1. Implement frontend UI for 2FA setup
2. Implement frontend UI for 2FA validation
3. Add mandatory 2FA for admins
4. Create 2FA recovery flow
5. Write automated tests
6. Generate encryption key for production
7. Document support procedures
