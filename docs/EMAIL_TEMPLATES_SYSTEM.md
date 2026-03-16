# Email Templates System

**Created**: January 23, 2026  
**Status**: ✅ Complete

---

## Overview

Professional email template system with 6 pre-built templates for user notifications.

---

## Features

### 📧 Email Templates

1. **Welcome Email** 🎉
   - Sent when user signs up
   - Introduces the platform
   - Call-to-action to create first habit

2. **Habit Reminder** ⏰
   - Daily reminders for habits
   - Personalized with habit name and icon
   - Quick action button to mark complete

3. **Streak Milestone** 🔥
   - Celebrates streak achievements
   - Shows streak count
   - Motivational message

4. **Achievement Unlocked** 🏆
   - Badge/achievement notifications
   - Custom icon and name
   - Link to achievements page

5. **Weekly Summary** 📊
   - Weekly progress report
   - Stats: habits completed, streak days, perfect days
   - Link to full analytics

6. **Password Reset** 🔐
   - Secure password reset link
   - Expires in 1 hour
   - Security notice

---

## Admin Panel

### Preview & Test Templates

**Location**: `/admin/email-templates`

**Features:**
- Preview all templates
- Send test emails
- Open full preview in new tab
- Inline iframe preview

---

## Usage

### Send Emails Programmatically

```typescript
import * as emailService from '@/lib/email/notification-service'

// Welcome email
await emailService.sendWelcomeEmail(
  'user@example.com',
  'John Doe'
)

// Habit reminder
await emailService.sendHabitReminder(
  'user@example.com',
  'John Doe',
  'Morning Exercise',
  '🏃'
)

// Streak milestone
await emailService.sendStreakMilestone(
  'user@example.com',
  'John Doe',
  'Reading',
  30 // streak days
)

// Achievement
await emailService.sendAchievementUnlocked(
  'user@example.com',
  'John Doe',
  'Early Bird',
  '🌅'
)

// Weekly summary
await emailService.sendWeeklySummary(
  'user@example.com',
  'John Doe',
  {
    habitsCompleted: 42,
    streakDays: 7,
    perfectDays: 3
  }
)

// Password reset
await emailService.sendPasswordReset(
  'user@example.com',
  'John Doe',
  'https://dailyhabitos.online/reset-password?token=xxx'
)
```

---

## Template Design

### Features
- ✅ Responsive (mobile-friendly)
- ✅ Professional design
- ✅ Brand colors
- ✅ Clear call-to-actions
- ✅ Unsubscribe links
- ✅ Preheader text for better inbox preview

### Design System
- **Primary Color**: #6366f1 (Indigo)
- **Font**: System fonts (-apple-system, BlinkMacSystemFont, Segoe UI)
- **Max Width**: 600px
- **Border Radius**: 16px (cards), 8px (buttons)

---

## Files Created

1. `src/lib/email/templates.ts` - Email template functions
2. `src/lib/email/notification-service.ts` - Email sending service
3. `src/app/(admin)/admin/email-templates/page.tsx` - Admin preview page
4. `src/app/api/admin/email-templates/test/route.ts` - Test email API

---

## Integration Points

### Automatic Emails

These emails can be triggered automatically:

1. **Welcome Email** - On user signup
2. **Habit Reminder** - Via cron job (daily)
3. **Streak Milestone** - When streak reaches milestone (7, 30, 100 days)
4. **Achievement** - When badge is unlocked
5. **Weekly Summary** - Via cron job (weekly)
6. **Password Reset** - When user requests reset

### Example: Send Welcome Email on Signup

```typescript
// In signup API route
import { sendWelcomeEmail } from '@/lib/email/notification-service'

// After user is created
await sendWelcomeEmail(user.email, user.display_name || 'there')
```

---

## Testing

### Test from Admin Panel

1. Go to `/admin/email-templates`
2. Select a template
3. Enter your email
4. Click "Send"
5. Check your inbox

### Test via API

```bash
curl -X POST http://localhost:3000/api/admin/email-templates/test \
  -H "Content-Type: application/json" \
  -d '{"templateId": "welcome", "email": "test@example.com"}'
```

---

## Customization

### Add New Template

1. **Create template function** in `src/lib/email/templates.ts`:

```typescript
export function myCustomEmail(userName: string): EmailTemplate {
  const html = wrap(`
    <tr><td style="padding:32px">
      <h1>Custom Email</h1>
      <p>Hello ${userName}!</p>
    </td></tr>
  `)
  
  return {
    subject: 'Custom Email',
    html,
    preheader: 'This is a custom email'
  }
}
```

2. **Add service function** in `src/lib/email/notification-service.ts`:

```typescript
export async function sendCustomEmail(
  userEmail: string,
  userName: string
): Promise<NotificationResult> {
  const template = templates.myCustomEmail(userName)
  return await sendEmailNotification(userEmail, template.subject, template.html)
}
```

3. **Add to admin panel** in `src/app/(admin)/admin/email-templates/page.tsx`

---

## Best Practices

### Email Content
- Keep subject lines under 50 characters
- Use clear, actionable CTAs
- Personalize with user's name
- Include unsubscribe link
- Test on mobile devices

### Sending
- Respect user preferences
- Honor quiet hours
- Don't send too frequently
- Track engagement
- Handle bounces

### Compliance
- Include physical address (footer)
- Provide unsubscribe option
- Honor opt-outs immediately
- Follow CAN-SPAM Act
- GDPR compliant

---

## Next Steps

### Recommended Enhancements

1. **Email Analytics**
   - Track opens
   - Track clicks
   - A/B testing

2. **More Templates**
   - Subscription renewal
   - Payment confirmation
   - Friend request
   - Comment notification

3. **Template Editor**
   - Visual editor
   - Drag-and-drop
   - Save custom templates

4. **Scheduling**
   - Schedule emails
   - Drip campaigns
   - Automated sequences

---

## Summary

Complete email template system with 6 professional templates, admin preview panel, and easy integration. Ready for production use!
