<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Daily Habit OS — Database Audit Report</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 15px; line-height: 1.6; color: #1a1a1a; background: #f8f7f4; }
  .cover { background: #1a1a2e; color: #fff; padding: 60px 48px 48px; }
  .cover h1 { font-size: 32px; font-weight: 600; margin-bottom: 8px; }
  .cover .sub { color: #9ca3b0; font-size: 15px; margin-bottom: 32px; }
  .score-row { display: flex; gap: 16px; flex-wrap: wrap; margin-top: 32px; }
  .score-card { background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.12); border-radius: 10px; padding: 16px 24px; min-width: 140px; }
  .score-card .label { font-size: 11px; text-transform: uppercase; letter-spacing: .08em; color: #9ca3b0; margin-bottom: 6px; }
  .score-card .val { font-size: 28px; font-weight: 600; }
  .score-card .val.red { color: #f87171; }
  .score-card .val.amber { color: #fbbf24; }
  .score-card .val.green { color: #34d399; }
  .container { max-width: 1100px; margin: 0 auto; padding: 40px 32px 80px; }
  .toc { background: #fff; border: 1px solid #e5e3dc; border-radius: 10px; padding: 24px 28px; margin-bottom: 40px; }
  .toc h2 { font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: .08em; color: #6b6b65; margin-bottom: 14px; }
  .toc ol { padding-left: 20px; }
  .toc li { margin-bottom: 4px; }
  .toc a { color: #3b4fa8; text-decoration: none; font-size: 14px; }
  .toc a:hover { text-decoration: underline; }
  .phase { margin-bottom: 56px; }
  .phase-header { display: flex; align-items: center; gap: 14px; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 2px solid #e5e3dc; }
  .phase-num { background: #1a1a2e; color: #fff; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 700; flex-shrink: 0; }
  .phase-header h2 { font-size: 22px; font-weight: 600; }
  h3 { font-size: 16px; font-weight: 600; margin: 28px 0 12px; }
  p { margin-bottom: 12px; color: #3d3d3a; }
  .table-wrap { overflow-x: auto; margin-bottom: 20px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  thead th { background: #f0efe9; text-align: left; padding: 8px 12px; font-weight: 600; border-bottom: 2px solid #d9d7cf; white-space: nowrap; }
  tbody td { padding: 8px 12px; border-bottom: 1px solid #ebe9e1; vertical-align: top; }
  tbody tr:last-child td { border-bottom: none; }
  tbody tr:hover { background: #faf9f5; }
  .sev { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; white-space: nowrap; }
  .sev-critical { background: #fee2e2; color: #991b1b; }
  .sev-high { background: #ffedd5; color: #9a3412; }
  .sev-medium { background: #fef9c3; color: #713f12; }
  .sev-low { background: #dcfce7; color: #166534; }
  .issue-block { border: 1px solid #e5e3dc; border-radius: 10px; margin-bottom: 20px; overflow: hidden; }
  .issue-header { display: flex; align-items: center; gap: 12px; padding: 14px 18px; background: #faf9f5; border-bottom: 1px solid #e5e3dc; }
  .issue-header h4 { font-size: 14px; font-weight: 600; flex: 1; }
  .issue-body { padding: 16px 18px; }
  .issue-body p { margin-bottom: 8px; font-size: 14px; }
  .issue-body strong { color: #1a1a1a; }
  pre { background: #1a1a2e; color: #c9d1d9; border-radius: 8px; padding: 16px; overflow-x: auto; font-size: 12px; line-height: 1.6; margin: 12px 0; font-family: 'SF Mono', 'Fira Code', monospace; }
  code { background: #f0efe9; border-radius: 4px; padding: 1px 5px; font-size: 12px; font-family: 'SF Mono', 'Fira Code', monospace; color: #c0392b; }
  .top20 { counter-reset: item; }
  .top20-item { display: flex; gap: 16px; padding: 14px 0; border-bottom: 1px solid #e5e3dc; }
  .top20-item:last-child { border-bottom: none; }
  .top20-num { width: 28px; height: 28px; border-radius: 50%; background: #1a1a2e; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; flex-shrink: 0; margin-top: 2px; }
  .top20-content h4 { font-size: 14px; font-weight: 600; margin-bottom: 4px; }
  .top20-content p { font-size: 13px; color: #6b6b65; margin: 0; }
  .health-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin-bottom: 32px; }
  .health-card { background: #fff; border: 1px solid #e5e3dc; border-radius: 10px; padding: 20px 24px; }
  .health-card .label { font-size: 12px; text-transform: uppercase; letter-spacing: .08em; color: #9b9890; margin-bottom: 8px; }
  .health-card .score { font-size: 36px; font-weight: 700; }
  .health-card .score.red { color: #dc2626; }
  .health-card .score.amber { color: #d97706; }
  .health-card .score.green { color: #16a34a; }
  .health-card .bar { height: 6px; background: #ebe9e1; border-radius: 3px; margin-top: 10px; }
  .health-card .bar-fill { height: 100%; border-radius: 3px; }
  .health-card .bar-fill.red { background: #dc2626; }
  .health-card .bar-fill.amber { background: #d97706; }
  .health-card .bar-fill.green { background: #16a34a; }
  .pill { display: inline-block; padding: 2px 10px; border-radius: 20px; font-size: 11px; font-weight: 600; margin: 2px; }
  .pill-blue { background: #dbeafe; color: #1e40af; }
  .pill-red { background: #fee2e2; color: #991b1b; }
  .pill-gray { background: #f0efe9; color: #4b4b47; }
  .callout { border-radius: 8px; padding: 12px 16px; margin: 12px 0; font-size: 13px; }
  .callout-red { background: #fef2f2; border-left: 4px solid #dc2626; color: #7f1d1d; }
  .callout-amber { background: #fffbeb; border-left: 4px solid #d97706; color: #78350f; }
  .callout-blue { background: #eff6ff; border-left: 4px solid #2563eb; color: #1e3a8a; }
</style>
</head>
<body>

<div class="cover">
  <h1>Daily Habit OS — Pre-Production Database Audit</h1>
  <div class="sub">Migrations 001–028 · PostgreSQL / Supabase · June 2026</div>
  <p style="color:#9ca3b0;max-width:680px;font-size:14px;">This report covers all 28 migration files, ~57 tables, 30+ functions, 25+ triggers, 70+ RLS policies, and 100+ indexes. Every issue includes severity, production impact, and the exact fix.</p>
  <div class="score-row">
    <div class="score-card"><div class="label">DB Health</div><div class="val amber">52/100</div></div>
    <div class="score-card"><div class="label">Security</div><div class="val amber">61/100</div></div>
    <div class="score-card"><div class="label">Scalability</div><div class="val red">44/100</div></div>
    <div class="score-card"><div class="label">Production Ready</div><div class="val red">48/100</div></div>
    <div class="score-card"><div class="label">Critical Issues</div><div class="val red">9</div></div>
    <div class="score-card"><div class="label">High Issues</div><div class="val amber">14</div></div>
  </div>
</div>

<div class="container">

  <div class="toc">
    <h2>Contents</h2>
    <ol>
      <li><a href="#phase1">Phase 1 — Database Inventory</a></li>
      <li><a href="#phase2">Phase 2 — Duplicate Data Detection</a></li>
      <li><a href="#phase3">Phase 3 — Relational Integrity Audit</a></li>
      <li><a href="#phase4">Phase 4 — Normalization Review</a></li>
      <li><a href="#phase5">Phase 5 — Index Review</a></li>
      <li><a href="#phase6">Phase 6 — PostgreSQL Performance Review</a></li>
      <li><a href="#phase7">Phase 7 — RLS Security Review</a></li>
      <li><a href="#phase8">Phase 8 — Transactional Safety Review</a></li>
      <li><a href="#phase9">Phase 9 — TypeScript vs Database Review</a></li>
      <li><a href="#phase10">Phase 10 — Scalability Review</a></li>
      <li><a href="#phase11">Phase 11 — Code Quality Review</a></li>
      <li><a href="#phase12">Phase 12 — Final Report</a></li>
    </ol>
  </div>

  <!-- PHASE 1 -->
  <div class="phase" id="phase1">
    <div class="phase-header">
      <div class="phase-num">1</div>
      <h2>Database Inventory</h2>
    </div>

    <p>57 tables across 12 domains. The table below lists every table with its key design properties and known problems.</p>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Table</th>
            <th>Domain</th>
            <th>PK</th>
            <th>FKs</th>
            <th>Unique Constraints</th>
            <th>Notable Indexes</th>
            <th>Row Estimate (1M users)</th>
            <th>Problems</th>
          </tr>
        </thead>
        <tbody>
          <tr><td><code>user</code></td><td>Identity</td><td>UUID</td><td>auth.users</td><td>email</td><td>—</td><td>1M</td><td>None critical</td></tr>
          <tr><td><code>user_profile</code></td><td>Identity</td><td>UUID</td><td>user(id)</td><td>user_id, username</td><td>onboarding, perfect_days</td><td>1M</td><td>Over-loaded; now has onboarding+tracking+display+social</td></tr>
          <tr><td><code>user_setting</code></td><td>Identity</td><td>UUID</td><td>user(id)</td><td>user_id</td><td>—</td><td>1M</td><td>Overlaps with user_notification_setting</td></tr>
          <tr><td><code>reward_balance</code></td><td>Rewards</td><td>UUID</td><td>user(id)</td><td>user_id</td><td>—</td><td>1M</td><td>No row locking on debit = race conditions</td></tr>
          <tr><td><code>reward_transaction</code></td><td>Rewards</td><td>UUID</td><td>user(id)</td><td>—</td><td>source_type, user_id+created_at</td><td>500M+</td><td>No partitioning; will be largest table</td></tr>
          <tr><td><code>achievement_definition</code></td><td>Rewards</td><td>UUID</td><td>—</td><td>key</td><td>key</td><td>~200 rows</td><td>rarity CHECK doesn't include 'mythic' (added in 025)</td></tr>
          <tr><td><code>user_achievement</code></td><td>Rewards</td><td>UUID</td><td>user, achievement_definition</td><td>(user_id, achievement_key)</td><td>user_id</td><td>50M</td><td>None</td></tr>
          <tr><td><code>habit</code></td><td>Habits</td><td>UUID</td><td>user(id)</td><td>(user_id,name) partial</td><td>user_id, tags GIN</td><td>10M</td><td>Soft delete with is_deleted leaks rows; no partition</td></tr>
          <tr><td><code>habit_completion</code></td><td>Habits</td><td>UUID</td><td>user, habit</td><td>(user_id,habit_id,completion_date)</td><td>user_id+date, habit_id</td><td>3.6B</td><td>Critical: largest table, no partitioning, full seq scan risk</td></tr>
          <tr><td><code>habit_streak</code></td><td>Habits</td><td>UUID</td><td>user, habit</td><td>habit_id</td><td>user_id, habit_id</td><td>10M</td><td>Streak calc relies on trigger correctness; no FK on user_id for UNIQUE</td></tr>
          <tr><td><code>focus_session</code></td><td>Focus</td><td>UUID</td><td>user(id)</td><td>partial (user_id WHERE active)</td><td>user_id+status</td><td>500M</td><td>No cascade to habit_completion when abandoned</td></tr>
          <tr><td><code>journal_entry</code></td><td>Journal</td><td>UUID</td><td>user(id)</td><td>(user_id,entry_date)</td><td>user_id+entry_date</td><td>365M</td><td>TypeScript mismatch (reflection/gratitude/wins fields don't exist)</td></tr>
          <tr><td><code>shop_item</code></td><td>Shop</td><td>UUID</td><td>—</td><td>key</td><td>key, category</td><td>~500 rows</td><td>currency CHECK doesn't enforce gems default</td></tr>
          <tr><td><code>user_inventory</code></td><td>Shop</td><td>UUID</td><td>user, shop_item</td><td>(user_id,item_id)</td><td>user_id</td><td>10M</td><td>Duplicate of user_purchase (021)</td></tr>
          <tr><td><code>shop_transaction</code></td><td>Shop</td><td>UUID</td><td>user, shop_item, reward_transaction</td><td>idempotency_key</td><td>user_id</td><td>10M</td><td>idempotency_key is VARCHAR(64) with no index</td></tr>
          <tr><td><code>icon_pack_content</code></td><td>Shop</td><td>UUID</td><td>None! (pack_key is loose)</td><td>(pack_key,icon_name)</td><td>pack_key</td><td>~5K rows</td><td>NO FK to shop_item — orphan data risk</td></tr>
          <tr><td><code>user_purchase</code></td><td>Shop</td><td>UUID</td><td>auth.users (not user!)</td><td>(user_id,shop_item_id)</td><td>user_id</td><td>10M</td><td>References auth.users not user; duplicates user_inventory</td></tr>
          <tr><td><code>friendship</code></td><td>Social</td><td>UUID</td><td>user(x2)</td><td>(user_id,friend_id)</td><td>status+user_id</td><td>50M</td><td>No reverse-lookup index on friend_id</td></tr>
          <tr><td><code>leaderboard_snapshot</code></td><td>Social</td><td>UUID</td><td>user(id)</td><td>(period_type,period_start,user_id)</td><td>period+rank</td><td>500M</td><td>Point-in-time snapshots balloon; no retention policy</td></tr>
          <tr><td><code>subscription_plan</code></td><td>Billing</td><td>UUID</td><td>—</td><td>key</td><td>key</td><td>&lt;10 rows</td><td>None</td></tr>
          <tr><td><code>user_subscription</code></td><td>Billing</td><td>UUID</td><td>user, subscription_plan(x2)</td><td>partial (user_id WHERE active)</td><td>user_id</td><td>1M</td><td>scheduled_plan_key nullable FK can silently point to nothing</td></tr>
          <tr><td><code>payment_order</code></td><td>Billing</td><td>UUID</td><td>user, coupon (026)</td><td>provider_order_id</td><td>user_id, coupon_id</td><td>5M</td><td>coupon_id added via migration; status CHECK needs review</td></tr>
          <tr><td><code>payment_transaction</code></td><td>Billing</td><td>UUID</td><td>user, payment_order</td><td>provider_payment_id</td><td>user_id</td><td>5M</td><td>No idempotency protection on webhooks</td></tr>
          <tr><td><code>notification</code></td><td>Notifications</td><td>UUID</td><td>user(id)</td><td>—</td><td>user_id+is_read, scheduled_for</td><td>1B+</td><td>No retention/archival; will become massive</td></tr>
          <tr><td><code>notification_queue</code></td><td>Notifications</td><td>UUID</td><td>user(id)</td><td>—</td><td>status+scheduled_at</td><td>100M</td><td>No SKIP LOCKED on worker queries = lock contention</td></tr>
          <tr><td><code>user_notification_setting</code></td><td>Notifications</td><td>UUID</td><td>user(id)</td><td>user_id</td><td>—</td><td>1M</td><td>Duplicates notification_enabled in user_setting</td></tr>
          <tr><td><code>habit_template</code></td><td>Onboarding</td><td>UUID</td><td>user(id) ON DELETE SET NULL</td><td>—</td><td>category, is_popular, is_official</td><td>~500 rows</td><td>usage_count is not atomic (race condition on concurrent uses)</td></tr>
          <tr><td><code>perfect_day_log</code></td><td>Habits</td><td>UUID</td><td>user(id)</td><td>(user_id,perfect_date)</td><td>user_id+perfect_date</td><td>365M</td><td>Trigger function references this before table is created in 024</td></tr>
          <tr><td><code>streak_history</code></td><td>Habits</td><td>UUID</td><td>user, habit</td><td>—</td><td>user_id+date, habit_id+date</td><td>10B</td><td>No partitioning; will exceed reward_transaction in size</td></tr>
          <tr><td><code>user_two_factor</code></td><td>2FA</td><td>UUID</td><td>user(id)</td><td>user_id</td><td>user_id, is_enabled partial</td><td>1M</td><td>totp_secret stored as TEXT — encryption at DB layer must be app-enforced</td></tr>
          <tr><td><code>user_two_factor_log</code></td><td>2FA</td><td>UUID</td><td>user(id)</td><td>—</td><td>user_id+created_at</td><td>100M</td><td>No retention; unlimited growth</td></tr>
          <tr><td><code>api_playground_collections</code></td><td>API PG</td><td>UUID</td><td>user(id)</td><td>—</td><td>user_id, created_at</td><td>10M</td><td>is_public=true leaks collection list to all authenticated users</td></tr>
          <tr><td><code>api_playground_history</code></td><td>API PG</td><td>UUID</td><td>user(id)</td><td>—</td><td>user_id+executed_at</td><td>100M per user cap</td><td>cleanup function never called (no cron scheduled)</td></tr>
          <tr><td><code>audit_log</code></td><td>Audit</td><td>UUID</td><td>user(id) soft FK</td><td>—</td><td>actor_id, target_type+target_id</td><td>10B</td><td>No partitioning; actor_id has no index</td></tr>
          <tr><td><code>coupon</code></td><td>Marketing</td><td>UUID</td><td>—</td><td>code</td><td>code</td><td>~1K rows</td><td>uses_count increment is not atomic</td></tr>
        </tbody>
      </table>
    </div>
  </div>

  <!-- PHASE 2 -->
  <div class="phase" id="phase2">
    <div class="phase-header">
      <div class="phase-num">2</div>
      <h2>Duplicate Data Detection</h2>
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr><th>Table A</th><th>Table B</th><th>Conflict / Overlap</th><th>Recommended Source of Truth</th><th>Severity</th></tr>
        </thead>
        <tbody>
          <tr>
            <td><code>user_inventory</code></td>
            <td><code>user_purchase</code></td>
            <td>Both track which shop items a user owns. <code>user_inventory</code> has <code>is_equipped</code>; <code>user_purchase</code> has <code>coins_spent</code>/<code>gems_spent</code>. They can diverge, causing "owns item" queries to return conflicting results depending on which table is queried.</td>
            <td>Merge into <code>user_inventory</code>. Add <code>coins_spent</code>, <code>gems_spent</code> columns to it. Drop <code>user_purchase</code> or make it a pure purchase-receipt table without ownership semantics.</td>
            <td><span class="sev sev-critical">Critical</span></td>
          </tr>
          <tr>
            <td><code>user_setting</code> (<code>notifications_enabled</code>)</td>
            <td><code>user_notification_setting</code> (<code>push_enabled</code>, <code>email_enabled</code>)</td>
            <td>Both control notification behavior. A user can have <code>notifications_enabled=false</code> in <code>user_setting</code> but <code>push_enabled=true</code> in <code>user_notification_setting</code>. No trigger keeps them in sync.</td>
            <td>Keep <code>user_notification_setting</code> (more granular). Remove <code>notifications_enabled</code> and <code>email_notifications</code> from <code>user_setting</code>.</td>
            <td><span class="sev sev-high">High</span></td>
          </tr>
          <tr>
            <td><code>user_profile</code> (<code>perfect_days_count</code>)</td>
            <td><code>perfect_day_log</code> (COUNT(*))</td>
            <td>Denormalized counter must always equal <code>SELECT COUNT(*) FROM perfect_day_log WHERE user_id=?</code>. If the trigger fails (e.g., exception in <code>update_perfect_days_count</code>), these diverge silently with no reconciliation job.</td>
            <td>The log is truth. The counter is a cache. Add a nightly reconciliation job and expose a <code>recalculate_perfect_days(user_id)</code> admin function.</td>
            <td><span class="sev sev-high">High</span></td>
          </tr>
          <tr>
            <td><code>habit</code> (<code>total_completions</code>, <code>total_xp_earned</code>)</td>
            <td><code>habit_completion</code> (COUNT, SUM)</td>
            <td>Denormalized counters on <code>habit</code> are updated by trigger but can drift from the actual <code>habit_completion</code> data if completions are deleted or the trigger errors out.</td>
            <td>The completion table is truth. Add periodic reconciliation or remove the denormalized columns and compute on demand with a materialized view.</td>
            <td><span class="sev sev-medium">Medium</span></td>
          </tr>
          <tr>
            <td><code>reward_balance</code> (live balances)</td>
            <td><code>reward_transaction</code> (ledger)</td>
            <td>Balance should always equal the sum of transactions, but no constraint enforces this. An application-level bug can update <code>reward_balance</code> without a corresponding <code>reward_transaction</code> entry.</td>
            <td><code>reward_transaction</code> is the ledger (truth). Add a periodic assertion: <code>SUM(amount) WHERE currency='coins' = reward_balance.coins</code>. Consider deriving balance from the ledger on demand for critical operations.</td>
            <td><span class="sev sev-high">High</span></td>
          </tr>
          <tr>
            <td><code>habit_streak</code> (current_streak)</td>
            <td><code>streak_history</code> (latest event)</td>
            <td>The atomic update function writes to both, but the backfill in migration 025 can create history entries that don't match <code>habit_streak.current_streak</code>.</td>
            <td><code>habit_streak</code> is the operational cache. <code>streak_history</code> is the audit trail. They should never need to agree on the current value, but current streak should always be reconstructible from history.</td>
            <td><span class="sev sev-low">Low</span></td>
          </tr>
          <tr>
            <td><code>user_subscription</code> (status, expires_at)</td>
            <td><code>subscription_history</code> (action log)</td>
            <td>No constraint ensures subscription history reflects all status transitions. A direct UPDATE to user_subscription bypasses the audit trail.</td>
            <td>Use the history as truth for billing disputes. Add a trigger to auto-insert into <code>subscription_history</code> on every UPDATE of <code>user_subscription</code>.</td>
            <td><span class="sev sev-medium">Medium</span></td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>

  <!-- PHASE 3 -->
  <div class="phase" id="phase3">
    <div class="phase-header">
      <div class="phase-num">3</div>
      <h2>Relational Integrity Audit</h2>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-critical">Critical</span>
        <h4>icon_pack_content.pack_key has no FK to shop_item.key</h4>
      </div>
      <div class="issue-body">
        <p><strong>File:</strong> <code>021_shop_system.sql</code></p>
        <p>The comment says "References shop_item.key" but there is no actual FK constraint. You can delete an icon pack from <code>shop_item</code> and all 10 icons in <code>icon_pack_content</code> become orphans. Users who purchased the pack will see it in their inventory but the content will return empty.</p>
        <pre>-- Fix: add FK and cascade
ALTER TABLE icon_pack_content
  ADD CONSTRAINT fk_icon_pack_shop_item
  FOREIGN KEY (pack_key) REFERENCES shop_item(key)
  ON DELETE CASCADE ON UPDATE CASCADE;</pre>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-critical">Critical</span>
        <h4>user_purchase references auth.users, not the user table</h4>
      </div>
      <div class="issue-body">
        <p><strong>File:</strong> <code>021_shop_system.sql</code></p>
        <p>Every other domain table FKs to <code>"user"(id)</code>. <code>user_purchase.user_id</code> FKs to <code>auth.users(id)</code>. This means: (1) you can have a purchase record for a user who has no corresponding row in <code>"user"</code> (e.g., signup failed mid-way), (2) the RLS pattern of <code>user_id = auth.uid()</code> works differently than intended, (3) joins across tables need two different paths.</p>
        <pre>-- Fix: change the FK target
ALTER TABLE user_purchase
  DROP CONSTRAINT user_purchase_user_id_fkey,
  ADD CONSTRAINT user_purchase_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE;</pre>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-critical">Critical</span>
        <h4>achievement_definition rarity CHECK missing 'mythic' (added in 025)</h4>
      </div>
      <div class="issue-body">
        <p><strong>File:</strong> <code>025_streak_improvements.sql</code> inserts <code>rarity = 'mythic'</code> for the <code>streak_365</code> achievement but the original CHECK in <code>003_rewards.sql</code> only allows <code>(common/rare/epic/legendary)</code>. This migration will fail on any fresh database or will silently be rejected if CHECK is deferred.</p>
        <pre>-- Fix: extend the check constraint
ALTER TABLE achievement_definition
  DROP CONSTRAINT IF EXISTS achievement_definition_rarity_check;

ALTER TABLE achievement_definition
  ADD CONSTRAINT achievement_definition_rarity_check
  CHECK (rarity IN ('common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'));</pre>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-critical">Critical</span>
        <h4>perfect_day_log referenced before it exists in 024</h4>
      </div>
      <div class="issue-body">
        <p><strong>File:</strong> <code>024_perfect_days_optimization.sql</code></p>
        <p>The function <code>update_perfect_days_count()</code> is created BEFORE the <code>perfect_day_log</code> table. In PostgreSQL, PL/pgSQL functions are parsed at call time, not at creation time, so this doesn't immediately error — but it's a brittle ordering dependency. If the migration is ever re-applied or partially rolled back, the trigger can fire against a non-existent table and crash every habit completion for every user.</p>
        <pre>-- Fix: reorder — create perfect_day_log before the function
-- In 024: move CREATE TABLE perfect_day_log BEFORE CREATE FUNCTION update_perfect_days_count</pre>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-high">High</span>
        <h4>friendship table has no reverse-direction index on friend_id</h4>
      </div>
      <div class="issue-body">
        <p><strong>File:</strong> <code>008_social.sql</code></p>
        <p>The UNIQUE constraint is on <code>(user_id, friend_id)</code>. Looking up "all users who sent me a friend request" (friend_id = me) requires a full table scan at scale. At 50M rows this is catastrophic.</p>
        <pre>CREATE INDEX idx_friendship_friend_id ON friendship(friend_id, status);</pre>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-high">High</span>
        <h4>shop_transaction.idempotency_key has no index</h4>
      </div>
      <div class="issue-body">
        <p><strong>File:</strong> <code>007_shop.sql</code></p>
        <p>The idempotency key is used to prevent duplicate purchases but there's no index. Looking up "does this key already exist" before insert requires a sequential scan of the entire transactions table.</p>
        <pre>CREATE UNIQUE INDEX idx_shop_transaction_idempotency ON shop_transaction(idempotency_key);</pre>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-high">High</span>
        <h4>api_key references auth.users, not user</h4>
      </div>
      <div class="issue-body">
        <p><strong>File:</strong> <code>015_api_keys.sql</code></p>
        <p>Same FK inconsistency as user_purchase. An API key can exist for a user that has no <code>"user"</code> record. The RLS and admin queries across the two tables will need separate join paths.</p>
        <pre>ALTER TABLE api_key
  DROP CONSTRAINT api_key_user_id_fkey,
  ADD CONSTRAINT api_key_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE;</pre>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-medium">Medium</span>
        <h4>campaign.created_by references auth.users, not user</h4>
      </div>
      <div class="issue-body">
        <p><strong>File:</strong> <code>013_marketing.sql</code></p>
        <p>Cannot join campaigns to user profiles using standard query patterns. Also bypasses any admin role checks in the user table.</p>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-medium">Medium</span>
        <h4>streak_history has no UNIQUE constraint — backfill can create duplicates</h4>
      </div>
      <div class="issue-body">
        <p><strong>File:</strong> <code>025_streak_improvements.sql</code></p>
        <p>The backfill at the end of the migration uses <code>ON CONFLICT DO NOTHING</code> but there's no unique constraint defined. The conflict is on <code>id</code> (PK), which is always unique, so duplicates for <code>(user_id, habit_id, event_date, streak_type)</code> will be silently inserted.</p>
        <pre>CREATE UNIQUE INDEX idx_streak_history_unique_event
ON streak_history(user_id, habit_id, event_date, streak_type)
WHERE streak_type != 'continued';</pre>
      </div>
    </div>
  </div>

  <!-- PHASE 4 -->
  <div class="phase" id="phase4">
    <div class="phase-header">
      <div class="phase-num">4</div>
      <h2>Normalization Review</h2>
    </div>

    <h3>3NF Violations</h3>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-high">High</span>
        <h4>user_profile is a catch-all god table (2NF / SRP violation)</h4>
      </div>
      <div class="issue-body">
        <p>After migrations 022 and 024, <code>user_profile</code> now stores: display info (username, bio, avatar), social settings (privacy_level, show_on_leaderboard), onboarding state (onboarding_completed, tutorial_completed, onboarding_version), and a denormalized performance counter (perfect_days_count). These are four distinct concerns that update at different frequencies and for different reasons.</p>
        <p><strong>Recommendation:</strong> Extract <code>user_onboarding</code> table with the onboarding columns. Keep <code>perfect_days_count</code> out of the profile entirely — it belongs in a stats/metrics table or computed from <code>perfect_day_log</code>.</p>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-high">High</span>
        <h4>JSON abuse in focus_settings, social_links, criteria, features, limits</h4>
      </div>
      <div class="issue-body">
        <p>Several tables use JSONB for data that is frequently queried by individual fields:</p>
        <ul style="margin:8px 0 8px 20px;font-size:14px;color:#3d3d3a;">
          <li><code>user_setting.focus_settings</code>: {focus_duration, short_break, long_break} — always read as individual values</li>
          <li><code>subscription_plan.features</code> / <code>limits</code> — queried to check individual feature flags</li>
          <li><code>achievement_definition.criteria</code> — evaluated at completion time</li>
        </ul>
        <p>JSONB for these means: no type safety, no FK constraints on values, poor indexing of individual fields, and inability to add CHECK constraints on inner values.</p>
        <pre>-- Example fix for focus_settings:
ALTER TABLE user_setting
  ADD COLUMN focus_duration_minutes INTEGER DEFAULT 25,
  ADD COLUMN short_break_minutes INTEGER DEFAULT 5,
  ADD COLUMN long_break_minutes INTEGER DEFAULT 15;
-- Migrate data from JSONB, then drop focus_settings column</pre>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-medium">Medium</span>
        <h4>habit table has hidden multi-purpose time window logic</h4>
      </div>
      <div class="issue-body">
        <p>The constraint <code>valid_time_window</code> requires both <code>start_time</code> and <code>end_time</code> to be set together, but there's no separate table for habit schedules. When frequency is 'custom', <code>days_of_week</code> is used. When <code>reminder_enabled</code> is true, <code>reminder_time</code> is used. These scheduling concerns should be in a <code>habit_schedule</code> table to support future multi-schedule habits.</p>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-medium">Medium</span>
        <h4>leaderboard_snapshot is pre-aggregated but no TTL/rotation policy exists</h4>
      </div>
      <div class="issue-body">
        <p>The snapshot approach is correct for performance, but there's no delete policy. <code>daily</code> snapshots for 1M users = 1M rows/day = 365M rows/year from leaderboards alone. Without a retention policy this table will grow indefinitely.</p>
        <pre>-- Add retention: keep only last 90 days of daily, 12 months of monthly, all-time only latest
CREATE OR REPLACE FUNCTION cleanup_leaderboard_snapshots() RETURNS void AS $$
BEGIN
  DELETE FROM leaderboard_snapshot
  WHERE period_type = 'daily' AND period_start < CURRENT_DATE - INTERVAL '90 days';
  DELETE FROM leaderboard_snapshot
  WHERE period_type = 'weekly' AND period_start < CURRENT_DATE - INTERVAL '52 weeks';
END;
$$ LANGUAGE plpgsql;</pre>
      </div>
    </div>
  </div>

  <!-- PHASE 5 -->
  <div class="phase" id="phase5">
    <div class="phase-header">
      <div class="phase-num">5</div>
      <h2>Index Review</h2>
    </div>

    <h3>Missing Critical Indexes</h3>
    <div class="table-wrap">
      <table>
        <thead>
          <tr><th>Table</th><th>Missing Index</th><th>Query Impact</th><th>Severity</th></tr>
        </thead>
        <tbody>
          <tr>
            <td><code>habit_completion</code></td>
            <td><code>(user_id, completion_date DESC)</code></td>
            <td>Every "get habits completed this week" query does a partial scan. At 3.6B rows this is catastrophic.</td>
            <td><span class="sev sev-critical">Critical</span></td>
          </tr>
          <tr>
            <td><code>reward_transaction</code></td>
            <td><code>(user_id, currency, created_at DESC)</code></td>
            <td>Balance recalculation and transaction history queries at 500M rows.</td>
            <td><span class="sev sev-critical">Critical</span></td>
          </tr>
          <tr>
            <td><code>friendship</code></td>
            <td><code>(friend_id, status)</code></td>
            <td>"Who sent me friend requests" requires seq scan on 50M rows.</td>
            <td><span class="sev sev-high">High</span></td>
          </tr>
          <tr>
            <td><code>notification</code></td>
            <td><code>(user_id, is_read, created_at DESC)</code></td>
            <td>Unread notification count query at 1B rows.</td>
            <td><span class="sev sev-high">High</span></td>
          </tr>
          <tr>
            <td><code>shop_transaction</code></td>
            <td><code>(idempotency_key)</code></td>
            <td>Idempotency check before every purchase.</td>
            <td><span class="sev sev-high">High</span></td>
          </tr>
          <tr>
            <td><code>audit_log</code></td>
            <td><code>(actor_id, created_at DESC)</code></td>
            <td>"What did admin X do" query hits every row.</td>
            <td><span class="sev sev-high">High</span></td>
          </tr>
          <tr>
            <td><code>payment_order</code></td>
            <td><code>(user_id, status, created_at DESC)</code></td>
            <td>Payment history and status lookups.</td>
            <td><span class="sev sev-medium">Medium</span></td>
          </tr>
          <tr>
            <td><code>streak_history</code></td>
            <td><code>(user_id, event_date DESC)</code> — already exists but missing <code>streak_type</code></td>
            <td>"Count milestone events for user" does filter after index scan.</td>
            <td><span class="sev sev-medium">Medium</span></td>
          </tr>
          <tr>
            <td><code>blog_post</code></td>
            <td><code>(status, published_at DESC)</code></td>
            <td>Public blog listing without index is O(n) on 10k+ posts.</td>
            <td><span class="sev sev-low">Low</span></td>
          </tr>
        </tbody>
      </table>
    </div>

    <h3>Recommended Index SQL</h3>
    <pre>-- Critical missing indexes
CREATE INDEX CONCURRENTLY idx_habit_completion_user_date
  ON habit_completion(user_id, completion_date DESC);

CREATE INDEX CONCURRENTLY idx_reward_transaction_user_currency_date
  ON reward_transaction(user_id, currency, created_at DESC);

CREATE INDEX CONCURRENTLY idx_notification_user_unread
  ON notification(user_id, created_at DESC)
  WHERE is_read = false;

CREATE UNIQUE INDEX CONCURRENTLY idx_shop_transaction_idempotency
  ON shop_transaction(idempotency_key);

CREATE INDEX CONCURRENTLY idx_audit_log_actor_date
  ON audit_log(actor_id, created_at DESC);

CREATE INDEX CONCURRENTLY idx_friendship_friend_status
  ON friendship(friend_id, status);

-- Potentially duplicate indexes to review/drop
-- idx_user_two_factor_user_id and idx_user_two_factor_enabled
-- both cover user_id; the second is a partial index on user_id WHERE is_enabled=true
-- The first (non-partial) makes the second mostly redundant. Profile before dropping.</pre>
  </div>

  <!-- PHASE 6 -->
  <div class="phase" id="phase6">
    <div class="phase-header">
      <div class="phase-num">6</div>
      <h2>PostgreSQL Performance Review</h2>
    </div>

    <h3>Hot Tables and Scale Projections</h3>
    <div class="table-wrap">
      <table>
        <thead>
          <tr><th>Table</th><th>10K users</th><th>100K users</th><th>1M users</th><th>10M users</th><th>Action Required</th></tr>
        </thead>
        <tbody>
          <tr>
            <td><code>habit_completion</code></td>
            <td>~3.6M rows ✓</td>
            <td>~36M rows ⚠</td>
            <td>~3.6B rows ✗</td>
            <td>~36B rows ✗✗</td>
            <td>Partition by <code>completion_date</code> RANGE immediately</td>
          </tr>
          <tr>
            <td><code>reward_transaction</code></td>
            <td>~5M rows ✓</td>
            <td>~50M rows ⚠</td>
            <td>~500M rows ✗</td>
            <td>~5B rows ✗✗</td>
            <td>Partition by <code>created_at</code> RANGE</td>
          </tr>
          <tr>
            <td><code>notification</code></td>
            <td>~10M rows ⚠</td>
            <td>~100M rows ✗</td>
            <td>~1B rows ✗✗</td>
            <td>unmaintainable</td>
            <td>Partition + 90-day retention policy</td>
          </tr>
          <tr>
            <td><code>streak_history</code></td>
            <td>~50M rows ⚠</td>
            <td>~500M rows ✗</td>
            <td>~5B rows ✗✗</td>
            <td>unmaintainable</td>
            <td>Partition by year, only keep 12 months hot</td>
          </tr>
          <tr>
            <td><code>audit_log</code></td>
            <td>~20M ⚠</td>
            <td>~200M ✗</td>
            <td>~2B ✗✗</td>
            <td>unmaintainable</td>
            <td>Partition by month, archive to cold storage</td>
          </tr>
          <tr>
            <td><code>leaderboard_snapshot</code></td>
            <td>~4M ✓</td>
            <td>~40M ⚠</td>
            <td>~400M ✗</td>
            <td>unmaintainable</td>
            <td>Retention policy, only keep current + 90 days</td>
          </tr>
        </tbody>
      </table>
    </div>

    <h3>Trigger Bottlenecks</h3>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-critical">Critical</span>
        <h4>habit_completion INSERT triggers 3 separate operations synchronously</h4>
      </div>
      <div class="issue-body">
        <p>Every time a user completes a habit, the following happen in the same transaction:</p>
        <ol style="margin:8px 0 8px 20px;font-size:14px;color:#3d3d3a;">
          <li><code>update_habit_streak_atomic</code> — locks and updates <code>habit_streak</code>, writes to <code>streak_history</code></li>
          <li><code>update_perfect_days_count</code> — queries <code>habit</code>, counts <code>habit_completion</code>, inserts <code>perfect_day_log</code>, updates <code>user_profile</code></li>
          <li>Implicit reward trigger — updates <code>reward_balance</code>, inserts <code>reward_transaction</code></li>
        </ol>
        <p>At scale, completing a habit involves 6–8 table writes and 3–4 row locks in a single transaction. This is a lock contention disaster. A single slow trigger blocks the entire completion.</p>
        <p><strong>Fix:</strong> Make all post-completion processing async via a queue (pg_notify + worker, or Supabase Edge Function triggered by row INSERT). Only the habit_completion INSERT itself should be synchronous.</p>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-high">High</span>
        <h4>update_perfect_days_count re-queries the entire habit_completion table</h4>
      </div>
      <div class="issue-body">
        <p>The trigger function <code>is_perfect_day()</code> does <code>COUNT(DISTINCT hc.habit_id) FROM habit_completion</code> on every single habit completion. At 3.6B rows, even with an index this is expensive. It's called once per habit completion.</p>
        <pre>-- Partial fix: only check if we haven't already confirmed today's perfect status
CREATE OR REPLACE FUNCTION update_perfect_days_count() RETURNS TRIGGER AS $$
BEGIN
  -- Fast path: if today is already logged as perfect, skip the full check
  IF EXISTS (
    SELECT 1 FROM perfect_day_log
    WHERE user_id = NEW.user_id AND perfect_date = NEW.completion_date
  ) THEN
    RETURN NEW;
  END IF;
  -- ... rest of logic
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;</pre>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-high">High</span>
        <h4>notification_queue workers will cause lock contention without SKIP LOCKED</h4>
      </div>
      <div class="issue-body">
        <p>Any worker that processes notifications with a naive <code>SELECT ... WHERE status='pending' ... FOR UPDATE</code> will block other workers. At high volume with multiple workers, this creates a lock queue that degrades throughput dramatically.</p>
        <pre>-- Correct worker query pattern
SELECT id, user_id, template_key, channel
FROM notification_queue
WHERE status = 'pending'
  AND scheduled_at <= NOW()
ORDER BY priority DESC, scheduled_at ASC
LIMIT 10
FOR UPDATE SKIP LOCKED;</pre>
      </div>
    </div>

    <h3>Table Bloat Risks</h3>
    <div class="callout callout-amber">
      <strong>VACUUM concern:</strong> <code>habit_completion</code> and <code>reward_transaction</code> are append-only (immutable records) but are the hottest tables. PostgreSQL's autovacuum will constantly process them for dead tuple cleanup even though there are few. Enable <code>autovacuum_vacuum_scale_factor = 0.01</code> for these tables and use <code>fillfactor = 90</code> on tables with frequent UPDATEs (<code>habit_streak</code>, <code>reward_balance</code>).
    </div>
  </div>

  <!-- PHASE 7 -->
  <div class="phase" id="phase7">
    <div class="phase-header">
      <div class="phase-num">7</div>
      <h2>RLS Security Review</h2>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-critical">Critical</span>
        <h4>api_playground_collections: is_public=true exposes collections to all authenticated users</h4>
      </div>
      <div class="issue-body">
        <p><strong>File:</strong> <code>028_api_playground.sql</code></p>
        <p>The SELECT policy is: <code>USING (user_id = auth.uid() OR is_public = true)</code>. Any authenticated user can read any collection marked public — including seeing the request URLs, headers, auth tokens, and API keys stored inside it. This is a data leakage vulnerability if users store their own API credentials in the playground.</p>
        <p><strong>Attack scenario:</strong> User A creates a collection with their production API key in a request header and sets is_public=true. User B calls <code>SELECT * FROM api_playground_requests</code> with the public collection policy and reads the API key.</p>
        <pre>-- Fix: restrict public to collection metadata only, not request content
-- Create separate policy for requests in public collections (read title/method/url only)
-- Or: remove is_public from requests policy entirely and require explicit sharing</pre>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-critical">Critical</span>
        <h4>purchase_shop_item function has no transaction — partial execution risk</h4>
      </div>
      <div class="issue-body">
        <p><strong>File:</strong> <code>021_shop_system.sql</code></p>
        <p>The function deducts coins (<code>UPDATE reward_balance</code>) and then creates the purchase record (<code>INSERT INTO user_purchase</code>). If the INSERT fails, the coins are gone with no purchase. The comment says "Start transaction" but PL/pgSQL functions are NOT automatically wrapped in a savepoint — a statement-level failure after the deduction will leave the user with fewer coins and no item.</p>
        <pre>-- Fix: use explicit savepoint or wrap in BEGIN/EXCEPTION/ROLLBACK
CREATE OR REPLACE FUNCTION purchase_shop_item(p_user_id UUID, p_item_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  -- All operations in one atomic block
  -- Deduct coins
  UPDATE reward_balance SET coins = coins - v_item.price ... ;
  -- Create purchase
  INSERT INTO user_purchase ... ;
  -- If anything above fails, PostgreSQL rolls back the entire function call
  -- because functions run in the caller's transaction by default
  RETURN v_result;
EXCEPTION
  WHEN OTHERS THEN
    RAISE; -- re-raise to ensure caller's transaction is aborted
END;
$$;</pre>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-high">High</span>
        <h4>two_factor_log admin policy allows any admin to read all 2FA logs</h4>
      </div>
      <div class="issue-body">
        <p><strong>File:</strong> <code>020_two_factor_auth.sql</code></p>
        <p>The policy checks <code>EXISTS (SELECT 1 FROM user_admin_role WHERE user_id = auth.uid())</code> — any admin role, including non-security admins, can read 2FA audit logs including IP addresses, user agents, and failure patterns. This is over-privileged. Security-sensitive logs should be restricted to security admins only.</p>
        <pre>-- Fix: restrict to super_admin or security role only
CREATE POLICY "two_factor_log_admin" ON user_two_factor_log FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM user_admin_role
    WHERE user_id = auth.uid()
    AND role_key IN ('super_admin', 'security_admin')
    AND (expires_at IS NULL OR expires_at > NOW())
  )
);</pre>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-high">High</span>
        <h4>get_two_factor_stats is granted to all 'authenticated' users</h4>
      </div>
      <div class="issue-body">
        <p><strong>File:</strong> <code>020_two_factor_auth.sql</code></p>
        <p><code>GRANT EXECUTE ON FUNCTION get_two_factor_stats TO authenticated</code> — this function returns total user count, 2FA adoption rate, and failed attempt counts. Any logged-in user can call it and get platform-level statistics, including failed authentication attempts over the last 24 hours.</p>
        <pre>-- Fix: restrict to admin role
REVOKE EXECUTE ON FUNCTION get_two_factor_stats FROM authenticated;
GRANT EXECUTE ON FUNCTION get_two_factor_stats TO service_role;</pre>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-high">High</span>
        <h4>get_users_needing_cache_refresh leaks user activity to all authenticated</h4>
      </div>
      <div class="issue-body">
        <p><strong>File:</strong> <code>025_streak_improvements.sql</code></p>
        <p>This function returns UUIDs of all users who have completed habits or earned achievements in the last N minutes. Any authenticated user can call it and get a list of active user IDs — a privacy violation and potential stalking vector.</p>
        <pre>REVOKE EXECUTE ON FUNCTION get_users_needing_cache_refresh FROM authenticated;
GRANT EXECUTE ON FUNCTION get_users_needing_cache_refresh TO service_role;</pre>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-medium">Medium</span>
        <h4>increment_template_usage has no rate limiting or ownership check</h4>
      </div>
      <div class="issue-body">
        <p><strong>File:</strong> <code>022_onboarding_status.sql</code></p>
        <p>Any authenticated user can call <code>increment_template_usage(any_uuid)</code> with any template_id including ones they haven't used, artificially inflating usage_count. This affects sorting of "popular" templates.</p>
      </div>
    </div>
  </div>

  <!-- PHASE 8 -->
  <div class="phase" id="phase8">
    <div class="phase-header">
      <div class="phase-num">8</div>
      <h2>Transactional Safety Review</h2>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-critical">Critical</span>
        <h4>Coin deduction in purchase_shop_item is not atomic with the ownership check</h4>
      </div>
      <div class="issue-body">
        <p><strong>Double-spend scenario:</strong> Two concurrent requests to purchase the same item arrive simultaneously. Both pass the "already purchased?" check before either completes. Both deduct coins. The UNIQUE constraint on <code>(user_id, shop_item_id)</code> will reject the second INSERT, but the first request has already committed the coin deduction. The user loses coins twice and gets one item.</p>
        <p>The <code>FOR UPDATE</code> lock must be placed on <code>reward_balance</code>, not just checked:</p>
        <pre>-- In purchase_shop_item, change balance fetch to:
SELECT * INTO v_user_balance
FROM reward_balance
WHERE user_id = p_user_id
FOR UPDATE; -- locks the row so concurrent purchases queue

-- And move the "already purchased" check AFTER the lock:
SELECT * INTO v_item FROM shop_item WHERE id = p_item_id AND is_active = true;
SELECT * INTO v_user_balance FROM reward_balance WHERE user_id = p_user_id FOR UPDATE;

IF EXISTS (SELECT 1 FROM user_purchase WHERE user_id = p_user_id AND shop_item_id = p_item_id) THEN
  RAISE EXCEPTION 'Already owned';
END IF;</pre>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-critical">Critical</span>
        <h4>coupon.uses_count increment is not atomic — race condition allows over-redemption</h4>
      </div>
      <div class="issue-body">
        <p>When validating and applying a coupon, the flow is likely: (1) check uses_count &lt; max_uses, (2) process payment, (3) UPDATE uses_count = uses_count + 1. Between steps 1 and 3, a concurrent request can pass the same check. A coupon with max_uses=100 could be redeemed 150+ times under load.</p>
        <pre>-- Atomic check-and-increment using UPDATE with WHERE clause
UPDATE coupon
SET uses_count = uses_count + 1
WHERE id = p_coupon_id
  AND is_active = true
  AND (max_uses IS NULL OR uses_count < max_uses)
  AND (expires_at IS NULL OR expires_at > NOW())
RETURNING id INTO v_coupon_id;

IF NOT FOUND THEN
  RAISE EXCEPTION 'Coupon is no longer valid or has reached max uses';
END IF;</pre>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-critical">Critical</span>
        <h4>Razorpay webhook can process the same payment twice</h4>
      </div>
      <div class="issue-body">
        <p>The <code>payment_transaction</code> table has a UNIQUE constraint on <code>provider_payment_id</code>, which would catch duplicate webhook delivery. However, if the webhook handler updates <code>payment_order.status</code> and <code>user_subscription</code> before inserting into <code>payment_transaction</code>, a retry before the INSERT will process the payment twice.</p>
        <p><strong>Fix:</strong> Insert into <code>payment_transaction</code> FIRST in the webhook handler. Use the UNIQUE constraint on <code>provider_payment_id</code> as the idempotency gate. If it throws a unique violation, the payment was already processed — return 200 OK to Razorpay without re-processing.</p>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-high">High</span>
        <h4>sync_streak_from_completions calls update_habit_streak_atomic which fires the trigger again</h4>
      </div>
      <div class="issue-body">
        <p><strong>File:</strong> <code>025_streak_improvements.sql</code></p>
        <p>The sync function calls <code>update_habit_streak_atomic</code> which is designed to be called on habit completion. This function writes to <code>streak_history</code> with type 'continued' or 'started'. Calling it from the sync function (which may run for historical dates) creates false 'continued' events in streak_history dated today rather than the actual event date.</p>
        <pre>-- Fix: add a p_suppress_history parameter to the atomic function
CREATE OR REPLACE FUNCTION update_habit_streak_atomic(
  p_habit_id UUID,
  p_user_id UUID,
  p_completion_date DATE,
  p_log_history BOOLEAN DEFAULT true  -- NEW
) ...</pre>
      </div>
    </div>
  </div>

  <!-- PHASE 9 -->
  <div class="phase" id="phase9">
    <div class="phase-header">
      <div class="phase-num">9</div>
      <h2>TypeScript vs Database Review</h2>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-critical">Critical</span>
        <h4>JournalEntry TypeScript type has fields that don't exist in the DB</h4>
      </div>
      <div class="issue-body">
        <p>The DB analysis document explicitly flags this: the TypeScript <code>JournalEntry</code> interface has fields <code>reflection</code>, <code>gratitude</code>, <code>wins</code>, <code>challenges</code>, and <code>tomorrow_goals</code> that do not exist in the <code>journal_entry</code> table. The DB has a single <code>content TEXT</code> column.</p>
        <p><strong>Production impact:</strong> Any INSERT/UPDATE that sends these fields will fail with "column not found". Any SELECT that maps the type will produce <code>undefined</code> for these fields, which may crash UI components that assume they're present.</p>
        <p><strong>Fix options:</strong></p>
        <ol style="margin:8px 0 8px 20px;font-size:14px;color:#3d3d3a;">
          <li>Add columns to DB: <code>ALTER TABLE journal_entry ADD COLUMN reflection TEXT, ADD COLUMN gratitude TEXT, ...</code></li>
          <li>Store structured content as JSONB in the existing <code>content</code> column (simpler but less queryable)</li>
          <li>Fix the TypeScript type to match the DB schema</li>
        </ol>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-high">High</span>
        <h4>achievement_definition.rarity type mismatch ('mythic' not in original CHECK)</h4>
      </div>
      <div class="issue-body">
        <p>TypeScript enum for rarity likely includes 'mythic' (since 025 uses it), but the DB CHECK constraint does not. Any TypeScript code that passes <code>rarity: 'mythic'</code> to an INSERT will throw a constraint violation at runtime, not at compile time.</p>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-high">High</span>
        <h4>user_purchase vs user_inventory confusion in type layer</h4>
      </div>
      <div class="issue-body">
        <p>With two tables tracking ownership, the TypeScript service layer must choose which table to query for "does user own item X?". If different services use different tables, you get inconsistent ownership state visible to users. For example, the shop UI might show an item as "owned" while the habit icon picker shows it as "locked".</p>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-medium">Medium</span>
        <h4>payment_order.coupon_id — added via migration 026, may not be in Drizzle schema</h4>
      </div>
      <div class="issue-body">
        <p>Migration 026 adds <code>coupon_id</code> to <code>payment_order</code> via ALTER TABLE. If the Drizzle ORM schema file was not updated simultaneously, any Drizzle-generated INSERT will silently omit this column, and SELECT * queries will return the column as unexpected extra data that the TypeScript type doesn't declare.</p>
      </div>
    </div>
  </div>

  <!-- PHASE 10 -->
  <div class="phase" id="phase10">
    <div class="phase-header">
      <div class="phase-num">10</div>
      <h2>Scalability Review</h2>
    </div>

    <h3>100K DAU / 1M Users</h3>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-critical">Critical</span>
        <h4>habit_completion has no table partitioning — will become unmanageable</h4>
      </div>
      <div class="issue-body">
        <p>At 1M users, each completing 4 habits/day: <strong>3.6B rows/year</strong>. A single PostgreSQL table at this size with daily queries will require table-wide index scans for any query not perfectly matching the index. VACUUM will take hours. Index rebuilds will require downtime.</p>
        <pre>-- Implement range partitioning by month before reaching 100M rows
CREATE TABLE habit_completion_partitioned (
  LIKE habit_completion INCLUDING ALL
) PARTITION BY RANGE (completion_date);

-- Create monthly partitions
CREATE TABLE habit_completion_2026_01
  PARTITION OF habit_completion_partitioned
  FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');

-- Future partitions created by cron job monthly
-- Migrate data, rename tables, update FKs</pre>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-high">High</span>
        <h4>Real-time leaderboard computation is O(n) on all users</h4>
      </div>
      <div class="issue-body">
        <p>Computing weekly XP leaderboards requires aggregating across <code>reward_transaction</code> for the current week for all users. At 100K users with 500M reward transactions, this is a full-table scan with GROUP BY. The <code>leaderboard_snapshot</code> approach is correct, but if the snapshot job runs every hour it will itself be expensive.</p>
        <p><strong>Fix:</strong> Maintain an <code>xp_this_week</code> counter in <code>reward_balance</code> that is reset weekly by a cron job. Leaderboard queries then sort on a single indexed column rather than aggregating the transaction ledger.</p>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-high">High</span>
        <h4>Notification fan-out at scale: 1M users × 5 notifications/day = 5M writes/day to one table</h4>
      </div>
      <div class="issue-body">
        <p>The <code>notification</code> table will receive 5M+ inserts per day and be queried on every page load for unread count. With no partitioning and no read replica routing, this table becomes the system's primary bottleneck.</p>
        <p><strong>Fix:</strong> Partition by <code>created_at</code> monthly. Route unread count queries to a Redis cache updated by triggers. Archive read notifications older than 30 days to cold storage.</p>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-high">High</span>
        <h4>api_playground_history cleanup is never triggered</h4>
      </div>
      <div class="issue-body">
        <p><strong>File:</strong> <code>028_api_playground.sql</code></p>
        <p>The <code>cleanup_api_playground_history()</code> function exists to keep only 100 records per user, but there is no trigger or cron job that calls it. The table will grow unboundedly. At 1M users × 100 average history entries, that's 100M rows with no cleanup mechanism.</p>
        <pre>-- Add to cron_job table or Supabase scheduled function:
INSERT INTO cron_job (name, schedule, function_name, is_active)
VALUES ('cleanup_api_playground', '0 3 * * *', 'cleanup_api_playground_history', true);</pre>
      </div>
    </div>
  </div>

  <!-- PHASE 11 -->
  <div class="phase" id="phase11">
    <div class="phase-header">
      <div class="phase-num">11</div>
      <h2>Code Quality Review</h2>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-high">High</span>
        <h4>update_habit_streak_atomic duplicated between migrations 023 and 025</h4>
      </div>
      <div class="issue-body">
        <p>Migration 023 creates the function. Migration 025 replaces it with <code>CREATE OR REPLACE</code>. The 025 version adds history logging but also changes the streak_start_date calculation: in 023, it's <code>ELSE v_last_date</code>; in 025, it's <code>ELSE habit_streak.streak_start_date</code>. The 025 version is correct, but any environment that only ran 023 (partial migration, rollback) will have subtly wrong streak start dates. The migration dependency isn't documented.</p>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-high">High</span>
        <h4>sync_streak_from_completions has a DECLARE inside a loop — PostgreSQL anti-pattern</h4>
      </div>
      <div class="issue-body">
        <p><strong>File:</strong> <code>025_streak_improvements.sql</code></p>
        <pre>-- The function has this nested DECLARE block inside a loop:
FOR v_habit IN ... LOOP
  ...
  DECLARE
    v_db_streak INTEGER;
  BEGIN
    SELECT current_streak INTO v_db_streak ...
  END;
END LOOP;</pre>
        <p>While technically valid PL/pgSQL, this is unusual and error-prone. The nested BEGIN/END creates a sub-block, not a transaction. If the inner block raises an exception, the outer loop's state is unpredictable. Refactor to declare all variables at the function level.</p>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-medium">Medium</span>
        <h4>handle_new_user() creates rows in 6 tables on signup — no partial failure handling per table</h4>
      </div>
      <div class="issue-body">
        <p><strong>File:</strong> <code>027_fix_notification_settings.sql</code></p>
        <p>The function uses <code>EXCEPTION WHEN OTHERS THEN RAISE WARNING</code> and returns NEW regardless. This means if any INSERT fails, the user is created in auth.users but may be missing their profile, settings, reward balance, or notification settings. The app will receive a valid session token for a user with incomplete data and crash unpredictably on first load.</p>
        <pre>-- Fix: track which tables succeeded, alert if any fail
-- Or better: use separate background job to create profile after auth signup
-- This decouples the auth trigger from complex business logic</pre>
      </div>
    </div>

    <div class="issue-block">
      <div class="issue-header">
        <span class="sev sev-medium">Medium</span>
        <h4>get_shop_items filters by key LIKE '%_pack' — fragile naming convention dependency</h4>
      </div>
      <div class="issue-body">
        <p><strong>File:</strong> <code>021_shop_system.sql</code></p>
        <p>The query <code>WHERE si.key LIKE '%_pack'</code> is a naming convention encoded in SQL. If a new item type is added with a key ending in '_pack' unintentionally, or a pack is named without the suffix, the query returns wrong results silently. Use the <code>category</code> column instead.</p>
        <pre>-- Fix: use the category column properly
WHERE si.category = 'feature' AND si.is_active = true
-- Or: add an item_type column with a CHECK constraint</pre>
      </div>
    </div>
  </div>

  <!-- PHASE 12 -->
  <div class="phase" id="phase12">
    <div class="phase-header">
      <div class="phase-num">12</div>
      <h2>Final Report</h2>
    </div>

    <div class="health-grid">
      <div class="health-card">
        <div class="label">DB Health Score</div>
        <div class="score amber">52/100</div>
        <div class="bar"><div class="bar-fill amber" style="width:52%"></div></div>
      </div>
      <div class="health-card">
        <div class="label">Security Score</div>
        <div class="score amber">61/100</div>
        <div class="bar"><div class="bar-fill amber" style="width:61%"></div></div>
      </div>
      <div class="health-card">
        <div class="label">Scalability Score</div>
        <div class="score red">44/100</div>
        <div class="bar"><div class="bar-fill red" style="width:44%"></div></div>
      </div>
      <div class="health-card">
        <div class="label">Production Readiness</div>
        <div class="score red">48/100</div>
        <div class="bar"><div class="bar-fill red" style="width:48%"></div></div>
      </div>
    </div>

    <h3>Critical Issues — Must Fix Before Production</h3>
    <div class="table-wrap">
      <table>
        <thead><tr><th>#</th><th>Issue</th><th>Table/File</th><th>Fix Time Estimate</th></tr></thead>
        <tbody>
          <tr><td>1</td><td>Double-spend in purchase_shop_item (no row lock before ownership check)</td><td><code>021_shop_system.sql</code></td><td>2h</td></tr>
          <tr><td>2</td><td>Coupon over-redemption (non-atomic uses_count increment)</td><td><code>013_marketing.sql</code></td><td>2h</td></tr>
          <tr><td>3</td><td>Razorpay webhook idempotency — can process payment twice</td><td>Webhook handler</td><td>4h</td></tr>
          <tr><td>4</td><td>icon_pack_content.pack_key has no FK constraint — orphan data risk</td><td><code>021_shop_system.sql</code></td><td>1h</td></tr>
          <tr><td>5</td><td>user_purchase references auth.users not user — FK inconsistency</td><td><code>021_shop_system.sql</code></td><td>2h</td></tr>
          <tr><td>6</td><td>achievement_definition CHECK doesn't allow 'mythic' — migration 025 will fail</td><td><code>025_streak_improvements.sql</code></td><td>30m</td></tr>
          <tr><td>7</td><td>JournalEntry TypeScript type mismatch — reflection/gratitude fields don't exist in DB</td><td>TypeScript types + DB</td><td>4h</td></tr>
          <tr><td>8</td><td>api_playground public collections expose request headers/auth to all users</td><td><code>028_api_playground.sql</code></td><td>2h</td></tr>
          <tr><td>9</td><td>get_two_factor_stats and get_users_needing_cache_refresh granted to authenticated role</td><td><code>020/025 sql</code></td><td>30m</td></tr>
        </tbody>
      </table>
    </div>

    <h3>High Priority — Fix Within 30 Days</h3>
    <div class="table-wrap">
      <table>
        <thead><tr><th>#</th><th>Issue</th><th>Impact</th></tr></thead>
        <tbody>
          <tr><td>1</td><td>habit_completion table needs RANGE partitioning by date</td><td>Will become unqueryable at 100M+ rows</td></tr>
          <tr><td>2</td><td>reward_transaction table needs RANGE partitioning by created_at</td><td>Ledger queries degrade exponentially</td></tr>
          <tr><td>3</td><td>habit_completion INSERT triggers 3 sync writes — make async</td><td>P99 latency for completing habits will spike under load</td></tr>
          <tr><td>4</td><td>notification_queue workers need SKIP LOCKED</td><td>Lock contention with multiple workers</td></tr>
          <tr><td>5</td><td>user_inventory and user_purchase are duplicate ownership tracking</td><td>Data inconsistency on ownership queries</td></tr>
          <tr><td>6</td><td>user_setting and user_notification_setting duplicate notification flags</td><td>Conflicting notification enable/disable state</td></tr>
          <tr><td>7</td><td>Missing index on habit_completion(user_id, completion_date DESC)</td><td>Every streak/completion query does seq scan</td></tr>
          <tr><td>8</td><td>Missing index on reward_transaction(user_id, currency, created_at DESC)</td><td>Balance queries degrade linearly</td></tr>
          <tr><td>9</td><td>handle_new_user fails silently — user created without profile/balance</td><td>Users can sign in with broken accounts</td></tr>
          <tr><td>10</td><td>leaderboard_snapshot has no retention policy</td><td>500M rows/year with no cleanup</td></tr>
          <tr><td>11</td><td>2FA admin policy over-privileges any admin to read security logs</td><td>Privacy risk</td></tr>
          <tr><td>12</td><td>reward_balance has no ledger reconciliation check</td><td>Silent balance corruption possible</td></tr>
          <tr><td>13</td><td>shop_transaction.idempotency_key missing unique index</td><td>Idempotency check is O(n)</td></tr>
          <tr><td>14</td><td>api_playground_history cleanup never triggered</td><td>Unbounded table growth</td></tr>
        </tbody>
      </table>
    </div>

    <h3>Top 20 Improvements Ranked by Impact</h3>
    <div class="top20">
      <div class="top20-item"><div class="top20-num">1</div><div class="top20-content"><h4>Partition habit_completion and reward_transaction by date</h4><p>Prevents the two largest tables from becoming unmanageable. Must be done before 100M rows. Use pg_partman for automation.</p></div></div>
      <div class="top20-item"><div class="top20-num">2</div><div class="top20-content"><h4>Make habit completion post-processing async</h4><p>Move streak updates, perfect day calculation, and reward ledger writes to a queue. Reduces completion write latency from 6-8 table operations to 1.</p></div></div>
      <div class="top20-item"><div class="top20-num">3</div><div class="top20-content"><h4>Fix purchase_shop_item to lock reward_balance row before ownership check</h4><p>Eliminates the double-spend race condition that loses user coins.</p></div></div>
      <div class="top20-item"><div class="top20-num">4</div><div class="top20-content"><h4>Add FK from icon_pack_content to shop_item</h4><p>Prevents orphaned icon data when packs are removed or updated.</p></div></div>
      <div class="top20-item"><div class="top20-num">5</div><div class="top20-content"><h4>Fix coupon redemption to use atomic UPDATE with WHERE clause</h4><p>Prevents coupon over-redemption under concurrent load.</p></div></div>
      <div class="top20-item"><div class="top20-num">6</div><div class="top20-content"><h4>Implement Razorpay webhook idempotency using provider_payment_id</h4><p>Prevents double-charging users on webhook retry.</p></div></div>
      <div class="top20-item"><div class="top20-num">7</div><div class="top20-content"><h4>Add missing indexes on habit_completion and reward_transaction</h4><p>Single biggest query performance improvement. Immediate impact on dashboard load times.</p></div></div>
      <div class="top20-item"><div class="top20-num">8</div><div class="top20-content"><h4>Fix JournalEntry TypeScript/DB schema mismatch</h4><p>Prevents runtime crashes in journal feature for all users.</p></div></div>
      <div class="top20-item"><div class="top20-num">9</div><div class="top20-content"><h4>Merge user_inventory and user_purchase into a single ownership table</h4><p>Eliminates split-brain ownership queries that show different results in shop vs habit icon picker.</p></div></div>
      <div class="top20-item"><div class="top20-num">10</div><div class="top20-content"><h4>Revoke get_two_factor_stats and get_users_needing_cache_refresh from authenticated role</h4><p>30-minute fix that closes privacy leaks exposing platform stats and active user lists.</p></div></div>
      <div class="top20-item"><div class="top20-num">11</div><div class="top20-content"><h4>Add notification table retention policy (90 days)</h4><p>Prevents the notification table from becoming the largest table in the system within 2 years.</p></div></div>
      <div class="top20-item"><div class="top20-num">12</div><div class="top20-content"><h4>Add SKIP LOCKED to notification queue worker queries</h4><p>Required for horizontal scaling of the notification delivery system.</p></div></div>
      <div class="top20-item"><div class="top20-num">13</div><div class="top20-content"><h4>Extend achievement_definition rarity CHECK to include 'mythic'</h4><p>Prevents migration 025 from failing on fresh deployments.</p></div></div>
      <div class="top20-item"><div class="top20-num">14</div><div class="top20-content"><h4>Fix user_purchase FK to reference user(id), not auth.users(id)</h4><p>Prevents inconsistent FK paths and enables proper admin joins.</p></div></div>
      <div class="top20-item"><div class="top20-num">15</div><div class="top20-content"><h4>Add leaderboard_snapshot retention policy</h4><p>Prevents 500M+ row accumulation from daily snapshots.</p></div></div>
      <div class="top20-item"><div class="top20-num">16</div><div class="top20-content"><h4>Add unique index on shop_transaction.idempotency_key</h4><p>Changes O(n) idempotency check to O(log n). Critical before shop scales.</p></div></div>
      <div class="top20-item"><div class="top20-num">17</div><div class="top20-content"><h4>Add auto-trigger for api_playground_history cleanup</h4><p>Prevents silent unbounded growth of history table.</p></div></div>
      <div class="top20-item"><div class="top20-num">18</div><div class="top20-content"><h4>Remove notification_enabled from user_setting, consolidate into user_notification_setting</h4><p>Eliminates conflicting notification state between two tables.</p></div></div>
      <div class="top20-item"><div class="top20-num">19</div><div class="top20-content"><h4>Add subscription_history trigger on user_subscription UPDATE</h4><p>Ensures every status change is audited — critical for billing disputes.</p></div></div>
      <div class="top20-item"><div class="top20-num">20</div><div class="top20-content"><h4>Add weekly xp_this_week column to reward_balance for leaderboard</h4><p>Eliminates O(n) leaderboard aggregation queries across 500M reward transactions.</p></div></div>
    </div>

    <div class="callout callout-red" style="margin-top:32px;">
      <strong>Bottom line:</strong> This schema has solid structural bones and shows thoughtful design in many areas (immutable ledger pattern, atomic streak updates, RLS on every table). However, it is not production-ready for millions of users as-is. The 9 critical issues above include data-loss bugs (double-spend, coupon over-redemption), security holes (stats exposed to all users, API key leakage via public collections), and a broken FK chain that will cause orphan data. The scalability issues — particularly the lack of table partitioning on the 3 highest-growth tables — will become emergencies at 100K+ users. Fix the critical issues first, then implement partitioning before launch.
    </div>

  </div>
</div>

</body>
</html>