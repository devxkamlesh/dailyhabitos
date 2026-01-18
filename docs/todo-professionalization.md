# Professionalization TODO

**Author:** Kiro (automated)  
**Date:** 2026-01-19  
**Purpose:** Track code quality improvements, technical debt, and professionalization tasks

---

## Priority Legend

- 🔴 **Critical** - Security or data integrity issues
- 🟡 **High** - Performance or user experience impact
- 🟢 **Medium** - Code quality or maintainability
- 🔵 **Low** - Nice-to-have improvements

---

## Security & Compliance

### 🔴 Critical

#### 1. Implement 2FA (Two-Factor Authentication)

**Status:** Not implemented  
**Impact:** User account security  
**Effort:** 2-3 days

**Tasks:**
- [ ] Add TOTP support via Supabase Auth
- [ ] Create 2FA setup UI in settings
- [ ] Add backup codes generation
- [ ] Update login flow to check 2FA status
- [ ] Add 2FA recovery process

**Files to modify:**
- `src/app/(auth)/login/page.tsx`
- `src/app/(app)/settings/security/page.tsx`
- `src/lib/services/auth-service.ts`

---

#### 2. Add Admin IP Whitelist

**Status:** Not implemented  
**Impact:** Admin account security  
**Effort:** 1 day

**Tasks:**
- [ ] Add `allowed_ips` column to `user_admin_role` table
- [ ] Implement IP validation in `admin-auth.ts` middleware
- [ ] Add IP management UI in admin settings
- [ ] Log IP violations in audit log

**Files to modify:**
- `supabase/migrations-v3/011_admin.sql`
- `src/lib/middleware/admin-auth.ts`
- `src/app/(admin)/admin/settings/security/page.tsx`

---

### 🟡 High

#### 3. Implement Session Timeout

**Status:** Partial (relies on Supabase default)  
**Impact:** Security  
**Effort:** 1 day

**Current:** Supabase default session timeout (1 hour)  
**Desired:** Configurable timeout with activity tracking

**Tasks:**
- [ ] Add session activity tracking
- [ ] Implement idle timeout warning
- [ ] Add "Remember me" option
- [ ] Configure different timeouts for admin vs regular users

**Files to create/modify:**
- `src/lib/middleware/session-timeout.ts`
- `src/components/providers/SessionProvider.tsx`

---

#### 4. Add Suspicious Activity Detection

**Status:** Not implemented  
**Impact:** Security  
**Effort:** 2-3 days

**Tasks:**
- [ ] Track login locations and devices
- [ ] Detect unusual login patterns
- [ ] Send email alerts for suspicious activity
- [ ] Add account freeze mechanism
- [ ] Create admin dashboard for security alerts

**Files to create:**
- `src/lib/services/security-service.ts`
- `src/app/api/security/check/route.ts`
- `supabase/migrations-v3/020_security_tracking.sql`

---

## Testing

### 🟡 High

#### 5. Add Unit Tests

**Status:** No unit tests  
**Impact:** Code quality, regression prevention  
**Effort:** 2 weeks (ongoing)

**Current Coverage:** 0%  
**Target Coverage:** 70%+

**Priority Areas:**
1. **Services** (highest priority)
   - [ ] `auth-service.ts`
   - [ ] `habit-service.ts`
   - [ ] `billing-service.ts`
   - [ ] `reward-service.ts`

2. **Middleware**
   - [ ] `auth.ts`
   - [ ] `rate-limit.ts`
   - [ ] `admin-auth.ts`

3. **Utils**
   - [ ] `validation.ts`
   - [ ] `date.ts`
   - [ ] `level-calculator.ts`

**Setup:**
```bash
npm install --save-dev jest @testing-library/react @testing-library/jest-dom
```

**Files to create:**
- `jest.config.js`
- `src/lib/services/__tests__/auth-service.spec.ts`
- `src/lib/middleware/__tests__/auth.spec.ts`

---

#### 6. Expand E2E Tests

**Status:** Basic E2E tests exist  
**Impact:** User experience quality  
**Effort:** 1 week

**Current Tests:**
- ✅ Public pages load
- ✅ Basic auth flow

**Missing Tests:**
- [ ] Complete habit CRUD flow
- [ ] Payment flow (test mode)
- [ ] Admin panel operations
- [ ] Focus timer functionality
- [ ] Journal entry creation
- [ ] Shop purchase flow
- [ ] Friend request flow

**Files to create:**
- `tests/e2e/habits.spec.ts`
- `tests/e2e/payments.spec.ts`
- `tests/e2e/admin.spec.ts`

---

### 🟢 Medium

#### 7. Add API Integration Tests

**Status:** Not implemented  
**Impact:** API reliability  
**Effort:** 1 week

**Tasks:**
- [ ] Set up test database
- [ ] Create API test fixtures
- [ ] Test all API endpoints
- [ ] Test rate limiting
- [ ] Test authentication flows
- [ ] Test webhook handling

**Files to create:**
- `tests/api/habits.spec.ts`
- `tests/api/auth.spec.ts`
- `tests/api/billing.spec.ts`
- `tests/fixtures/users.ts`
- `tests/fixtures/habits.ts`

---

## Performance

### 🟡 High

#### 8. Implement Database Query Optimization

**Status:** Basic indexes exist  
**Impact:** Performance at scale  
**Effort:** 1 week

**Tasks:**
- [ ] Analyze slow queries with `EXPLAIN ANALYZE`
- [ ] Add missing indexes
- [ ] Implement query result caching
- [ ] Add database connection pooling
- [ ] Optimize N+1 queries

**Priority Queries:**
1. Leaderboard queries (currently slow with 1000+ users)
2. Habit completion history (monthly view)
3. Admin user search
4. Analytics aggregations

**Files to create:**
- `supabase/migrations-v3/020_performance_indexes.sql`
- `src/lib/utils/query-cache.ts`

---

#### 9. Add Redis Caching

**Status:** Not implemented  
**Impact:** Performance, cost reduction  
**Effort:** 2-3 days

**Use Cases:**
- Leaderboard data (refresh every 5 minutes)
- User profile data (refresh on update)
- Shop items (refresh on admin update)
- Achievement definitions (static data)

**Tasks:**
- [ ] Set up Redis (Upstash or Vercel KV)
- [ ] Implement cache layer
- [ ] Add cache invalidation logic
- [ ] Monitor cache hit rates

**Files to create:**
- `src/lib/cache/redis-client.ts`
- `src/lib/cache/cache-keys.ts`
- `src/lib/services/cached-leaderboard-service.ts`

---

### 🟢 Medium

#### 10. Optimize Bundle Size

**Status:** Not analyzed  
**Impact:** Load time, user experience  
**Effort:** 2-3 days

**Tasks:**
- [ ] Run bundle analyzer
- [ ] Implement code splitting
- [ ] Lazy load heavy components
- [ ] Optimize images
- [ ] Remove unused dependencies

**Commands:**
```bash
npm install --save-dev @next/bundle-analyzer
ANALYZE=true npm run build
```

**Target:**
- First Load JS: < 200 KB
- Total Bundle: < 1 MB

---

## Code Quality

### 🟢 Medium

#### 11. Add JSDoc Comments

**Status:** Minimal documentation  
**Impact:** Developer experience  
**Effort:** 1 week (ongoing)

**Priority:**
1. **Services** - All public methods
2. **Middleware** - All exported functions
3. **Utils** - All exported functions
4. **Types** - Complex interfaces

**Example:**
```typescript
/**
 * Creates a new habit for the authenticated user.
 * 
 * @param userId - The user's UUID
 * @param habitData - Habit creation data
 * @returns Created habit object
 * @throws {ValidationError} If habit data is invalid
 * @throws {AuthError} If user is not authenticated
 */
export async function createHabit(
  userId: string,
  habitData: HabitCreateInput
): Promise<Habit> {
  // Implementation
}
```

---

#### 12. Implement Error Boundaries

**Status:** Basic error boundary exists  
**Impact:** User experience  
**Effort:** 2 days

**Tasks:**
- [ ] Add error boundaries to all route groups
- [ ] Create custom error pages
- [ ] Implement error reporting (Sentry)
- [ ] Add retry mechanisms
- [ ] Log errors to database

**Files to create:**
- `src/components/shared/RouteErrorBoundary.tsx`
- `src/lib/error-reporting.ts`

---

#### 13. Standardize Error Handling

**Status:** Inconsistent  
**Impact:** Debugging, user experience  
**Effort:** 3 days

**Current Issues:**
- Mix of `throw new Error()` and `return { error }`
- Inconsistent error messages
- No error codes
- Limited error context

**Tasks:**
- [ ] Create error class hierarchy
- [ ] Define error codes
- [ ] Standardize API error responses
- [ ] Add error context (user ID, request ID)
- [ ] Implement error sanitization

**Files to create:**
- `src/lib/errors/base-error.ts`
- `src/lib/errors/api-error.ts`
- `src/lib/errors/validation-error.ts`
- `src/lib/errors/auth-error.ts`

---

### 🔵 Low

#### 14. Add Prettier Configuration

**Status:** Prettier installed but not configured  
**Impact:** Code consistency  
**Effort:** 1 hour

**Tasks:**
- [ ] Create `.prettierrc` file
- [ ] Add format script to `package.json`
- [ ] Set up pre-commit hook
- [ ] Format entire codebase

**Configuration:**
```json
{
  "semi": false,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "es5",
  "printWidth": 100
}
```

---

#### 15. Add Commit Hooks

**Status:** Not implemented  
**Impact:** Code quality  
**Effort:** 1 hour

**Tasks:**
- [ ] Install Husky
- [ ] Add pre-commit hook (lint + format)
- [ ] Add commit-msg hook (conventional commits)
- [ ] Add pre-push hook (type-check + tests)

**Setup:**
```bash
npm install --save-dev husky lint-staged
npx husky install
```

---

## Documentation

### 🟢 Medium

#### 16. Add API Endpoint Examples

**Status:** Basic documentation exists  
**Impact:** Developer experience  
**Effort:** 2 days

**Tasks:**
- [ ] Add curl examples for all endpoints
- [ ] Add request/response examples
- [ ] Document error responses
- [ ] Add Postman collection export
- [ ] Create OpenAPI/Swagger spec

**Files to create:**
- `docs/api-examples.md`
- `docs/openapi.yaml`

---

#### 17. Create Component Documentation

**Status:** No component docs  
**Impact:** Developer experience  
**Effort:** 1 week

**Tasks:**
- [ ] Document all UI components
- [ ] Add Storybook (optional)
- [ ] Document component props
- [ ] Add usage examples
- [ ] Document accessibility features

**Files to create:**
- `docs/components.md`
- `src/components/ui/README.md`

---

#### 18. Add Deployment Guide

**Status:** Basic deployment info in README  
**Impact:** Operations  
**Effort:** 1 day

**Tasks:**
- [ ] Document Vercel deployment
- [ ] Document environment variable setup
- [ ] Add rollback procedures
- [ ] Document monitoring setup
- [ ] Add troubleshooting guide

**Files to create:**
- `docs/deployment.md`
- `docs/monitoring.md`
- `docs/troubleshooting.md`

---

## Infrastructure

### 🟡 High

#### 19. Add Monitoring & Alerting

**Status:** Basic Vercel analytics only  
**Impact:** Operations, incident response  
**Effort:** 2-3 days

**Tasks:**
- [ ] Set up error tracking (Sentry)
- [ ] Add performance monitoring
- [ ] Configure uptime monitoring
- [ ] Set up alert rules
- [ ] Create incident response runbook

**Services to integrate:**
- Sentry (errors)
- Vercel Analytics (performance)
- Better Uptime (uptime)

---

#### 20. Implement CI/CD Pipeline

**Status:** Basic Vercel auto-deploy  
**Impact:** Code quality, deployment safety  
**Effort:** 2 days

**Tasks:**
- [ ] Add GitHub Actions workflow
- [ ] Run tests on PR
- [ ] Run linting on PR
- [ ] Run type-check on PR
- [ ] Add deployment preview comments
- [ ] Add test coverage reporting

**Files to create:**
- `.github/workflows/ci.yml`
- `.github/workflows/deploy.yml`

---

### 🟢 Medium

#### 21. Add Database Backup Strategy

**Status:** Relies on Supabase automatic backups  
**Impact:** Data safety  
**Effort:** 1 day

**Tasks:**
- [ ] Document backup schedule
- [ ] Test restore procedure
- [ ] Add manual backup script
- [ ] Document point-in-time recovery
- [ ] Set up backup monitoring

**Files to create:**
- `scripts/backup-database.sh`
- `docs/backup-restore.md`

---

## Accessibility

### 🟢 Medium

#### 22. Accessibility Audit

**Status:** Not audited  
**Impact:** User experience, legal compliance  
**Effort:** 1 week

**Tasks:**
- [ ] Run automated accessibility tests
- [ ] Add ARIA labels
- [ ] Ensure keyboard navigation
- [ ] Test with screen readers
- [ ] Add skip links
- [ ] Ensure color contrast

**Tools:**
- axe DevTools
- WAVE
- Lighthouse

**Target:** WCAG 2.1 Level AA compliance

---

## Mobile

### 🔵 Low

#### 23. Progressive Web App (PWA) Enhancements

**Status:** Basic PWA support  
**Impact:** Mobile user experience  
**Effort:** 2-3 days

**Current:**
- ✅ Service worker
- ✅ Manifest file
- ✅ Offline page

**Missing:**
- [ ] Background sync
- [ ] Push notifications (web)
- [ ] Install prompt
- [ ] Offline data caching
- [ ] App shortcuts

**Files to modify:**
- `public/sw.js`
- `public/manifest.json`

---

## Technical Debt

### 🟢 Medium

#### 24. Migrate from Zustand to React Context

**Status:** Using Zustand for UI state  
**Impact:** Bundle size, complexity  
**Effort:** 2 days

**Rationale:** Zustand is overkill for simple UI state. React Context is sufficient and reduces dependencies.

**Tasks:**
- [ ] Audit Zustand usage
- [ ] Create React Context providers
- [ ] Migrate state management
- [ ] Remove Zustand dependency
- [ ] Update documentation

**Files to modify:**
- `src/lib/stores/ui-store.ts` → `src/components/providers/UIProvider.tsx`

---

#### 25. Consolidate Duplicate Code

**Status:** Some duplication identified  
**Impact:** Maintainability  
**Effort:** 1 week

**Identified Duplications:**
1. **API error handling** - Repeated in every route
2. **Loading states** - Similar patterns across components
3. **Form validation** - Repeated validation logic
4. **Date formatting** - Multiple implementations

**Tasks:**
- [ ] Create shared error handler
- [ ] Create loading state hook
- [ ] Centralize form validation
- [ ] Standardize date utilities

---

## Completed Tasks

### ✅ 2026-01-19

- [x] Add Bearer token authentication support
- [x] Create comprehensive API documentation
- [x] Create security documentation
- [x] Create setup guide
- [x] Create changes log
- [x] Create professionalization TODO

---

## Progress Tracking

**Overall Progress:** 6 / 31 tasks completed (19%)

**By Priority:**
- 🔴 Critical: 0 / 2 (0%)
- 🟡 High: 0 / 7 (0%)
- 🟢 Medium: 6 / 16 (38%)
- 🔵 Low: 0 / 6 (0%)

**By Category:**
- Security: 0 / 4
- Testing: 0 / 3
- Performance: 0 / 3
- Code Quality: 6 / 6
- Documentation: 0 / 3
- Infrastructure: 0 / 2
- Accessibility: 0 / 1
- Mobile: 0 / 1
- Technical Debt: 0 / 2

---

## Next Steps

**Recommended Priority Order:**

1. 🔴 Implement 2FA (security)
2. 🟡 Add unit tests for services (quality)
3. 🟡 Implement database query optimization (performance)
4. 🟡 Add monitoring & alerting (operations)
5. 🔴 Add admin IP whitelist (security)
6. 🟡 Expand E2E tests (quality)
7. 🟢 Standardize error handling (quality)
8. 🟡 Add Redis caching (performance)

---

## Notes

- This document is maintained by Kiro (automated)
- Tasks are added based on code analysis and best practices
- Priority and effort estimates are approximate
- Completed tasks are moved to "Completed Tasks" section
- Update progress tracking after completing tasks
