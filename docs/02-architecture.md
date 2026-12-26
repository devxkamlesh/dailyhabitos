# 02 · Architecture

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | **Next.js 16** (App Router, Turbopack), **React 19** |
| Language | **TypeScript** |
| Styling | **Tailwind CSS v4** |
| UI / motion | `framer-motion`, `lucide-react`, Radix primitives, `recharts` |
| Database | **Postgres** through `pg`, without an ORM. See [the database](./database/README.md) |
| Accounts | Our own: passwords with scrypt, sessions in the database, Google login, two-step login (`otpauth`, `qrcode`) |
| State | React hooks |
| Email | **Resend** |
| Push | **web-push** (VAPID) |
| Validation | `zod` |
| PWA | `public/sw.js`, `public/manifest.json`, `/offline` |

## Folder layout

```
src/
  app/
    (app)/            # The app: dashboard, habits, focus, journal, analytics (Insights), profile, feedback, settings
    (admin)/admin/    # The admin area, six pages
    (auth)/           # Login, sign up, reset password, confirm email
    (home)/  (marketing)/  # The home page, and all other public pages with the blog
    api/              # Route handlers
  components/
    features/         # The screens of the app, one folder each
    admin/            # The screens of the admin area
    home/  site/      # The public website
    layout/  shared/  ui/  providers/
  lib/
    admin/            # Who may do what, and the work behind the admin pages
    auth/  db/        # Accounts and sessions, the connection to Postgres
    habits/  reminders/  focus/  journal/
    middleware/       # accountRoute, publicRoute and adminRoute, and the limits on tries
    blog.ts  markdown.ts  newsletter.ts  email.ts  jobs.ts
  middleware.ts       # Sends people without a login to the login page
db/                   # migrations/ and the commands for the database
tests/                # unit/, integration/ (a real database in memory), e2e/ (a real browser)
```

## Route groups

Next.js **route groups** (parenthesized folders) are used to share layouts
**without affecting the URL**:

- `(app)` — wraps all authenticated pages in the app shell (sidebar/header).
- `(admin)` — the admin panel shell.

## Data flow

- **Pages** read from the database on the server, through the functions in `lib/*`, and pass the result to the screens.
- **Changes** go to a route under `api/`. Every route is made with `accountRoute`, `publicRoute` or `adminRoute`, which check
  the login, the origin, the limit on tries and the shape of the input before any of its own code runs.
- **Rules** are in `lib/*`, and only there.

## Focus timer and journal

- **The timer runs in the database.** `focus_session.ends_at` says when it is over, and the browser only shows it. Whoever
  comes first after that moment ends it: an open page, the next page load, or `lib/jobs.ts`, which also sends the
  notification. One statement in `lib/focus/store.ts` ends the session and gives the habit its minutes or its tick, so it
  cannot count twice.
- **The journal saves while somebody writes.** `lib/journal/keeper.ts` holds each open day and tries again when a save
  fails. Every save says which version it was written on. If another device was faster, the person chooses.
- **Insights** are counted in `lib/habits/insights.ts`, from the rules in `lib/habits/rules.ts`. Nothing of it is stored.

## Phone

- **Without internet:** `public/sw.js` keeps the `/offline` page, its files and the icons, and shows that page when an app
  page cannot be loaded. App pages themselves are never kept, because they hold somebody's habits. In `npm run dev` it
  only handles reminders.
- **Ticks:** every tick is first written to the browser's own database (`lib/habits/device.ts`) and then sent in batches to
  `PUT /api/habits/ticks` (`lib/habits/send.ts`). It stays there until the server has answered, so none is lost. Sending one
  twice changes nothing. A late tick says how long ago it was made, and the newest change wins.
- **Reminders:** `reminder.next_at` holds the next moment, worked out by the SQL function `next_time` in the person's time
  zone. `lib/jobs.ts` runs inside the server, sleeps until the next one and calls `sendDueReminders`. That moves
  `next_at` on *before* sending, so two servers never send the same reminder twice.
- A device belongs to the login that turned reminders on. Logging out, or being logged out, stops them.

## Habits

- `lib/habits/rules.ts` works out streaks, scores and badges from the schedule and the ticks. Nothing of that is stored.
- `lib/habits/store.ts` is the only place that reads or writes the habit tables, always for one account.
- The app layout loads all habits once and gives them to `HabitsProvider`. Every screen reads them with `useHabits()`,
  so a tick changes all numbers at once. Ticks are shown first and sent afterwards, one after the other for each day.
- "Today" is `dayIn(user.timeZone)`, never the date of the server.

## Accounts and protection

- A session is a row in the database, and the cookie holds only its key. Logging a device out deletes the row.
- `src/middleware.ts` only looks whether there is a cookie. Every page and route asks the database who it is.
- Two-step secrets are encrypted with `TWO_FACTOR_ENCRYPTION_KEY`.
- Limits on tries (`lib/middleware/rate-limit.ts`) are counted in the database, so all servers share them.
- The admin area has its own page: [Admin](./04-admin-panel.md).

## Blog, messages and newsletter

- **Posts** are written in Markdown. `lib/markdown.ts` makes everything harmless first, so nothing in a post can run as a
  script. A post with a time in the future appears by itself. The two guides that came with the website are pages of their own.
- **Messages** from the contact page and from Feedback go into one table. Answers go out by email from the admin area.
- **Newsletter:** nobody is on the list before they opened the link in the first email. The links are signed, so nothing about
  them is stored. Addresses that never confirm are deleted after 30 days.
