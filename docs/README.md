# 📚 Daily Habit OS — Documentation

A focused habit tracker built with **Next.js 16** and **Supabase**. Track habits,
run focus sessions, earn XP/badges, keep streaks, and manage everything from a
full admin panel.

> This documentation was rebuilt from scratch to reflect the **current** state of
> the codebase (June 2026). Old historical/status notes were removed.

---

## 📖 Contents

| Doc | What's inside |
| --- | --- |
| [01 · Getting Started](./01-getting-started.md) | Prerequisites, install, env vars, running locally |
| [02 · Architecture](./02-architecture.md) | Tech stack, folder layout, route groups, data flow |
| [03 · Features](./03-features.md) | Every user-facing feature, grouped |
| [04 · Admin Panel](./04-admin-panel.md) | The 8 admin sections and what they do |
| [05 · Deployment](./05-deployment.md) | Build, env, cron jobs, going to production |

### Database

| Doc | What's inside |
| --- | --- |
| [V4 Design](./database/v4-design.md) | The performance-first V4 schema (target state) |
| [V4 Migration Checklist](./database/v4-migration-checklist.md) | **App changes to deploy with the DB reset** |

### Maintenance

| Doc | What's inside |
| --- | --- |
| [Cleanup Progress](./maintenance/cleanup-progress.md) | The de-duplication / simplification tracker |
| [Project Review](./maintenance/project-review.md) | Scope/feature assessment and recommendations |

---

## 🚦 Quick status

- **App:** running on the live **v3** database.
- **Database:** a clean **v4** schema is designed and ready (`supabase/migrations-v4/`),
  to be applied on a permanent reset. The app-side changes for that reset live in
  the [V4 Migration Checklist](./database/v4-migration-checklist.md).
- **Cleanup:** Phases 1, 2, 4 complete; Phase 3 at 93% (only the rate-limit edge
  port remains, deferred to reset time). See the
  [Cleanup Progress](./maintenance/cleanup-progress.md).

## ⚠️ Open action items

1. **Rotate the previously-exposed keys** (Supabase / Razorpay / Resend / Google) —
   `.env.local.example` was sanitized but the old real values were committed before.
2. **Rate limiting (3.6)** — port off the `rate_limit_bucket` table to an edge
   approach when the v4 reset happens.
