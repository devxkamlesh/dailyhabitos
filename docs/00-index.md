# Daily Habit OS - Documentation Index

**Last Updated:** December 27, 2025  
**Status:** Production Ready  
**Deployment Target:** Oracle Cloud Infrastructure (Mumbai)

---

## Core Spine (Start Here)

### Strategic Documents
- [[01-architecture/system-boundaries|System Boundaries]] - What each layer CAN and CANNOT do
- [[06-launch/critical-paths|Critical Paths]] - What must work for launch
- [[01-architecture/data-ownership|Data Ownership]] - Who owns what data
- [[05-security/risk-register|Risk Register]] - Known systemic risks

### Architecture Overview
- [[01-architecture/final-website|Website Architecture]]
- [[01-architecture/backend|Backend Architecture]]
- [[01-architecture/database|Database Schema]]
- [[01-architecture/analytics-system-design|Analytics System Design]] - Intelligence system
- [[01-architecture/ui-design-system|UI Design System]] - Apple/Samsung inspired

---

## Data Model (NEW)

Complete conceptual data model documentation:

- [[data-model/README|Data Model Overview]] - Structure and navigation
- [[data-model/99-reference/data-ownership|Data Ownership]] - Who controls what
- [[data-model/99-reference/dashboard-data|Dashboard Data]] - User vs Admin views
- [[data-model/99-reference/entity-relationships|Entity Relationships]] - Full ER diagram
- [[data-model/99-reference/table-index|Table Index (A-Z)]] - All 30 tables + 10 future suggestions

### By Domain
- [[data-model/01-user-core/user|User Core]] - Identity, profile, settings, states
- [[data-model/02-habits/habit|Habits]] - Habits, completions, streaks
- [[data-model/03-rewards/reward-balance|Rewards]] - XP, coins, gems, levels, achievements
- [[data-model/04-focus/focus-session|Focus]] - Pomodoro sessions
- [[data-model/05-journal/journal-entry|Journal]] - Daily reflections
- [[data-model/06-shop/shop-item|Shop]] - Items, inventory, transactions
- [[data-model/07-social/friendship|Social]] - Friends, leaderboard
- [[data-model/08-billing/subscription-plan|Billing]] - Plans, subscriptions, payments
- [[data-model/09-admin/admin-roles|Admin]] - Roles, bans, flags, config
- [[data-model/10-notifications/notification|Notifications]] - User alerts
- [[data-model/11-audit/audit-log|Audit]] - Logging, analytics

---

## Domain Documentation

### APIs (100% Documented)
- [[03-apis/api-map|API Endpoint Map]] - Complete inventory
- [[03-apis/auth|Authentication]] | [[03-apis/habits|Habits]] | [[03-apis/focus|Focus]]
- [[03-apis/rewards|Rewards]] | [[03-apis/shop|Shop]] | [[03-apis/billing|Billing]]
- [[03-apis/social|Social]] | [[03-apis/admin|Admin]] | [[03-apis/profile|Profile]]
- [[03-apis/notifications|Notifications]] | [[03-apis/achievements|Achievements]]
- [[03-apis/calendar|Calendar]] | [[03-apis/streaks|Streaks]] | [[03-apis/levels|Levels]] | [[03-apis/leaderboard|Leaderboard]]

### Page Audits (12 pages)
- [[04-page-audits/dashboard|Dashboard]] | [[04-page-audits/habits|Habits]] | [[04-page-audits/focus|Focus]]
- [[04-page-audits/billing|Billing]] | [[04-page-audits/shop|Shop]] | [[04-page-audits/analytics|Analytics]]
- [[04-page-audits/admin|Admin]] | [[04-page-audits/profile|Profile]] | [[04-page-audits/settings|Settings]]
- [[04-page-audits/friends|Friends]] | [[04-page-audits/leaderboard|Leaderboard]] | [[04-page-audits/journal|Journal]]

### Admin Panel
- [[admin/overview|Admin Overview]] - Implementation status & page specifications

---

## Infrastructure

- [[02-infrastructure/oracle-cloud|Oracle Cloud Setup]]
- [[02-infrastructure/docker-compose|Docker Compose]]
- [[02-infrastructure/monitoring|Monitoring & Logging]]
- [[02-infrastructure/rate-limiting|Rate Limiting]]
- [[02-infrastructure/gcp-india-deployment|GCP India Deployment]] - 10K users guide
- [[02-infrastructure/notifications-system|Notifications System]] - Push & Email
- [[02-infrastructure/push-notification-design|Push Notification Design]] - Architecture

---

## Security

- [[05-security/checklist|Security Checklist]] - Issues to fix
- [[05-security/vulnerabilities|Known Vulnerabilities]] - Detailed analysis
- [[05-security/rls-policies|RLS Policies]] - Database security
- [[05-security/risk-register|Risk Register]] - Systemic risks

---

## Launch

- [[06-launch/critical-paths|Critical Paths]] - What must work
- [[06-launch/checklist|Launch Checklist]] - Deployment steps
- [[06-launch/readiness|Launch Readiness]] - Go/no-go assessment
- [[06-launch/rollback|Rollback Procedures]] - Emergency recovery

---

## Launch Status

**Readiness:** 8.5/10 - READY FOR LAUNCH

### P0 Issues Fixed
- [x] Payment verification race condition
- [x] Signature verification bypass
- [x] Focus timer bypass (95% threshold)
- [x] Habit completion race condition
- [x] In-memory rate limiting (database-backed now)
- [x] Database constraints (coins >= 0)
- [x] is_banned column exists

### Remaining P1 Issues
- [ ] Soft delete doesn't clean habit logs
- [ ] Plan expiry edge cases

See [[06-launch/critical-paths|Critical Paths]] for launch priorities.

---

## Documentation Stats

| Category | Files | Status |
|----------|-------|--------|
| Architecture | 5 files | Complete |
| Data Model | 25 files | Complete |
| Infrastructure | 4 files | Complete |
| APIs | 16 files | Complete |
| Page Audits | 12 files | Complete |
| Security | 4 files | Complete |
| Launch | 4 files | Complete |
| Admin | 5 files | Complete |
| **Total** | **75 files** | **100%** |

---

## Quick Answers

**"What breaks if I change X?"**  
→ [[01-architecture/data-ownership|Data Ownership]]

**"What is blocking launch?"**  
→ [[06-launch/critical-paths|Critical Paths]]

**"What is most risky?"**  
→ [[05-security/risk-register|Risk Register]]

**"What can frontend/backend do?"**  
→ [[01-architecture/system-boundaries|System Boundaries]]

**"What data does this entity have?"**  
→ [[data-model/README|Data Model]]

**"Who owns this data?"**  
→ [[data-model/99-reference/data-ownership|Data Ownership Reference]]

**"What data powers this dashboard?"**  
→ [[data-model/99-reference/dashboard-data|Dashboard Data]]

---

## Archive

Superseded documentation → [[_archive/README|Archive]]
- [[_archive/issue-report|Issue Report]] - Codebase issues (Dec 2025)
