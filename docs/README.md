# Daily Habitos - Technical Documentation

**Version:** 1.0.0  
**Last Updated:** January 19, 2026  
**Status:** ✅ Production Ready

---

## 📚 Documentation Index

This folder contains comprehensive technical documentation for the Daily Habitos platform.

### Core Documentation

| Document | Purpose | Audience |
|----------|---------|----------|
| **[SYSTEM_OVERVIEW.md](./SYSTEM_OVERVIEW.md)** | High-level architecture, tech stack, data flows | All developers, stakeholders |
| **[SETUP.md](./SETUP.md)** | Local development setup guide | New developers |
| **[ENV_VARS.md](./ENV_VARS.md)** | Environment variables reference | DevOps, developers |
| **[API_KEYS_GUIDE.md](./API_KEYS_GUIDE.md)** | Third-party API setup instructions | DevOps |
| **[MCP_SETUP_GUIDE.md](./MCP_SETUP_GUIDE.md)** | Supabase MCP server configuration | Developers |

### Database Documentation

| Document | Purpose |
|----------|---------|
| **[../supabase/migrations-v3/DATABASE_SCHEMA_V3.md](../supabase/migrations-v3/DATABASE_SCHEMA_V3.md)** | Complete V3 schema documentation |
| **[../supabase/migrations-v3/README.md](../supabase/migrations-v3/README.md)** | Migration guide |

### Additional Documentation

| Document | Purpose |
|----------|---------|
| **[STATIC_DATA_AUDIT.md](./STATIC_DATA_AUDIT.md)** | Static data and duplication audit |
| **[PLAN_FIXES_COMPLETED.md](./PLAN_FIXES_COMPLETED.md)** | Plan pricing consolidation |
| **[PRODUCTION_READY_CHECKLIST.md](./PRODUCTION_READY_CHECKLIST.md)** | Pre-launch checklist |
| **[SECURITY_AUDIT_2026.md](../SECURITY_AUDIT_2026.md)** | Security audit findings |
| **[DEPLOYMENT_FIX.md](./DEPLOYMENT_FIX.md)** | Deployment troubleshooting |

---

## 🚀 Quick Start

### For New Developers

1. **Read System Overview** → [SYSTEM_OVERVIEW.md](./SYSTEM_OVERVIEW.md)
2. **Setup Development Environment** → [SETUP.md](./SETUP.md)
3. **Configure Environment Variables** → [ENV_VARS.md](./ENV_VARS.md)
4. **Understand Database Schema** → [Database Schema](../supabase/migrations-v3/DATABASE_SCHEMA_V3.md)

### For DevOps/Deployment

1. **Environment Variables** → [ENV_VARS.md](./ENV_VARS.md)
2. **API Keys Setup** → [API_KEYS_GUIDE.md](./API_KEYS_GUIDE.md)
3. **Deployment Guide** → [DEPLOYMENT_FIX.md](./DEPLOYMENT_FIX.md)
4. **Production Checklist** → [PRODUCTION_READY_CHECKLIST.md](./PRODUCTION_READY_CHECKLIST.md)

### For Security Review

1. **Security Audit** → [SECURITY_AUDIT_2026.md](../SECURITY_AUDIT_2026.md)
2. **System Overview** → [SYSTEM_OVERVIEW.md](./SYSTEM_OVERVIEW.md)
3. **Database Schema** → [Database Schema](../supabase/migrations-v3/DATABASE_SCHEMA_V3.md)

---

## 📊 Project Status

### ✅ Completed

- [x] Core habit tracking system
- [x] Gamification (XP, levels, achievements)
- [x] Subscription system (Razorpay integration)
- [x] Social features (friends, leaderboards)
- [x] Focus sessions (Pomodoro)
- [x] Journal system
- [x] Admin panel
- [x] Blog CMS
- [x] Database V3 schema
- [x] Authentication & authorization
- [x] API endpoints (100+)
- [x] Frontend pages (50+)
- [x] Build system (Next.js 16)
- [x] **Production build successful** ✅

### ⚠️ Pending Configuration

- [ ] Razorpay payment gateway (keys not configured)
- [ ] Email service (Resend API key)
- [ ] Push notifications (VAPID keys)
- [ ] Google Analytics (measurement ID)
- [ ] Vercel deployment (environment variables)

### 🔧 Technical Debt

See [STATIC_DATA_AUDIT.md](./STATIC_DATA_AUDIT.md) for detailed technical debt items.

---

## 🏗️ Architecture Overview

```
┌──────────────────────────────────────────────────────────┐
│                    DAILY HABITOS                          │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  Frontend (React 19 + Next.js 16)                       │
│  ├─ App Router (50+ pages)                              │
│  ├─ Tailwind CSS 4.1                                    │
│  ├─ Zustand (state management)                          │
│  └─ Framer Motion (animations)                          │
│                                                          │
│  Backend (Next.js API Routes)                           │
│  ├─ 100+ REST endpoints                                 │
│  ├─ Middleware (auth, rate limiting)                    │
│  ├─ Services (business logic)                           │
│  └─ Validation (Zod)                                    │
│                                                          │
│  Database (Supabase PostgreSQL)                         │
│  ├─ 73 tables (V3 schema)                               │
│  ├─ Row Level Security (RLS)                            │
│  ├─ Triggers & functions                                │
│  └─ Indexes & constraints                               │
│                                                          │
│  External Services                                      │
│  ├─ Supabase (database, auth, storage)                  │
│  ├─ Razorpay (payments) ⚠️                              │
│  ├─ Resend (email) ⚠️                                   │
│  └─ Web Push (notifications) ⚠️                         │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

---

## 🔑 Key Technologies

| Category | Technology | Version |
|----------|------------|---------|
| **Framework** | Next.js | 16.1.1 |
| **UI Library** | React | 19.0.0 |
| **Language** | TypeScript | 5.7.0 |
| **Styling** | Tailwind CSS | 4.1.18 |
| **Database** | PostgreSQL | 15+ (Supabase) |
| **Auth** | Supabase Auth | 2.88.0 |
| **Payments** | Razorpay | 2.9.6 |
| **Email** | Resend | 6.6.0 |
| **Validation** | Zod | 3.25.76 |
| **State** | Zustand | 5.0.9 |
| **Charts** | Recharts | 3.6.0 |
| **Animations** | Framer Motion | 12.23.26 |

---

## 📈 System Metrics

| Metric | Value |
|--------|-------|
| **Total Files** | 500+ |
| **Lines of Code** | 50,000+ |
| **Database Tables** | 73 |
| **API Endpoints** | 100+ |
| **Frontend Pages** | 50+ |
| **Build Time** | ~60s |
| **Bundle Size** | TBD |

---

## 🔒 Security Features

- ✅ JWT-based authentication (Supabase Auth)
- ✅ Row Level Security (RLS) on all tables
- ✅ HTTPS only (enforced)
- ✅ CORS configuration
- ✅ Rate limiting (100 req/min per user)
- ✅ Input validation (Zod)
- ✅ SQL injection protection (parameterized queries)
- ✅ XSS protection (React escaping)
- ✅ CSRF protection (SameSite cookies)
- ✅ Security headers (CSP, HSTS, etc.)
- ✅ Ban system (user blocking)
- ✅ Audit logging
- ⚠️ Payment signature verification (Razorpay)
- ⚠️ Webhook signature verification

---

## 🚀 Deployment

### Current Status

- **Build:** ✅ Successful
- **Environment Variables:** ⚠️ Partially configured
- **Vercel Deployment:** ⚠️ Pending
- **Domain:** dailyhabitos.online
- **SSL:** Auto (Let's Encrypt)

### Deployment Steps

1. Configure environment variables in Vercel dashboard
2. Push to `main` branch (auto-deploy)
3. Verify deployment
4. Test critical flows
5. Monitor logs

See [DEPLOYMENT_FIX.md](./DEPLOYMENT_FIX.md) for detailed instructions.

---

## 📞 Support

- **Documentation Issues:** Create GitHub issue
- **Technical Questions:** Check existing docs first
- **Security Concerns:** See [SECURITY_AUDIT_2026.md](../SECURITY_AUDIT_2026.md)

---

## 📝 Contributing

When updating documentation:

1. Keep it concise and actionable
2. Use clear headings and structure
3. Include code examples where helpful
4. Update the index (this file)
5. Add version and date to document

---

## 🎯 Next Steps

### Immediate (Pre-Launch)

1. ✅ Fix build issues → **DONE**
2. ⚠️ Configure Razorpay keys
3. ⚠️ Configure email service (Resend)
4. ⚠️ Deploy to Vercel
5. ⚠️ Test payment flow end-to-end
6. ⚠️ Test email notifications
7. ⚠️ Configure monitoring

### Short-Term (Post-Launch)

1. Setup error tracking (Sentry)
2. Configure analytics (Google Analytics)
3. Setup push notifications
4. Performance optimization
5. SEO optimization
6. Mobile responsiveness testing

### Long-Term

1. Mobile apps (iOS/Android)
2. AI-powered insights
3. Third-party integrations
4. Multi-language support
5. Advanced analytics
6. Social features expansion

---

**Last Updated:** January 19, 2026  
**Build Status:** ✅ Successful  
**Production Ready:** ⚠️ Pending configuration
