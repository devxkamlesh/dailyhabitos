# Open Questions

## Purpose

Track unresolved design decisions and areas needing clarification. Related to [[data-model/99-reference/entity-relationships|entity relationships]] and [[data-model/99-reference/data-ownership|data ownership]].

---

## Data Model Questions

### Q1: Habit Archival vs Deletion
**Status:** Open  
**Context:** Users can archive [[data-model/02-habits/habit|habits]], but what happens to historical [[data-model/02-habits/habit-completion|completion]] data?

**Options:**
1. Archive preserves all data, just hides from UI
2. Archive after X days triggers data cleanup
3. User chooses retention on archive

**Recommendation:** Option 1 - preserve all data

---

### Q2: Streak Freeze Scope
**Status:** Open  
**Context:** Should [[data-model/02-habits/streak-freeze|streak freezes]] be [[data-model/02-habits/habit|habit]]-specific or global?

**Options:**
1. Habit-specific only
2. Global only (protects all habits)
3. Both options available

**Current Implementation:** Both (habit_id nullable)

---

### Q3: Leaderboard Snapshot Frequency
**Status:** Open  
**Context:** How often should [[data-model/07-social/leaderboard|leaderboard]] rankings be recalculated?

**Options:**
1. Real-time (expensive)
2. Hourly snapshots
3. Daily snapshots
4. On-demand with caching

**Recommendation:** Hourly for daily, 6-hourly for weekly/monthly

---

### Q4: Journal Entry Privacy
**Status:** Resolved  
**Decision:** [[data-model/05-journal/journal-entry|Journal entries]] are strictly private. No [[data-model/09-admin/admin-roles|admin]] access to content.

---

### Q5: Achievement Revocation
**Status:** Resolved  
**Decision:** [[data-model/03-rewards/achievements|Achievements]] are permanent. Cannot be revoked even if criteria no longer met.

---

## Implementation Questions

### Q6: Rate Limiting Storage
**Status:** Open  
**Context:** Where to store rate limit counters?

**Options:**
1. Redis (fast, volatile)
2. Database table (persistent, slower)
3. Hybrid (Redis primary, DB backup)

**Recommendation:** Redis with DB fallback

---

### Q7: Analytics Event Volume
**Status:** Open  
**Context:** Expected [[data-model/11-audit/analytics-event|event]] volume and storage strategy

**Estimates:**
- 10K DAU × 50 events/day = 500K events/day
- 15M events/month
- ~1GB/month raw storage

**Recommendation:** Partition by day, aggregate to summary tables

---

### Q8: Payment Provider Failover
**Status:** Open  
**Context:** What happens if primary [[data-model/08-billing/payment|payment]] provider (Razorpay) is down?

**Options:**
1. Show error, retry later
2. Automatic failover to Stripe
3. Queue payment for later processing

**Recommendation:** Option 1 initially, add failover later

---

## Security Questions

### Q9: Admin Action Approval
**Status:** Open  
**Context:** Should sensitive [[data-model/09-admin/admin-roles|admin]] actions require approval?

**Actions to consider:**
- [[data-model/09-admin/user-ban|Permanent bans]]
- Role grants
- [[data-model/09-admin/system-config|Config]] changes
- Bulk operations

**Recommendation:** Implement for permanent bans and role grants

---

### Q10: Session Management
**Status:** Open  
**Context:** How to handle multiple active sessions?

**Options:**
1. Allow unlimited sessions
2. Limit to N sessions, oldest expires
3. Single session only

**Recommendation:** Limit to 5 sessions

---

## Scale Questions

### Q11: Partition Strategy
**Status:** Open  
**Context:** Which tables need partitioning at scale?

**Candidates:**
- [[data-model/02-habits/habit-completion|habit_completion]] (by month)
- [[data-model/11-audit/analytics-event|analytics_event]] (by day)
- [[data-model/11-audit/audit-log|audit_log]] (by month)
- [[data-model/10-notifications/notification|notification]] (by month)

**Threshold:** Implement when table exceeds 10M rows

---

### Q12: Read Replica Usage
**Status:** Open  
**Context:** When to introduce read replicas?

**Candidates:**
- [[data-model/07-social/leaderboard|Leaderboard]] queries
- [[data-model/11-audit/analytics-event|Analytics]] queries
- [[data-model/99-reference/dashboard-data|Admin dashboard]]

**Threshold:** When primary DB CPU > 70%

---

## Feature Questions

### Q13: Habit Templates
**Status:** Open  
**Context:** Should system provide pre-defined [[data-model/02-habits/habit|habit]] templates?

**Options:**
1. No templates (user creates all)
2. Suggested templates on signup
3. Template library users can browse

**Recommendation:** Option 3 - template library

---

### Q14: Social Features Scope
**Status:** Open  
**Context:** What social features beyond [[data-model/07-social/friendship|friends]]?

**Candidates:**
- Activity feed
- [[data-model/02-habits/habit|Habit]] sharing
- Challenges between friends
- Groups/communities

**Recommendation:** Start with friends + [[data-model/07-social/leaderboard|leaderboard]], add challenges later

---

### Q15: Notification Channels
**Status:** Open  
**Context:** Which [[data-model/10-notifications/notification|notification]] channels to support?

**Candidates:**
- In-app (implemented)
- Push notifications (planned)
- Email (planned)
- SMS (future)

**Priority:** In-app → Push → Email

---

## Resolution Process

1. Document question with context
2. List options with pros/cons
3. Make recommendation
4. Get stakeholder input
5. Mark as resolved with decision
6. Update relevant documentation

---

## Related Documentation

- [[data-model/README|Data Model Overview]]
- [[data-model/99-reference/entity-relationships|Entity Relationships]]
- [[data-model/99-reference/data-ownership|Data Ownership]]
- [[01-architecture/database-design-v2|Database Design v2]]
- [[06-launch/critical-paths|Critical Paths]]
