# 📚 Habitos — Documentation

A focused habit tracker built with **Next.js 16** and **Supabase**. Track habits,
run focus sessions, keep streaks, earn badges, and manage everything from a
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
| [The database](./database/README.md) | Tables, commands and rules |

### Maintenance

| Doc | What's inside |
| --- | --- |
| [Cleanup Progress](./maintenance/cleanup-progress.md) | The de-duplication / simplification tracker |
| [Project Review](./maintenance/project-review.md) | Scope/feature assessment and recommendations |

---

## 🚦 Quick status

- **Rebuild:** in progress on the `rebuild` branch. See the [plan](./06-rebuild-plan.md). Pages 01 to 05 describe the
  version before it.
- **Database:** new and small. See [The database](./database/README.md).
- **Cleanup:** Phases 1, 2, 4 complete; Phase 3 at 93% (only the rate-limit edge
  port remains, deferred to reset time). See the
  [Cleanup Progress](./maintenance/cleanup-progress.md).

## ⚠️ Open action items

1. **Rotate the previously-exposed keys** (Supabase / Razorpay / Resend / Google) —
   `.env.local.example` was sanitized but the old real values were committed before.
2. **Rate limiting (3.6)** — port off the `rate_limit_bucket` table to an edge
   approach when the v4 reset happens.
