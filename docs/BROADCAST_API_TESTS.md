# Broadcast API Tests - Documentation

**Date**: January 23, 2026  
**Endpoint**: `POST /api/admin/broadcast/send`  
**Status**: ✅ Tests Added to Postman Collection

---

## Overview

Added comprehensive tests for the new admin broadcast email endpoint to the Postman collection. The endpoint allows admins to send emails to users with three recipient options: all users, active newsletter subscribers, or a custom email list.

---

## Tests Added

### 1. Send Broadcast - Custom Emails ✅
**Purpose**: Test sending to a custom list of email addresses

**Request Body**:
```json
{
  "subject": "Test Broadcast - Custom List",
  "message": "<p>This is a test broadcast email...</p>",
  "recipient": "custom",
  "customEmails": ["test1@example.com", "test2@example.com"]
}
```

**Assertions**:
- Status code is 200
- Response has success field (true)
- Response includes email statistics (sent, failed, total)
- Total equals sent plus failed
- Custom email list processed correctly (total = 2)
- Response time < 10 seconds

---

### 2. Send Broadcast - All Users ✅
**Purpose**: Test sending to all non-banned users

**Request Body**:
```json
{
  "subject": "Important Announcement",
  "message": "<h2>Hello Everyone!</h2><p>This is an important announcement...</p>",
  "recipient": "all"
}
```

**Assertions**:
- Status code is 200
- Response has success field (true)
- Broadcast sent to multiple users (total >= 1)
- Batch processing working (sent + failed = total)
- HTML email template generated

**Notes**:
- Sends to all users where `is_banned = false`
- Processes emails in batches of 10
- 1 second delay between batches to avoid rate limits

---

### 3. Send Broadcast - Active Subscribers ✅
**Purpose**: Test sending to active newsletter subscribers only

**Request Body**:
```json
{
  "subject": "Newsletter Update",
  "message": "<p>Dear Subscriber,</p><p>Here's what's new...</p>",
  "recipient": "active"
}
```

**Assertions**:
- Status code is 200
- Response has success field (true)
- Newsletter subscriber filtering works
- Email statistics returned

**Notes**:
- Queries `newsletter_subscriber` table
- Filters by `status = 'active'` AND `is_verified = true`

---

### 4. Send Broadcast - Missing Subject ❌
**Purpose**: Test validation for required subject field

**Request Body**:
```json
{
  "message": "Test message without subject",
  "recipient": "custom",
  "customEmails": ["test@example.com"]
}
```

**Assertions**:
- Status code is 400
- Response indicates validation error
- Error message includes "Subject" and "required"

---

### 5. Send Broadcast - Missing Message ❌
**Purpose**: Test validation for required message field

**Request Body**:
```json
{
  "subject": "Test Subject",
  "recipient": "custom",
  "customEmails": ["test@example.com"]
}
```

**Assertions**:
- Status code is 400
- Response indicates validation error
- Error message includes "message" and "required"

---

### 6. Send Broadcast - No Recipients Found ❌
**Purpose**: Test handling of empty recipient list

**Request Body**:
```json
{
  "subject": "Test Subject",
  "message": "Test message",
  "recipient": "custom",
  "customEmails": []
}
```

**Assertions**:
- Status code is 400
- Response indicates no recipients found
- Error message: "No recipients found"

---

### 7. Send Broadcast - Unauthorized ❌
**Purpose**: Test authentication requirement

**Request**: No auth token provided

**Assertions**:
- Status code is 401
- Response indicates unauthorized
- Error message: "Unauthorized"

**Notes**:
- Endpoint requires admin authentication
- Admin must have 2FA enabled
- Uses `validateAdminAuth` middleware

---

## API Endpoint Details

### Request Format

**Method**: `POST`  
**URL**: `/api/admin/broadcast/send`  
**Auth**: Bearer token (admin with 2FA)

**Body Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `subject` | string | Yes | Email subject line |
| `message` | string | Yes | Email body (HTML supported) |
| `recipient` | string | Yes | Recipient type: "all", "active", or "custom" |
| `customEmails` | string[] | Conditional | Required if recipient = "custom" |

### Response Format

**Success Response** (200):
```json
{
  "success": true,
  "sent": 10,
  "failed": 0,
  "total": 10
}
```

**Error Response** (400/401/500):
```json
{
  "success": false,
  "error": "Error message"
}
```

---

## Email Template

The endpoint generates a responsive HTML email with:

- **Header**: Subject line as H1
- **Body**: User's message (HTML supported)
- **CTA Button**: "Visit Daily Habit OS" link
- **Footer**: Manage preferences link
- **Styling**: Apple-style design with gradient colors

**Template Structure**:
```html
<!DOCTYPE html>
<html>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f7; padding: 40px 20px;">
  <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; padding: 32px;">
    <h1>${subject}</h1>
    <div>${message}</div>
    <a href="${APP_URL}">Visit Daily Habit OS</a>
    <p>Daily Habit OS • <a href="${APP_URL}/settings">Manage preferences</a></p>
  </div>
</body>
</html>
```

---

## Batch Processing

The endpoint processes emails in batches to avoid rate limits:

- **Batch Size**: 10 emails per batch
- **Delay**: 1 second between batches
- **Parallel Processing**: Uses `Promise.all()` within each batch
- **Error Handling**: Continues processing even if some emails fail

**Example Flow**:
```
Total: 25 emails
Batch 1: Emails 1-10 → Process → Wait 1s
Batch 2: Emails 11-20 → Process → Wait 1s
Batch 3: Emails 21-25 → Process → Done
```

---

## Recipient Options

### 1. All Users (`recipient: "all"`)
**Query**:
```sql
SELECT email FROM "user" WHERE is_banned = false
```

**Use Case**: System-wide announcements, important updates

---

### 2. Active Subscribers (`recipient: "active"`)
**Query**:
```sql
SELECT email FROM newsletter_subscriber 
WHERE status = 'active' AND is_verified = true
```

**Use Case**: Newsletter campaigns, subscriber-only content

---

### 3. Custom List (`recipient: "custom"`)
**Input**: Array of email addresses

**Use Case**: Targeted campaigns, specific user groups

---

## Security & Authentication

### Admin Authentication Required
- Endpoint uses `validateAdminAuth` middleware
- Requires valid JWT token
- Admin must have 2FA enabled and verified
- Returns 401 if not authenticated
- Returns 403 if 2FA not enabled

### Rate Limiting
- Batch processing prevents overwhelming email service
- 1 second delay between batches
- Resend free tier: 100 emails/day, 3000/month

---

## Error Scenarios

### 1. Missing Required Fields
**Status**: 400  
**Error**: "Subject and message are required"

### 2. No Recipients Found
**Status**: 400  
**Error**: "No recipients found"

**Causes**:
- Empty custom email list
- No active subscribers (for "active" option)
- All users banned (for "all" option)

### 3. Unauthorized Access
**Status**: 401  
**Error**: "Unauthorized"

**Causes**:
- No auth token provided
- Invalid or expired token

### 4. 2FA Required
**Status**: 403  
**Error**: "2FA_REQUIRED"

**Cause**: Admin user doesn't have 2FA enabled

### 5. Email Service Failure
**Status**: 500  
**Error**: "Failed to send broadcast"

**Causes**:
- Resend API key not configured
- Network error
- Email service down

---

## Running the Tests

### Prerequisites

1. **API Server Running**:
   ```bash
   cd dailyhabitos
   npm run dev
   ```

2. **Admin User with 2FA**:
   - Create admin user
   - Enable 2FA in Settings → Security
   - Get auth token from browser cookies

3. **Email Service Configured**:
   ```bash
   # In .env.local
   RESEND_API_KEY=re_your_key_here
   RESEND_FROM_EMAIL=Daily Habit OS <onboarding@resend.dev>
   ```

4. **Postman Setup**:
   - Import collection: `dailyhabitos/.postman.json`
   - Set environment variables:
     - `base_url`: `http://localhost:3000`
     - `auth_token`: Your admin JWT token

---

### Running Tests

#### Option 1: Run All Broadcast Tests
1. Open Postman
2. Navigate to **Admin API** → Broadcast tests
3. Select all 7 tests
4. Click **Run**

#### Option 2: Run Individual Tests
1. Open Postman
2. Navigate to specific test
3. Click **Send**
4. View test results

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

### Success Tests (3 tests)
- ✅ Send Broadcast - Custom Emails
- ✅ Send Broadcast - All Users
- ✅ Send Broadcast - Active Subscribers

**Expected**: All pass with 200 status

### Validation Tests (3 tests)
- ❌ Send Broadcast - Missing Subject
- ❌ Send Broadcast - Missing Message
- ❌ Send Broadcast - No Recipients Found

**Expected**: All return 400 status with appropriate error messages

### Security Test (1 test)
- ❌ Send Broadcast - Unauthorized

**Expected**: Returns 401 status

---

## Performance Expectations

| Test | Expected Response Time |
|------|----------------------|
| Custom Emails (2 recipients) | < 5 seconds |
| All Users (10-50 users) | < 15 seconds |
| Active Subscribers | < 10 seconds |
| Validation Errors | < 500ms |
| Unauthorized | < 500ms |

**Note**: Response time depends on:
- Number of recipients
- Email service latency
- Network conditions
- Batch processing delays

---

## Troubleshooting

### Test Failures

**401 Unauthorized**
- Check that `auth_token` is set correctly
- Verify token hasn't expired (tokens expire after 1 hour)
- Ensure user has admin role

**403 Forbidden**
- Verify admin user has 2FA enabled
- Check 2FA is verified (not just enabled)
- Review admin role assignment

**500 Email Send Failed**
- Check RESEND_API_KEY in .env.local
- Verify Resend account is active
- Check Resend dashboard for errors
- Review server logs for detailed error

**Slow Response Times**
- Check network connection
- Verify email service is responsive
- Monitor Resend API status
- Check server resources

---

## Monitoring & Logging

### Server Logs
```bash
# Watch logs while running tests
npm run dev

# Look for:
✓ "Broadcast sent to X users"
✗ "Failed to send to email@example.com: error"
✗ "Broadcast error: error message"
```

### Resend Dashboard
1. Go to [Resend Dashboard](https://resend.com/emails)
2. View **Emails** tab
3. Check delivery status
4. Monitor rate limits

---

## Related Documentation

- [Email System Setup Guide](./docs/EMAIL_SYSTEM_SETUP_GUIDE.md)
- [Admin 2FA Error Handling](./docs/ADMIN_2FA_ERROR_HANDLING.md)
- [Admin User Search Fix](./docs/ADMIN_USER_SEARCH_FIX.md)
- [Broadcast Page UI](./src/app/(admin)/admin/broadcast/page.tsx)
- [Broadcast API Route](./src/app/api/admin/broadcast/send/route.ts)

---

## Summary

Added 7 comprehensive tests to the Postman collection for the new broadcast email endpoint:

- **3 Success Tests**: Custom emails, all users, active subscribers
- **3 Validation Tests**: Missing subject, missing message, no recipients
- **1 Security Test**: Unauthorized access

All tests include detailed assertions and verify:
- Response structure
- Email statistics
- Batch processing
- Error handling
- Authentication requirements

The tests are ready to run and will help ensure the broadcast endpoint works correctly in all scenarios.

---

**Status**: ✅ Tests Complete  
**Collection**: `dailyhabitos/.postman.json`  
**Location**: Admin API → Broadcast Tests (7 tests)  
**Ready for**: QA Testing
