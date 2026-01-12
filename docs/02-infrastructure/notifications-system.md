# Push Notification System Documentation

Complete guide for the Daily Habit OS notification system including Web Push, Email, and Cron Jobs.

## Overview

The notification system supports:
- **Web Push** - Browser push notifications (VAPID)
- **Email** - Transactional emails via Resend
- **Cron Jobs** - Scheduled notifications via Supabase pg_cron
- **Admin Dashboard** - Monitor, send, and manage notifications

---

## Environment Variables

Add these to your `.env.local` and Vercel dashboard:

```env
# Push Notifications (VAPID)
NEXT_PUBLIC_VAPID_PUBLIC_KEY=your_vapid_public_key
VAPID_PRIVATE_KEY=your_vapid_private_key
VAPID_SUBJECT=mailto:support@dailyhabitos.online

# Email (Resend)
RESEND_API_KEY=re_xxxxxxxxxxxx
RESEND_FROM_EMAIL=Daily Habit OS <onboarding@resend.dev>

# Cron Jobs
CRON_SECRET=your_cron_secret
```

---

## Database Tables

Run migration `030_push_notifications.sql` in Supabase:

| Table | Purpose |
|-------|---------|
| `push_subscription` | Browser push endpoints per user |
| `notification_template` | Reusable notification templates |
| `notification_queue` | Pending notifications to send |
| `notification_log` | Delivery tracking (sent/clicked/failed) |
| `user_notification_setting` | User preferences (quiet hours, toggles) |
| `email_template` | Email templates for transactional emails |

---

## Cron Jobs

### Available Cron Endpoints

| Endpoint | Schedule | Purpose |
|----------|----------|---------|
| `/api/cron/habit-reminders` | Every 5 min | Send reminders at habit's `reminder_time` |
| `/api/cron/streak-alerts` | Daily 10pm IST | Alert users about incomplete habits |
| `/api/cron/weekly-summary` | Monday 9am IST | Send weekly email summary |
| `/api/cron/process-notifications` | Every 1 min | Process notification queue |
| `/api/cron/plan-expiry-notifications` | Daily | Notify about expiring subscriptions |

### Setup Cron Jobs in Supabase

1. Enable extensions in Supabase SQL Editor:
```sql
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;
```

2. Schedule the jobs (see full SQL in PUSH_NOTIFICATION_SYSTEM.md)

---

## API Routes

### User APIs

| Route | Method | Purpose |
|-------|--------|---------|
| `/api/notifications/subscribe` | POST | Subscribe to push notifications |
| `/api/notifications/subscribe` | DELETE | Unsubscribe from push |
| `/api/notifications/test` | POST | Send test notification to self |
| `/api/notifications/track` | POST | Track notification clicks |
| `/api/notifications/stats` | GET | Get user's notification stats |

### Admin APIs

| Route | Method | Purpose |
|-------|--------|---------|
| `/api/admin/notifications` | GET | Get stats and recent logs |
| `/api/admin/notifications` | POST | Send notification to users |
| `/api/admin/notifications/queue` | GET | Get queue items |
| `/api/admin/notifications/queue` | DELETE | Clear pending queue |
| `/api/admin/notifications/retry` | POST | Retry failed notifications |

---

## File Structure

```
src/
├── lib/
│   ├── hooks/
│   │   └── use-push-notifications.ts
│   └── notifications/
│       ├── service.ts
│       └── email-templates.ts
├── app/
│   ├── api/
│   │   ├── notifications/
│   │   ├── admin/notifications/
│   │   └── cron/
│   └── (admin)/admin/notifications/page.tsx
├── components/features/settings/
│   └── NotificationSettings.tsx
public/
└── sw.js
```

---

## Notification Flow

### Push Notification Flow

1. User enables push in `/settings`
2. Browser requests permission
3. Service worker registers (`/sw.js`)
4. Subscription saved to `push_subscription` table
5. Cron jobs queue notifications to `notification_queue`
6. `process-notifications` cron sends via web-push
7. Delivery logged to `notification_log`

### Email Flow

1. User enables email in `/settings`
2. Cron job (e.g., weekly-summary) triggers
3. Email sent via Resend API
4. Delivery logged to `notification_log`

---

## Troubleshooting

### Push Not Working

1. Check VAPID keys in Vercel environment variables
2. Ensure `NEXT_PUBLIC_VAPID_PUBLIC_KEY` is set (client-side)
3. Check browser console for errors
4. Verify service worker is registered

### Cron Jobs Not Running

1. Check `cron.job` table in Supabase
2. Check `cron.job_run_details` for errors
3. Verify `pg_cron` and `pg_net` extensions are enabled
4. Check CRON_SECRET matches in env and SQL

### Emails Not Sending

1. Verify `RESEND_API_KEY` is set
2. Check domain verification in Resend dashboard
3. Check `notification_log` for error messages

---

## Security

- All cron endpoints require `CRON_SECRET` in Authorization header
- Admin endpoints check `user_admin_role` for `super_admin` or `admin`
- RLS policies restrict users to their own data
- Service role bypasses RLS for cron jobs
