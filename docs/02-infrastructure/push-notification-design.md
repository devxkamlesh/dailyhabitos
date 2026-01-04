# Push Notification System Design

## Overview

Push notification system for Daily Habit OS web application. Web Push for all notifications, Email only for important/infrequent updates.

## Status: IMPLEMENTED ✅

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Admin Panel                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │  Send Notif  │  │  Templates   │  │  Analytics           │   │
│  └──────────────┘  └──────────────┘  └──────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Notification Service                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │   Queue      │  │  Scheduler   │  │  Rate Limiter        │   │
│  │              │  │  (pg_cron)   │  │  (per user)          │   │
│  └──────────────┘  └──────────────┘  └──────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
                    ┌─────────┴─────────┐
                    ▼                   ▼
             ┌────────────┐      ┌────────────┐
             │  Web Push  │      │   Email    │
             │  (VAPID)   │      │  (Resend)  │
             │  frequent  │      │  important │
             └────────────┘      └────────────┘
```

---

## Notification Types

| Type | Trigger | Channel | Frequency |
|------|---------|---------|-----------|
| Habit Reminder | habit.reminder_time | Push | Daily per habit |
| Streak at Risk | 2h before midnight | Push | Daily if needed |
| Achievement | New achievement | Push | On event |
| Level Up | Level increase | Push | On event |
| Streak Milestone | 7,30,100,365 days | Push + Email | Rare |
| Weekly Summary | Monday 9am | Email | Weekly |
| Inactivity | 7+ days inactive | Email | Once |

---

## Database Schema

### Push Subscriptions

```sql
CREATE TABLE push_subscription (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  browser TEXT,
  os TEXT,
  is_active BOOLEAN DEFAULT true,
  last_used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, endpoint)
);
```

### Notification Templates

```sql
CREATE TABLE notification_template (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  icon TEXT DEFAULT '/icon-192.png',
  action_url TEXT,
  channel TEXT DEFAULT 'push',
  variables TEXT[],
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Notification Queue

```sql
CREATE TABLE notification_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  template_key TEXT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  icon TEXT,
  action_url TEXT,
  data JSONB DEFAULT '{}',
  channel TEXT DEFAULT 'push',
  priority TEXT DEFAULT 'normal',
  status TEXT DEFAULT 'pending',
  scheduled_at TIMESTAMPTZ DEFAULT NOW(),
  sent_at TIMESTAMPTZ,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## Service Worker (public/sw.js)

```javascript
self.addEventListener('push', (event) => {
  const data = event.data?.json() || {}
  
  event.waitUntil(
    self.registration.showNotification(data.title || 'Daily Habit OS', {
      body: data.body,
      icon: data.icon || '/icon-192.png',
      badge: '/badge-72.png',
      data: { url: data.url || '/dashboard', id: data.id },
      actions: [{ action: 'open', title: 'Open' }]
    })
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = event.notification.data?.url || '/dashboard'
  
  if (event.notification.data?.id) {
    fetch('/api/notifications/track', {
      method: 'POST',
      body: JSON.stringify({ id: event.notification.data.id, action: 'click' })
    })
  }
  
  event.waitUntil(
    clients.matchAll({ type: 'window' }).then(list => {
      for (const client of list) {
        if ('focus' in client) { client.navigate(url); return client.focus() }
      }
      return clients.openWindow(url)
    })
  )
})
```

---

## Environment Variables

```env
# VAPID Keys (npx web-push generate-vapid-keys)
NEXT_PUBLIC_VAPID_PUBLIC_KEY=your_public_key
VAPID_PRIVATE_KEY=your_private_key
VAPID_SUBJECT=mailto:support@dailyhabitos.online

# Email (Resend)
RESEND_API_KEY=re_xxxxx

# Cron
CRON_SECRET=your_cron_secret
```

---

## Setup Checklist

1. ✅ Run migration `030_push_notifications.sql`
2. ⬜ Generate VAPID keys: `npx web-push generate-vapid-keys`
3. ⬜ Add env vars: `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`
4. ⬜ Add Resend API key: `RESEND_API_KEY`
5. ⬜ Enable pg_cron in Supabase and add cron jobs
6. ⬜ Add icons: `/icon-192.png`, `/badge-72.png`
