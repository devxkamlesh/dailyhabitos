# Domain Setup Guide: dailyhabitos.online

## ✅ Code Changes Completed

All hardcoded URLs have been updated in the codebase:
- `src/lib/notifications/email-templates.ts` - All email template URLs
- `src/lib/notifications/service.ts` - Email HTML generation
- `src/app/api/admin/notifications/test-email/route.ts` - Test email URLs
- `src/app/api/auth/reset-password/route.ts` - Allowed origins whitelist
- `next.config.mjs` - CORS configuration
- `.env.local.example` - Documentation updated
- `supabase/migrations-v2/028_pg_cron_setup.sql` - Cron job URLs
- `supabase/migrations-v2/030_push_notifications.sql` - Cron job URLs

---

## 1. Vercel Domain Configuration

### Add Custom Domain
1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Select your project → Settings → Domains
3. Add `dailyhabitos.online`
4. Add `www.dailyhabitos.online` (optional, redirects to main)

### DNS Records (at your domain registrar)
Add these DNS records:

| Type | Name | Value |
|------|------|-------|
| A | @ | 76.76.21.21 |
| CNAME | www | cname.vercel-dns.com |

Wait 5-30 minutes for DNS propagation.

---

## 2. Environment Variables (Vercel)

Update in Vercel Dashboard → Settings → Environment Variables:

```
NEXT_PUBLIC_APP_URL=https://dailyhabitos.online
VAPID_SUBJECT=mailto:support@dailyhabitos.online
RESEND_FROM_EMAIL=Daily Habit OS <noreply@dailyhabitos.online>
```

---

## 3. Email Setup with Resend

### Step 1: Add Domain to Resend
1. Go to [Resend Dashboard](https://resend.com/domains)
2. Click "Add Domain"
3. Enter: `dailyhabitos.online`

### Step 2: Add DNS Records for Email
Resend will give you these records to add:

| Type | Name | Value |
|------|------|-------|
| TXT | @ | v=spf1 include:_spf.resend.com ~all |
| CNAME | resend._domainkey | (provided by Resend) |
| MX | @ | feedback-smtp.us-east-1.amazonses.com (priority 10) |

### Step 3: Verify Domain
Click "Verify" in Resend dashboard after adding DNS records.

### Step 4: Update Environment Variable
```
RESEND_FROM_EMAIL=Daily Habit OS <noreply@dailyhabitos.online>
```

---

## 4. Supabase Configuration

### Update Auth Redirect URLs
1. Go to Supabase Dashboard → Authentication → URL Configuration
2. Update Site URL: `https://dailyhabitos.online`
3. Add to Redirect URLs:
   - `https://dailyhabitos.online/**`
   - `https://dailyhabitos.online/auth/callback`

### Update Email Templates
1. Go to Authentication → Email Templates
2. Update any hardcoded URLs to `dailyhabitos.online`

---

## 5. Razorpay Configuration

1. Go to [Razorpay Dashboard](https://dashboard.razorpay.com)
2. Settings → Website & App Settings
3. Update Website URL: `https://dailyhabitos.online`
4. Update Webhook URL: `https://dailyhabitos.online/api/billing/webhook`

---

## 6. Google OAuth (if using)

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. APIs & Services → Credentials
3. Edit your OAuth 2.0 Client
4. Add to Authorized redirect URIs:
   - `https://dailyhabitos.online/auth/callback`

---

## 7. Update pg_cron Jobs (Supabase)

The migration files have been updated with the new domain. However, if cron jobs are already running in Supabase, you need to update them manually.

Run this SQL in Supabase SQL Editor:

```sql
-- First, view existing jobs
SELECT jobid, jobname, schedule, command FROM cron.job;

-- Unschedule existing jobs (run each one)
SELECT cron.unschedule('reset-daily-streaks');
SELECT cron.unschedule('send-reminders-morning');
SELECT cron.unschedule('send-reminders-noon');
SELECT cron.unschedule('send-reminders-evening');
SELECT cron.unschedule('process-subscriptions');
SELECT cron.unschedule('weekly-stats');
SELECT cron.unschedule('daily-login-bonus');

-- Then re-run the migration file 028_pg_cron_setup.sql
-- Or manually recreate each job with the new domain
```

---

## 8. SSL Certificate

Vercel automatically provisions SSL certificates for custom domains. No action needed.

---

## Checklist

- [x] Code URLs updated (all files)
- [x] Domain added to Vercel
- [x] DNS records configured
- [x] Environment variables updated in Vercel
- [x] Resend domain verified
- [x] Supabase redirect URLs updated
- [ ] Razorpay webhook URL updated
- [x] Google OAuth URLs updated (if applicable)
- [x] pg_cron jobs updated in Supabase
- [ ] Test email sending
- [ ] Test OAuth login
- [ ] Test payments
