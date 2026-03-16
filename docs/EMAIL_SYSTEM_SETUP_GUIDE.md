# Email System Setup Guide

**Date**: January 23, 2026  
**Email Provider**: Resend  
**Status**: Configured but needs API key

---

## Overview

The application uses **Resend** as the email service provider for:
- Transactional emails (notifications, alerts)
- Newsletter campaigns
- Admin broadcasts
- Weekly summaries
- Email verification

---

## Quick Setup

### 1. Get Resend API Key

1. Go to [https://resend.com](https://resend.com)
2. Sign up or log in
3. Navigate to **API Keys** section
4. Click **Create API Key**
5. Copy the key (starts with `re_`)

### 2. Configure Environment Variables

Add to your `.env.local` file:

```bash
# Email (Resend)
RESEND_API_KEY=re_your_actual_api_key_here
RESEND_FROM_EMAIL=Daily Habit OS <noreply@dailyhabitos.online>
```

**Important Notes:**
- For testing: Use `onboarding@resend.dev` (Resend's test email)
- For production: Use your verified domain email

### 3. Verify Your Domain (Production Only)

For production emails from your domain:

1. Go to Resend Dashboard → **Domains**
2. Click **Add Domain**
3. Enter your domain: `dailyhabitos.online`
4. Add the DNS records provided by Resend:
   - SPF record
   - DKIM record
   - DMARC record (optional but recommended)
5. Wait for verification (usually 5-15 minutes)
6. Update `RESEND_FROM_EMAIL` to use your domain

---

## Email Features Available

### 1. Admin Panel - Newsletter Campaigns

**Location**: `/admin/newsletter`

**Features:**
- View all subscribers
- Create email campaigns
- Send to all subscribers or filtered segments
- Track opens and clicks
- Manage unsubscribes

**How to Send:**
1. Navigate to `/admin/newsletter`
2. Click **Compose** tab
3. Fill in:
   - Campaign name
   - Subject line
   - Preview text
   - Email content (HTML supported)
4. Click **Create & Send Campaign**

### 2. Admin Panel - Test Email

**Location**: `/admin/notifications` → Test Email button

**Purpose**: Test email configuration

**How to Use:**
1. Go to `/admin/notifications`
2. Click **Test Email** button
3. Email sent to your admin account email
4. Check inbox to verify delivery

### 3. User Notifications

**Automatic Emails Sent:**
- Habit reminders
- Streak milestones
- Achievement unlocks
- Weekly summaries
- Account security alerts

**User Control:**
- Users can enable/disable email notifications in Settings
- Quiet hours respected
- Unsubscribe links included

### 4. Transactional Emails

**Sent Automatically:**
- Welcome email on signup
- Password reset
- Email verification
- Payment confirmations
- Subscription updates

---

## Email Templates

### Current Templates

Located in: `src/lib/notifications/service.ts`

**Basic Template Structure:**
```typescript
function generateEmailHtml(payload: NotificationPayload): string {
  return `
    <!DOCTYPE html>
    <html>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
      <div style="max-width: 480px; margin: 0 auto; background: white; padding: 32px;">
        <h1>${payload.title}</h1>
        <p>${payload.body}</p>
        ${payload.url ? `<a href="${appUrl}${payload.url}">Open App</a>` : ''}
      </div>
    </body>
    </html>
  `
}
```

### Custom Templates

For newsletter campaigns, you can use full HTML in the admin panel.

---

## API Endpoints

### Send Email Notification

```typescript
import { sendEmailNotification } from '@/lib/notifications/service'

const result = await sendEmailNotification(
  'user@example.com',
  'Email Subject',
  '<h1>HTML Content</h1>'
)

if (result.success) {
  console.log('Email sent!')
} else {
  console.error('Email failed:', result.error)
}
```

### Send to User (with settings check)

```typescript
import { sendNotificationToUser } from '@/lib/notifications/service'

await sendNotificationToUser(
  userId,
  {
    title: 'Notification Title',
    body: 'Notification message',
    url: '/habits',
  },
  'email' // or 'push' or 'both'
)
```

### Newsletter Campaign API

```bash
# Create campaign
POST /api/admin/newsletter/campaigns
{
  "name": "Campaign Name",
  "subject": "Email Subject",
  "preview_text": "Preview text",
  "content": "<html>...</html>",
  "segment": "all"
}

# Send campaign
POST /api/admin/newsletter/campaigns/[id]/send

# Get campaigns
GET /api/admin/newsletter/campaigns

# Get subscribers
GET /api/admin/newsletter/subscribers
```

---

## Testing Email Setup

### 1. Test with Resend Test Email

```bash
# In .env.local
RESEND_API_KEY=re_your_key
RESEND_FROM_EMAIL=Daily Habit OS <onboarding@resend.dev>
```

Send test email from admin panel → Should receive at your admin email

### 2. Check Resend Dashboard

1. Go to [Resend Dashboard](https://resend.com/emails)
2. View **Emails** tab
3. See all sent emails with status
4. Check delivery, opens, clicks

### 3. Test Different Email Types

```bash
# Test notification email
curl -X POST http://localhost:3000/api/admin/notifications/test-email

# Test newsletter
# Use admin panel at /admin/newsletter

# Test transactional
# Trigger by user action (signup, password reset, etc.)
```

---

## Email Limits

### Resend Free Tier
- **100 emails/day**
- **3,000 emails/month**
- All features included

### Resend Pro Tier ($20/month)
- **50,000 emails/month**
- $1 per 1,000 additional emails
- Custom domains
- Priority support

### Current Usage
Check in Resend Dashboard → **Usage**

---

## Troubleshooting

### Email Not Sending

**Check 1: API Key**
```bash
# Verify in .env.local
echo $RESEND_API_KEY
# Should start with "re_"
```

**Check 2: From Email**
```bash
# For testing
RESEND_FROM_EMAIL=Daily Habit OS <onboarding@resend.dev>

# For production (after domain verification)
RESEND_FROM_EMAIL=Daily Habit OS <noreply@dailyhabitos.online>
```

**Check 3: Server Logs**
```bash
# Look for errors
npm run dev
# Check console for "Email error:" messages
```

### Email Going to Spam

**Solutions:**
1. Verify your domain in Resend
2. Add SPF, DKIM, DMARC records
3. Use a professional from address
4. Include unsubscribe link
5. Avoid spam trigger words
6. Send from consistent IP/domain

### Domain Verification Failed

**Common Issues:**
- DNS records not propagated (wait 24-48 hours)
- Incorrect DNS record values
- Using subdomain instead of root domain
- Cloudflare proxy enabled (disable for verification)

**Fix:**
1. Check DNS records with: `dig TXT yourdomain.com`
2. Ensure exact match with Resend values
3. Wait for propagation
4. Re-verify in Resend dashboard

---

## Email Best Practices

### 1. Subject Lines
- Keep under 50 characters
- Avoid ALL CAPS
- No excessive punctuation!!!
- Personalize when possible

### 2. Content
- Mobile-responsive design
- Clear call-to-action
- Unsubscribe link (required by law)
- Plain text alternative
- Test before sending

### 3. Sending
- Don't send too frequently
- Respect user preferences
- Honor quiet hours
- Segment your audience
- Track engagement

### 4. Compliance
- Include physical address
- Provide unsubscribe option
- Honor opt-outs immediately
- Follow CAN-SPAM Act
- GDPR compliant (for EU users)

---

## Admin Panel Features

### Newsletter Management (`/admin/newsletter`)

**Subscribers Tab:**
- View all subscribers
- Filter by status (active, unsubscribed, bounced)
- Search by email or name
- Export subscriber list
- Remove subscribers

**Campaigns Tab:**
- View all campaigns
- See campaign stats (sent, opened, clicked)
- Track campaign performance
- Resend campaigns
- Delete campaigns

**Compose Tab:**
- Create new campaign
- Rich text editor
- Preview before sending
- Schedule for later (coming soon)
- A/B testing (coming soon)

### Email Templates (`/admin/emails`)

**Coming Soon:**
- Pre-built templates
- Template editor
- Variable placeholders
- Template preview
- Save custom templates

---

## Monitoring & Analytics

### Email Metrics

**Track in Resend Dashboard:**
- Delivery rate
- Open rate
- Click rate
- Bounce rate
- Spam complaints

**Track in App Database:**
```sql
-- Email logs
SELECT * FROM notification_log WHERE channel = 'email';

-- Campaign stats
SELECT * FROM newsletter_campaign;

-- Subscriber engagement
SELECT * FROM newsletter_subscriber;
```

### Performance Monitoring

**Key Metrics:**
- Delivery rate > 95%
- Open rate > 20%
- Click rate > 2%
- Bounce rate < 2%
- Unsubscribe rate < 0.5%

---

## Production Checklist

Before going live with email:

- [ ] Resend API key configured
- [ ] Domain verified in Resend
- [ ] SPF record added to DNS
- [ ] DKIM record added to DNS
- [ ] DMARC record added to DNS (optional)
- [ ] From email uses verified domain
- [ ] Test email sent successfully
- [ ] Unsubscribe link working
- [ ] Email templates tested on mobile
- [ ] Quiet hours feature tested
- [ ] User preferences respected
- [ ] Bounce handling configured
- [ ] Monitoring set up

---

## Environment Variables Reference

```bash
# Required
RESEND_API_KEY=re_your_api_key_here

# Optional (defaults shown)
RESEND_FROM_EMAIL=Daily Habit OS <onboarding@resend.dev>
NEXT_PUBLIC_APP_URL=http://localhost:3000
VAPID_SUBJECT=mailto:support@dailyhabitos.online
```

---

## Support & Resources

### Resend Documentation
- [Getting Started](https://resend.com/docs/introduction)
- [API Reference](https://resend.com/docs/api-reference)
- [Domain Verification](https://resend.com/docs/dashboard/domains/introduction)
- [Email Best Practices](https://resend.com/docs/knowledge-base/best-practices)

### Internal Documentation
- [Notification System](./low-level/notification-system.md)
- [Admin Panel Guide](./admin-panel-guide.md)
- [API Reference](./api-reference.md)

### Getting Help
- Resend Support: support@resend.com
- Resend Discord: [Join here](https://resend.com/discord)
- Documentation: [resend.com/docs](https://resend.com/docs)

---

## Summary

The email system is fully implemented and ready to use. Just add your Resend API key to `.env.local` and you can:

1. **Send test emails** from admin panel
2. **Create newsletter campaigns** at `/admin/newsletter`
3. **Send automated notifications** to users
4. **Track email performance** in Resend dashboard

For production, verify your domain in Resend and update the from email address.
