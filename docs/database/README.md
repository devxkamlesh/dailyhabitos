# The database

Plain Postgres, on Neon or anywhere else. The tables are in `db/migrations`, and that folder is the only place
they are described.

## Commands

| Command | What it does |
| --- | --- |
| `npm run db:setup` | Creates the tables, or adds what is new. Safe to run again. |
| `npm run db:status` | Lists what has been applied |
| `npm run db:local` | Runs a private Postgres on this computer, with its data in `.localdb` |
| `npm run admin:add -- <email> owner` | Makes somebody an admin. See [Admin](../04-admin-panel.md) |
| `npm run test:integration` | Checks the tables in a throwaway database in memory |

`db:setup` reads `DATABASE_URL` from `.env.local`. It works in one transaction, so a failure changes nothing, and
it refuses to touch a database that has tables it did not make. Run it by hand: a deploy never changes the database.

## Tables

| File | Tables |
| --- | --- |
| `001_accounts` | `account` `profile` `session` `email_link` `two_step_login` `rate_limit` |
| `002_habits` | `habit` `habit_schedule` `tick` `badge` |
| `003_focus_and_journal` | `focus_session` `journal_entry` |
| `004_reminders` | `device` `reminder` |
| `005_website` | `blog_category` `blog_post` `message` `newsletter_subscriber` |
| `006_admin` | `admin` `admin_log` |
| `007_pause` | adds `paused` to `habit_schedule` |
| `008_phone` | ties `device` to a login, and adds `next_time()` for reminders |
| `009_focus_timer` | adds `ends_at` to `focus_session`, so the timer runs in the database |
| `010_answers` | adds the answer, and who gave it, to `message` |

`schema_migration` records which files were applied.

## Rules

- **Never edit a file that has been applied.** Add the next number instead. `db:setup` stops if one was changed.
- **Streaks, scores and totals are never stored.** `src/lib/habits/rules.ts` works them out from the schedule and
  the ticks. A badge is the one exception, because it stays once earned.
- **A day is a `date` from the person's own calendar**, not a moment. `src/lib/habits/day.ts` handles them.
- **Undoing a tick sets its amount to 0.** The row stays, so an older change arriving late cannot bring it back.
- **Pausing a habit** adds a schedule row marked `paused`. It keeps the weekdays and the target. Resuming adds another.
- **Always filter by `account_id`.** It is the first part of every key, which keeps reads fast. The database also
  refuses a tick, schedule, reminder or focus session that names somebody else's habit.

## Size

Measured on 24 December 2026 in the local database, with 3,000 accounts, 15,000 habits and 900,000 ticks: reading one
person's month took 0.6 ms, saving a tick 1 ms, finding the reminders due 0.2 ms and deleting an account 7 ms. Every
one of them used an index. If `tick` ever gets too big for one table, it can be split by `account_id` without changing
a query.
