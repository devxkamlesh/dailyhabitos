# Low-Level Technical Documentation

**Purpose:** Developer-grade documentation explaining how the Daily Habit OS system works internally.

**Target Audience:** Backend/Full-stack engineers with 2-5 years experience

**Last Updated:** 2026-01-19

---

## Documentation Files

### 1. [backend-internals.md](./backend-internals.md)
**What it covers:**
- API routing structure (Next.js App Router)
- Middleware execution order (global → per-route)
- Authentication middleware internals (cookie + Bearer token)
- Service layer architecture (ServiceResult pattern)
- Error handling flow
- Rate limiting algorithm (sliding window)
- Webhook handling logic (Razorpay)
- Cron job execution flow

**Use this when:**
- Adding new API endpoints
- Debugging middleware issues
- Understanding authentication flow
- Implementing rate limiting
- Processing webhooks

---

### 2. [frontend-internals.md](./frontend-internals.md)
**What it covers:**
- Route groups behavior (marketing, auth, app, admin)
- Server vs Client Components usage
- State management design (Context, Zustand, useState)
- API client layer (centralized fetch wrapper)
- Form validation flow (client + server)
- Error boundaries
- Authentication state flow
- Rendering lifecycle

**Use this when:**
- Creating new pages/routes
- Managing component state
- Making API calls from frontend
- Handling errors in UI
- Understanding auth state

---

### 3. [database-internals.md](./database-internals.md)
**What it covers:**
- Critical tables (user, habit, habit_completion, reward_balance, etc.)
- Triggers (auto-update timestamps, stats, level calculation)
- Stored functions (add_reward, complete_habit, update_habit_streak, etc.)
- RLS policy logic (own data, public read, leaderboard visibility)
- Transaction flows (habit completion, payment verification)
- Indexes (performance, unique constraints)
- Constraints (check, foreign key)

**Use this when:**
- Writing database queries
- Understanding data relationships
- Debugging transaction issues
- Optimizing query performance
- Adding new tables/functions

---

### 4. [authentication-flow.md](./authentication-flow.md)
**What it covers:**
- Cookie-based auth lifecycle (login, validation, refresh)
- Bearer token flow (extraction, JWT validation)
- JWT structure and validation
- Admin role verification
- API key validation
- Session refresh logic
- Middleware pseudocode

**Use this when:**
- Debugging auth issues
- Implementing new auth methods
- Understanding session management
- Adding admin features
- Integrating API clients

---

### 5. [payment-flow-internals.md](./payment-flow-internals.md)
**What it covers:**
- Order creation flow (Razorpay API integration)
- Signature verification logic (HMAC-SHA256)
- Idempotency logic (prevent duplicate processing)
- Subscription activation (atomic transaction)
- Failure handling (payment failed, order expired)
- Webhook retry logic
- Database writes sequence
- Execution trace example

**Use this when:**
- Debugging payment issues
- Adding new payment providers
- Understanding subscription logic
- Handling webhook failures
- Investigating duplicate charges

---

### 6. [request-lifecycle.md](./request-lifecycle.md)
**What it covers:**
- Complete request flow (HTTP → response)
- Example: Habit completion request (step-by-step trace)
- Timing breakdown (T=0ms to T=51ms)
- Error scenarios (unauthenticated, rate limited, validation error, database error)
- Middleware execution order
- Database transaction timing

**Use this when:**
- Debugging slow requests
- Understanding request flow
- Optimizing performance
- Tracing errors
- Adding new middleware

---

### 7. [error-handling-system.md](./error-handling-system.md)
**What it covers:**
- Error classes (ServiceResult, database errors, custom errors)
- Error propagation (database → service → API → client)
- API error response mapping (HTTP status codes)
- Logging behavior (console, API logs, database logs)
- Production vs development differences
- Error handling best practices

**Use this when:**
- Debugging errors
- Adding error handling to new features
- Understanding error flow
- Improving error messages
- Setting up monitoring

---

### 8. [performance-design.md](./performance-design.md)
**What it covers:**
- Query patterns (single record, list, join, aggregation)
- Caching strategy (none currently, future Redis)
- N+1 prevention (JOIN, batch fetch, database functions)
- Batch operations (bulk insert, bulk update)
- Pagination logic (offset-based, cursor-based)
- Index usage (composite, partial, GIN)
- Query optimization examples

**Use this when:**
- Optimizing slow queries
- Preventing N+1 queries
- Implementing pagination
- Adding indexes
- Debugging performance issues

---

## Quick Reference

### Common Tasks

**Adding a new API endpoint:**
1. Read: backend-internals.md (API routing)
2. Read: authentication-flow.md (auth middleware)
3. Read: error-handling-system.md (error responses)
4. Read: request-lifecycle.md (request flow)

**Debugging payment issues:**
1. Read: payment-flow-internals.md (complete flow)
2. Read: database-internals.md (payment tables)
3. Read: error-handling-system.md (error logging)

**Optimizing database queries:**
1. Read: database-internals.md (tables, indexes)
2. Read: performance-design.md (query patterns)
3. Read: request-lifecycle.md (timing breakdown)

**Understanding authentication:**
1. Read: authentication-flow.md (auth mechanisms)
2. Read: backend-internals.md (auth middleware)
3. Read: frontend-internals.md (auth state)

---

## Assumptions

These documents assume you understand:
- TypeScript
- SQL and PostgreSQL
- HTTP and REST APIs
- JWT authentication
- Next.js basics
- React basics
- Supabase basics

---

## Contributing

When modifying the system:
1. Update relevant documentation files
2. Add execution traces for new flows
3. Document new database functions
4. Update error handling patterns
5. Add performance notes

---

## Related Documentation

- [../setup.md](../setup.md) - Development environment setup
- [../api-reference.md](../api-reference.md) - API endpoint reference
- [../security.md](../security.md) - Security guidelines
- [../architecture.md](../architecture.md) - High-level architecture

---

**Note:** This documentation describes the system as it currently works. It does not propose improvements or add opinions. For planned improvements, see `../todo-professionalization.md`.
