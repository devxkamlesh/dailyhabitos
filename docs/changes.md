# Changes Log

**Purpose:** Track all automated changes, normalizations, and deviations made by Kiro

---

## 2026-01-19

### Documentation Created

**Author:** Kiro (automated)

| File | Purpose | Status |
|------|---------|--------|
| `docs/setup.md` | Complete development environment setup guide | ✅ Created |
| `docs/api-reference.md` | Comprehensive API endpoint documentation | ✅ Created |
| `docs/security.md` | Security guidelines and threat model | ✅ Created |
| `docs/changes.md` | This file - change tracking | ✅ Created |
| `docs/todo-professionalization.md` | Professionalization tasks and improvements | ✅ Created |

**Rationale:** Standardize documentation following professional engineering practices. All docs follow markdown conventions with clear structure, code examples, and actionable information.

### Code Changes

#### Bearer Token Authentication Support

**File:** `src/lib/middleware/auth.ts`  
**Date:** 2026-01-19  
**Author:** User (kamlesh) + Kiro (documentation)

**Change:** Enhanced `validateAuth()` function to support both cookie-based and Bearer token authentication.

**Before:**
```typescript
// Only supported cookie-based authentication
const supabase = createServerClient(url, key, { cookies: {...} })
```

**After:**
```typescript
// Supports both Bearer token and cookie-based authentication
const bearerToken = extractBearerToken(request)
if (bearerToken) {
  supabase = createClient(url, key, {
    global: { headers: { Authorization: `Bearer ${bearerToken}` } }
  })
} else {
  supabase = createServerClient(url, key, { cookies: {...} })
}
```

**Rationale:** Enable API testing with tools like Postman while maintaining backward compatibility with browser cookie-based auth.

**Risk:** Low - Additive change, no breaking changes to existing functionality.

**Rollback:** Remove Bearer token detection block, revert to cookie-only authentication.

---

### Documentation Removed

**Files Removed:**
- `dailyhabitos/.postman.json` - Postman MCP configuration
- `.kiro/hooks/api-postman-testing.kiro.hook` - Automated Postman testing hook

**Rationale:** Switched from Postman MCP integration to Postman desktop app for better reliability and user control.

**Replacement:** Created `POSTMAN_QUICK_START.md` and `docs/POSTMAN_TESTING_GUIDE.md` for manual Postman testing.

---

### MCP Configuration Changes

**File:** `.kiro/settings/mcp.json`  
**Change:** Removed Postman MCP server configuration  
**Retained:** Supabase MCP server (still useful for database operations)

**Before:**
```json
{
  "mcpServers": {
    "supabase": {...},
    "postman": {...}
  }
}
```

**After:**
```json
{
  "mcpServers": {
    "supabase": {...}
  }
}
```

**Rationale:** Postman MCP minimal endpoint had connection issues with localhost. Desktop app provides better testing experience.

---

## Naming Convention Compliance

### Current State

**Compliant Areas:**
- ✅ React components use PascalCase (e.g., `UserCard.tsx`, `HabitListItem.tsx`)
- ✅ Hooks use camelCase with `use` prefix (e.g., `useAuth.ts`, `useHabits.ts`)
- ✅ API routes use `route.ts` in kebab-case folders
- ✅ Services use kebab-case with `.service.ts` suffix
- ✅ Middleware uses kebab-case with `.middleware.ts` suffix
- ✅ Database tables use snake_case
- ✅ Database migrations use timestamped format

**Non-Compliant Areas:**

None identified. Project follows naming conventions consistently.

---

## Deviations from Standards

### Next.js Framework Requirements

**Files:** `page.tsx`, `layout.tsx`, `loading.tsx`, `route.ts`

**Deviation:** These files use lowercase names as required by Next.js App Router.

**Justification:** Framework requirement - cannot be changed without breaking routing.

**Documentation:** Noted in `docs/setup.md` under "Project Structure" section.

---

### TypeScript Configuration

**File:** `tsconfig.json`

**Deviation:** Uses `"jsx": "react-jsx"` instead of `"jsx": "preserve"`

**Justification:** Required for React 19 compatibility with Next.js 16.

**Risk:** None - standard configuration for Next.js + React 19.

---

## Security Improvements

### Environment Variable Documentation

**File:** `.env.local.example`

**Enhancement:** Added security notices and rotation schedule comments.

**Added:**
```bash
# Secret Rotation Schedule:
# - SUPABASE_SERVICE_ROLE_KEY: Rotate if compromised
# - RAZORPAY_KEY_SECRET: Rotate quarterly
# - CRON_SECRET: Rotate monthly
```

**Rationale:** Improve security awareness and establish rotation procedures.

---

## Future Changes

### Planned Normalizations

1. **Test File Naming**
   - Current: Mix of `.spec.ts` and `.test.ts`
   - Target: Standardize on `.spec.ts`
   - Timeline: Next major refactor
   - Risk: Low - only affects test discovery

2. **Component Organization**
   - Current: Some feature components in flat structure
   - Target: Group by feature domain
   - Timeline: Incremental during feature work
   - Risk: Low - internal organization only

---

## Rollback Procedures

### Bearer Token Authentication

If Bearer token authentication causes issues:

```bash
# 1. Revert auth.ts changes
git checkout HEAD~1 -- src/lib/middleware/auth.ts

# 2. Remove Bearer token documentation
git rm docs/POSTMAN_TESTING_GUIDE.md
git rm POSTMAN_QUICK_START.md

# 3. Commit and deploy
git commit -m "revert: Remove Bearer token authentication support"
git push origin main
```

### Documentation Changes

All documentation changes are non-breaking and can be reverted individually:

```bash
# Revert specific doc file
git checkout HEAD~1 -- docs/<filename>.md
git commit -m "revert: Remove <filename> documentation"
```

---

## Change Request Process

For future automated changes:

1. **Analyze Impact** - Identify affected files and dependencies
2. **Document Rationale** - Explain why change is needed
3. **Assess Risk** - Evaluate potential breaking changes
4. **Create Rollback Plan** - Document how to undo change
5. **Update This Log** - Record change details
6. **Commit with Convention** - Use conventional commit format

---

## Commit Message Format

All automated changes use conventional commits:

```
<type>(<scope>): <subject>

<body>

<footer>
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation only
- `refactor`: Code refactoring
- `test`: Adding tests
- `chore`: Maintenance tasks

**Examples:**
```
docs: add comprehensive API reference documentation

feat(auth): add Bearer token authentication support

refactor(naming): normalize test files to .spec.ts convention
```

---

## Audit Trail

All changes are tracked in git history with detailed commit messages. Use `git log --oneline --graph` to view change timeline.

**Recent Commits:**
```bash
b4b43bf docs: Add Postman quick start guide
8b85ce9 docs: Add Postman desktop app testing guide and remove MCP integration
8856f1f feat: Add Postman API testing integration and Bearer token auth support
```

---

## Notes

- This log is maintained by Kiro (automated) for all automated changes
- Manual changes by developers should be documented in git commits
- Breaking changes require explicit approval before implementation
- All deviations from naming conventions must be documented here
