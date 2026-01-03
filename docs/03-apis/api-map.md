# API Endpoint Map

**Last Updated:** December 25, 2025  
**Total Endpoints:** 80+ across 15 categories  
**Documentation Status:** 15/15 categories documented  

Complete inventory of all backend API endpoints with security status.

## Authentication APIs ✅

See [[auth]] for full documentation.

- POST /api/auth/login - User login
- POST /api/auth/signup - User registration
- POST /api/auth/logout - User logout
- POST /api/auth/refresh - Token refresh
- GET /api/auth/me - Current user
- POST /api/auth/reset-password - Password reset
- POST /api/auth/update-password - Password update
- GET /api/auth/profile - Auth profile

## Habits APIs ✅

See [[habits]] for full documentation.

- GET /api/habits - Fetch all habits with today's status
- POST /api/habits - Create new habit
- GET /api/habits/[id] - Fetch single habit
- PUT /api/habits/[id] - Update habit
- DELETE /api/habits/[id] - Soft delete habit
- POST /api/habits/[id]/complete - Complete habit
- POST /api/habits/[id]/undo - Undo completion
- PUT /api/habits/reorder - Update sort order
- GET /api/habits/analytics - Get analytics
- GET /api/habits/stats - Get statistics
- GET /api/habits/streak - Get streak info

## Rewards APIs ✅

See [[rewards]] for full documentation.

- GET /api/rewards - Fetch user XP, coins, level, streaks
- POST /api/rewards/add-coins - Add coins ✅ ADMIN ONLY
- POST /api/rewards/add-xp - Add XP ✅ ADMIN ONLY
- POST /api/rewards/spend-coins - Spend coins
- GET /api/rewards/badges - Get earned badges

## Shop APIs ✅

See [[shop]] for full documentation.

- GET /api/shop - Get shop items
- GET /api/shop/[id] - Get item details
- POST /api/shop/purchase - Purchase item
- GET /api/shop/badges - Get purchasable badges
- GET /api/inventory - Get user inventory
- GET /api/inventory/boosts - Get active boosts
- GET /api/inventory/icons - Get owned icons
- PUT /api/inventory/[id]/equip - Equip item

## Billing APIs ⚠️

See [[billing]] for full documentation.

- POST /api/billing/create-order - Create payment order
- POST /api/billing/verify - Verify payment ⚠️ Race condition
- GET /api/billing/orders - Get order history
- GET /api/billing/plan - Get current plan
- POST /api/billing/upgrade - Manual upgrade (admin)
- POST /api/billing/cancel - Cancel subscription

## Admin APIs ✅

See [[admin]] for full documentation.

- GET /api/admin/users - List users
- GET /api/admin/users/[id] - User details
- PUT /api/admin/users/[id] - Update user
- POST /api/admin/users/[id]/ban - Ban user
- DELETE /api/admin/users/[id]/ban - Unban user
- POST /api/admin/users/[id]/admin - Grant admin
- DELETE /api/admin/users/[id]/admin - Revoke admin
- GET /api/admin/analytics - System analytics
- GET /api/admin/audit-logs - Audit logs
- GET /api/admin/badges - List badges
- POST /api/admin/badges - Create badge
- GET /api/admin/settings - System settings
- PUT /api/admin/settings - Update setting
- POST /api/admin/settings - Create setting
- GET /api/admin/feature-flags - Feature flags
- PUT /api/admin/feature-flags/[id] - Update flag

## Social APIs ✅

See [[social]] for full documentation.

- GET /api/friends - Get friends list
- POST /api/friends - Send friend request
- DELETE /api/friends/[id] - Remove friend
- POST /api/friends/requests/[id] - Accept request
- DELETE /api/friends/requests/[id] - Decline request
- GET /api/friends/search - Search users
- GET /api/friends/blocked - Get blocked users
- POST /api/friends/blocked - Block user
- DELETE /api/friends/blocked/[id] - Unblock user
- GET /api/social-leaderboard - Friends leaderboard
- GET /api/social-leaderboard/compare - Compare with friend

## Focus APIs ✅

See [[focus]] for full documentation.

- GET /api/focus - Get focus stats and active session
- POST /api/focus - Start focus session
- POST /api/focus/[id]/complete - Complete session
- POST /api/focus/[id]/cancel - Cancel session
- GET /api/focus/history - Session history
- GET /api/focus/goals - Get focus goals
- PUT /api/focus/goals - Update goals
- GET /api/focus/settings - Timer settings
- PUT /api/focus/settings - Update settings

## Profile APIs ✅

See [[profile]] for full documentation.

- GET /api/profile - Get current profile
- PUT /api/profile - Update profile
- GET /api/profile/[id] - Get public profile
- PUT /api/profile/privacy - Update privacy
- GET /api/profile/stats - Profile statistics
- GET /api/profile/activity - Recent activity
- GET /api/profile/share - Share profile

## Notifications APIs ✅

See [[notifications]] for full documentation.

- GET /api/notifications - Get notifications
- DELETE /api/notifications - Clear all
- POST /api/notifications/read-all - Mark all read
- GET /api/notifications/[id] - Get notification
- DELETE /api/notifications/[id] - Delete notification
- GET /api/notifications/settings - Get settings
- PUT /api/notifications/settings - Update settings

## Achievements APIs ✅

See [[achievements]] for full documentation.

- GET /api/achievements - Get badges and progress
- POST /api/achievements/check - Check and award badges
- GET /api/badges - Get all badges
- GET /api/badges/check - Check badge eligibility
- GET /api/badges/featured - Featured badges

## Calendar APIs ✅

See [[calendar]] for full documentation.

- GET /api/calendar - Get monthly calendar data
- GET /api/calendar/day - Get specific day data

## Streaks APIs ✅

See [[streaks]] for full documentation.

- GET /api/streaks - Get streak progress
- POST /api/streaks/freeze - Use streak freeze
- GET /api/streaks/milestones - Get milestones
- POST /api/streaks/sync - Sync streak data

## Levels APIs ✅

See [[levels]] for full documentation.

- GET /api/levels - Get level progress
- GET /api/levels/rewards - Get level rewards
- POST /api/levels/rewards - Claim level reward

## Leaderboard APIs ✅

See [[leaderboard]] for full documentation.

- GET /api/leaderboard - Get leaderboard
- PUT /api/leaderboard/opt-out - Toggle visibility
- GET /api/leaderboard/history - Rank history
- GET /api/leaderboard/search - Search users

## Security Summary

### ✅ Secure Endpoints
- All admin endpoints properly protected
- Rewards minting requires admin auth
- Shop purchases validated server-side
- Focus timer has server-side validation

### ⚠️ Known Vulnerabilities
- [[billing#Payment Race Condition]] - P0 Critical
- [[focus#Timer Bypass]] - P2 Low

### ✅ Security Features
- Rate limiting on all endpoints
- User authentication required
- RLS policies enforced
- Input validation via Zod

## Related Documentation

- [[../05-security/checklist]] - Security checklist
- [[../05-security/vulnerabilities]] - Known vulnerabilities
- [[../01-architecture/backend]] - Backend architecture