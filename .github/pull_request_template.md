## What changed

<!-- The behaviour, not the file list. The diff already lists the files. -->

## Why

<!-- Link an issue, or explain the problem this solves. -->

## How it was verified

<!-- Delete what does not apply. "CI is green" is not enough for anything that
     touches data, auth, or payments. -->

- [ ] `npm run type-check`
- [ ] `npm run lint` (no new errors)
- [ ] `npm run test:unit`
- [ ] `npm run build`
- [ ] Exercised by hand in the browser
- [ ] Integration tests run against the real database

## Risk

<!-- Tick anything this touches. These are the areas where a mistake is not
     obvious in review and not obvious in staging either. -->

- [ ] Authentication or sessions
- [ ] Admin routes or permissions
- [ ] Payments or subscriptions
- [ ] Database migrations
- [ ] Deployment, Docker, or nginx configuration
- [ ] None of the above

## Database migrations

<!-- Migrations are applied by hand with psql, not by the deploy workflow. If
     this PR adds one, say what order it must run in relative to the deploy: a
     migration that drops a column must land *after* the code that stopped
     reading it. -->

- [ ] No migration
- [ ] Migration included, and it is safe to apply before the code ships
- [ ] Migration must be applied after the code ships

## Anything a reviewer should look at first

<!-- Point at the part you are least sure about. -->
