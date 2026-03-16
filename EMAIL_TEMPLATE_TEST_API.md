# Email Template Test API - Testing Documentation

**Date**: January 23, 2026  
**Endpoint**: `POST /api/admin/email-templates/test`  
**Status**: ✅ Tests Added to Postman Collection

---

## Overview

Added a new admin endpoint to test email templates by sending sample emails. This allows admins to preview and verify email templates before they're sent to users in production.

---

## API Endpoint

### Request Format

**Method**: `POST`  
**URL**: `/api/admin/email-templates/test`  
**Auth**: Bearer token (admin with 2FA)

**Body Parameters**:
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `templateId` | string | Yes | Template to test: "welcome", "habit-reminder", "streak-milestone", "achievement", "weekly-summary", "password-reset" |
| `email` | string | Yes | Email address to send test email to |

### Response Format

**Success Response** (200):
```json
{
  "success": true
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

## Available Templates

### 1. Welcome Email (`welcome`)
**Sample Data**:
- User Name: "Test User"

**Content**:
- Welcome message
- Getting started CTA
- Link to habits page

---

### 2. Habit Reminder (`habit-reminder`)
**Sample Data**:
- User Name: "Test User"
- Habit Name: "Morning Exercise"
- Habit Icon: "🏃"

**Content**:
- Reminder to complete habit
- Streak motivation
- Mark as done CTA

---

### 3. Streak Milestone (`streak-milestone`)
**Sample Data**:
- User Name: "Test User"
- Habit Name: "Reading"
- Streak: 30 days

**Content**:
- Congratulations message
- Streak achievement
- View progress CTA

---

### 4. Achievement Unlocked (`achievement`)
**Sample Data**:
- User Name: "Test User"
- Achievement Name: "Early Bird"
- Achievement Icon: "🌅"

**Content**:
- Achievement unlocked message
- Badge display
- View achievements CTA

---

### 5. Weekly Summary (`weekly-summary`)
**Sample Data**:
- User Name: "Test User"
- Habits Completed: 42
- Streak Days: 7
- Perfect Days: 3

**Content**:
- Weekly stats summary
- Progress visualization
- View full report CTA

---

### 6. Password Reset (`password-reset`)
**Sample Data**:
- User Name: "Test User"
- Reset URL: "https://dailyhabitos.online/reset-password?token=test"

**Content**:
- Password reset instructions
- Reset password CTA
- Security notice

---

## Postman Tests Added

I've added **10 comprehensive tests** to the Postman collection in a new "Email Templates API" section:

### Success Tests (6 tests)
1. ✅ Test Welcome Email
2. ✅ Test Habit Reminder Email
3. ✅ Test Streak Milestone Email
4. ✅ Test Achievement Email
5. ✅ Test Weekly Summary Email
6. ✅ Test Password Reset Email

### Validation Tests (3 tests)
7. ❌ Test Email - Missing Template ID
8. ❌ Test Email - Missing Email Address
9. ❌ Test Email - Invalid Template ID

### Security Test (1 test)
10. ❌ Test Email - Unauthorized

---

## Test Assertions

Each test includes:
- Status code verification (200 for success, 400/401 for errors)
- Response structure validation
- Success field verification
- Response time check (< 5 seconds)
- Error message validation for failure cases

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

#### Option 1: Run All Email Template Tests
1. Open Postman
2. Navigate to **Email Templates API** folder
3. Click **Run**
4. Select all 10 tests
5. Click **Run Email Templates API**

#### Option 2: Run Individual Tests
1. Open Postman
2. Navigate to specific test
3. Click **Send**
4. View test results

#### Option 3: Run via Newman (CLI)
```bash
npm install -g newman
newman run dailyhabitos/.postman.json \
  --folder "Email Templates API" \
  --env-var "base_url=http://localhost:3000" \
  --env-var "auth_token=YOUR_TOKEN_HERE"
```

---

## Expected Results

### Success Tests (6 tests)
- All should return 200 status
- All should have `success: true`
- Emails should be sent to test@example.com
- Response time should be < 5 seconds

### Validation Tests (3 tests)
- All should return 400 status
- All should have `success: false`
- Error messages should indicate the validation issue

### Security Test (1 test)
- Should return 401 status
- Should have `success: false`
- Error should be "Unauthorized"

---

## Implementation Details

### Endpoint Code
```typescript
// src/app/api/admin/email-templates/test/route.ts
export async function POST(request: NextRequest) {
  // 1. Validate admin auth with 2FA
  const authResult = await validateAdminAuth(request)
  
  // 2. Parse request body
  const { templateId, email } = await request.json()
  
  // 3. Validate required fields
  if (!templateId || !email) {
    return NextResponse.json({ error: 'Required fields missing' }, { status: 400 })
  }
  
  // 4. Send email based on template ID
  let result
  switch (templateId) {
    case 'welcome':
      result = await emailService.sendWelcomeEmail(email, 'Test User')
      break
    case 'habit-reminder':
      result = await emailService.sendHabitReminder(email, 'Test User', 'Morning Exercise', '🏃')
      break
    // ... other templates
    default:
      return NextResponse.json({ error: 'Invalid template ID' }, { status: 400 })
  }
  
  return NextResponse.json(result)
}
```

### Email Service Integration
The endpoint uses the `notification-service.ts` functions:
- `sendWelcomeEmail()`
- `sendHabitReminder()`
- `sendStreakMilestone()`
- `sendAchievementUnlocked()`
- `sendWeeklySummary()`
- `sendPasswordReset()`

Each function:
1. Generates HTML from template
2. Calls Resend API
3. Returns `{ success: boolean, error?: string }`

---

## Error Scenarios

### 400 Bad Request
**Causes**:
- Missing `templateId` parameter
- Missing `email` parameter
- Invalid `templateId` (not in allowed list)

**Response**:
```json
{
  "success": false,
  "error": "Template ID and email are required"
}
```

### 401 Unauthorized
**Causes**:
- No auth token provided
- Invalid or expired token
- User is not admin

**Response**:
```json
{
  "success": false,
  "error": "Unauthorized"
}
```

### 403 Forbidden
**Causes**:
- Admin user doesn't have 2FA enabled

**Response**:
```json
{
  "success": false,
  "error": "2FA_REQUIRED"
}
```

### 500 Internal Server Error
**Causes**:
- Email service failure
- Resend API error
- Network error

**Response**:
```json
{
  "success": false,
  "error": "Failed to send test email"
}
```

---

## Troubleshooting

### Test Failures

**401 Unauthorized**
- Check that `auth_token` is set correctly
- Verify token hasn't expired
- Ensure user has admin role

**403 Forbidden**
- Verify admin user has 2FA enabled
- Check 2FA is verified (not just enabled)

**500 Email Send Failed**
- Check RESEND_API_KEY in .env.local
- Verify Resend account is active
- Check Resend dashboard for errors
- Review server logs for detailed error

**Emails Not Received**
- Check spam folder
- Verify email address is correct
- Check Resend dashboard for delivery status
- Ensure Resend API key has send permissions

---

## Monitoring & Logging

### Server Logs
```bash
# Watch logs while running tests
npm run dev

# Look for:
✓ "Test email sent to test@example.com"
✗ "Test email error: error message"
```

### Resend Dashboard
1. Go to [Resend Dashboard](https://resend.com/emails)
2. View **Emails** tab
3. Check delivery status for test emails
4. Monitor rate limits

---

## Performance Expectations

| Test | Expected Response Time |
|------|----------------------|
| Welcome Email | < 3 seconds |
| Habit Reminder | < 3 seconds |
| Streak Milestone | < 3 seconds |
| Achievement | < 3 seconds |
| Weekly Summary | < 3 seconds |
| Password Reset | < 3 seconds |
| Validation Errors | < 500ms |
| Unauthorized | < 500ms |

**Note**: Response time depends on:
- Email service latency
- Network conditions
- Resend API performance

---

## Related Files

### Created
- `src/app/api/admin/email-templates/test/route.ts` - New endpoint

### Modified
- `dailyhabitos/.postman.json` - Added 10 tests

### Related
- `src/lib/email/notification-service.ts` - Email sending functions
- `src/lib/email/templates.ts` - Email HTML templates
- `src/lib/notifications/service.ts` - Core notification service

---

## Related Documentation

- [Email System Setup Guide](./docs/EMAIL_SYSTEM_SETUP_GUIDE.md)
- [Email Templates](./src/lib/email/templates.ts)
- [Admin 2FA Error Handling](./docs/ADMIN_2FA_ERROR_HANDLING.md)
- [Broadcast API Tests](./BROADCAST_API_TESTS.md)

---

## Usage Example

### From Admin Panel
1. Navigate to `/admin/email-templates`
2. Select a template to preview
3. Enter your email address
4. Click "Send Test Email"
5. Check your inbox

### From Postman
1. Open "Email Templates API" folder
2. Select "Test Welcome Email"
3. Update email address if needed
4. Click "Send"
5. Verify 200 response
6. Check email inbox

### From cURL
```bash
curl -X POST http://localhost:3000/api/admin/email-templates/test \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "templateId": "welcome",
    "email": "your-email@example.com"
  }'
```

---

## Summary

Added a new admin endpoint for testing email templates with:

- **10 comprehensive tests** in Postman collection
- **6 template types** supported
- **Validation** for required fields and template IDs
- **Admin authentication** with 2FA requirement
- **Error handling** for all failure scenarios
- **Sample data** for realistic email previews

The tests are ready to run and will help ensure email templates work correctly before sending to users.

---

**Status**: ✅ Tests Complete  
**Collection**: `dailyhabitos/.postman.json`  
**Location**: Email Templates API (10 tests)  
**Ready for**: QA Testing
