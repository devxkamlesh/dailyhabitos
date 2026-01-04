# Daily Habit OS - TODO & Improvements Checklist

**Created:** January 2026  
**Purpose:** Beginner-friendly guide to improve and maintain the system

---

## 🚨 IMMEDIATE ACTIONS (Do These First!)

### 1. Run Database Migration
**What:** Apply the consolidated SQL file to your Supabase database  
**Why:** Fixes bugs, improves performance, and adds featured badges support  
**How:**
```bash
# Go to Supabase Dashboard > SQL Editor > Run this file:
supabase/migrations-v2/041_security_performance_fixes.sql
```
This single migration includes:
- Rate limit RLS fix (security)
- Performance indexes for all tables
- Featured badges support (is_featured, display_order columns)
- Updated get_user_badges function (fixes badge count mismatch)
- Security audit log table

- [ ] Run migration 041 (All security & performance fixes)

### 2. Set Up Environment Variables
**What:** Configure your `.env.local` file  
**Why:** App won't work without these  
**How:** Copy `.env.local.example` to `.env.local` and fill in values
- [ ] NEXT_PUBLIC_SUPABASE_URL
- [ ] NEXT_PUBLIC_SUPABASE_ANON_KEY
- [ ] SUPABASE_SERVICE_ROLE_KEY
- [ ] RAZORPAY keys (for payments)
- [ ] VAPID keys (for push notifications)

---

## 📋 SHORT-TERM IMPROVEMENTS (This Week)

### 4. Add Error Sanitization to API Routes
**What:** Use the new error sanitizer in API responses  
**Why:** Prevents hackers from seeing internal error details  
**How:** In API routes, replace:
```typescript
// OLD (unsafe)
return NextResponse.json({ error: error.message }, { status: 500 })

// NEW (safe)
import { sanitizeError } from '@/lib/utils/error-sanitizer'
return NextResponse.json({ error: sanitizeError(error) }, { status: 500 })
```
- [ ] Update `/api/auth/*` routes
- [ ] Update `/api/habits/*` routes
- [ ] Update `/api/admin/*` routes

### 5. Add Circuit Breaker to External Services
**What:** Protect against service failures  
**Why:** If Razorpay is down, don't keep trying and slow everything  
**How:**
```typescript
import { withCircuitBreaker } from '@/lib/utils/circuit-breaker'

// Wrap external API calls
const result = await withCircuitBreaker('razorpay', async () => {
  return await razorpay.orders.create(orderData)
})
```
- [ ] Add to payment service
- [ ] Add to email service (Resend)
- [ ] Add to push notification service

### 6. Enable Supabase Backups
**What:** Automatic database backups  
**Why:** Recover data if something goes wrong  
**How:** Supabase Dashboard > Settings > Database > Enable Point-in-Time Recovery
- [ ] Enable daily backups
- [ ] Test restore process once

---

## 🔧 MEDIUM-TERM IMPROVEMENTS (This Month)

### 7. Add Integration Tests
**What:** Tests that check multiple features working together  
**Why:** Catch bugs like the badge count mismatch before users see them  
**How:** Create test files in `/tests` folder
- [ ] Test: Complete habit → XP increases → Level up works
- [ ] Test: Payment → Subscription activates → Features unlock
- [ ] Test: Badge earned → Shows on Progress AND Achievements pages

### 8. Implement Data Export (GDPR)
**What:** Let users download all their data  
**Why:** Required by law in EU (GDPR) and good practice  
**How:** Create `/api/user/export` endpoint
- [ ] Export habits data
- [ ] Export completions history
- [ ] Export journal entries
- [ ] Export profile data
- [ ] Create download as JSON/CSV

### 9. Add Monitoring & Alerts
**What:** Get notified when things break  
**Why:** Fix problems before users complain  
**Options:**
- [ ] Set up Sentry (free tier) for error tracking
- [ ] Set up Uptime Robot (free) for uptime monitoring
- [ ] Add Supabase alerts for database issues

### 10. Improve Loading States
**What:** Show spinners/skeletons while data loads  
**Why:** Better user experience, users know app is working  
- [ ] Add skeleton loaders to Dashboard
- [ ] Add skeleton loaders to Habits page
- [ ] Add skeleton loaders to Progress page

---

## 📚 LONG-TERM IMPROVEMENTS (Next Quarter)

### 11. Split Large Services (Refactoring)
**What:** Break `habit-service.ts` (1154 lines) into smaller files  
**Why:** Easier to understand, test, and maintain  
**Plan:**
- [ ] Create `habit-crud-service.ts` (create, read, update, delete)
- [ ] Create `habit-completion-service.ts` (marking habits done)
- [ ] Create `habit-streak-service.ts` (streak calculations)
- [ ] Create `habit-analytics-service.ts` (stats and charts)

### 12. Add Rate Limiting Dashboard
**What:** Admin page to see rate limit stats  
**Why:** Know if someone is abusing the API  
- [ ] Show top rate-limited IPs
- [ ] Show blocked requests count
- [ ] Add ability to whitelist/blacklist IPs

### 13. Implement Caching Layer
**What:** Store frequently accessed data in memory  
**Why:** Faster responses, less database load  
**Options:**
- [ ] Use Vercel KV (if on Vercel)
- [ ] Use Upstash Redis (serverless Redis)
- [ ] Expand in-memory caching (already started with streaks)

### 14. Add API Documentation
**What:** Document all API endpoints  
**Why:** Easier for you (and others) to understand the system  
- [ ] Use Swagger/OpenAPI
- [ ] Document request/response formats
- [ ] Add example requests

### 15. Performance Optimization
**What:** Make the app faster  
**Why:** Better user experience, lower costs  
- [ ] Analyze slow queries with Supabase Query Performance
- [ ] Add more database indexes if needed
- [ ] Optimize images (use Next.js Image component)
- [ ] Enable caching headers for static assets

---

## 🔐 SECURITY CHECKLIST (Review Monthly)

### Regular Security Tasks
- [ ] Rotate RAZORPAY_KEY_SECRET (quarterly)
- [ ] Rotate RAZORPAY_WEBHOOK_SECRET (quarterly)
- [ ] Rotate CRON_SECRET (monthly)
- [ ] Review admin user list
- [ ] Check for unusual login patterns in security_audit_log
- [ ] Update dependencies (`npm audit fix`)

### Security Best Practices Already Implemented ✅
- [x] Authentication bypass prevention
- [x] Payment race condition protection
- [x] SQL injection prevention
- [x] Rate limiting
- [x] CORS origin validation
- [x] Error message sanitization
- [x] Admin privilege expiration checks
- [x] Webhook signature verification

---

## 📖 LEARNING RESOURCES

### Terms You Should Know

| Term | Simple Explanation |
|------|-------------------|
| **API** | How different parts of the app talk to each other |
| **Migration** | SQL file that changes the database structure |
| **RLS (Row Level Security)** | Database rules that control who can see what data |
| **Rate Limiting** | Limiting how many requests someone can make |
| **Circuit Breaker** | Stops calling a broken service to prevent cascading failures |
| **Idempotency** | Making sure the same action doesn't happen twice |
| **CORS** | Security rule about which websites can call your API |
| **JWT** | Token that proves who you are (like a digital ID card) |
| **Webhook** | When another service (like Razorpay) calls YOUR API |
| **Cron Job** | Scheduled task that runs automatically |

### Recommended Learning
1. **Next.js Docs** - https://nextjs.org/docs
2. **Supabase Docs** - https://supabase.com/docs
3. **TypeScript Handbook** - https://www.typescriptlang.org/docs/handbook/
4. **Web Security Basics** - OWASP Top 10

---

## 🎯 PRIORITY ORDER

If you're unsure what to do first, follow this order:

1. **🚨 Run the 3 database migrations** (5 minutes)
2. **🚨 Create security_audit_log table** (2 minutes)
3. **📋 Set up error monitoring (Sentry)** (30 minutes)
4. **📋 Add error sanitization to auth routes** (1 hour)
5. **📋 Enable Supabase backups** (5 minutes)
6. **🔧 Add integration tests** (ongoing)
7. **🔧 Implement data export** (4-8 hours)

---

## ✅ COMPLETION TRACKING

| Category | Total | Done | Progress |
|----------|-------|------|----------|
| Immediate | 3 | 0 | 0% |
| Short-term | 3 | 0 | 0% |
| Medium-term | 4 | 0 | 0% |
| Long-term | 5 | 0 | 0% |
| **Total** | **15** | **0** | **0%** |

---

*Last Updated: January 2026*
