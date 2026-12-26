# Habitos rebuild plan

Written 24 December 2026. Status: phases 1 to 8 are done, and the checks of phase 9. Real phones and the switch wait for your yes.

## The goal

One thing done very well: **open the app, tick today's habits, close it.** It has to work on a phone, without
internet, on the right day, and one missed day must not feel like failure.

Everything in the app has to help with that, or it goes.

## What is wrong today

These were found by reading the code. They explain most of your "fix" list.

| Problem | What the user sees |
| --- | --- |
| A streak continues only if *yesterday* was ticked. The habit's schedule is ignored. | A weekday habit loses its streak every Monday. Rest days do not work at all. |
| Ticking a past day does not update the streak. | Fixing yesterday changes the month view but not the number. |
| "Today" is the server's date. The saved time zone is only displayed. | Late at night, a tick lands on the wrong day. |
| Reminders assume India time for everyone and read a settings table that was removed. | Wrong time abroad. Quiet hours and "off" are ignored. |
| The phone background script (`sw.js`) tries to save a wallpaper page that was deleted, so it never installs. | Phone notifications cannot be switched on. Nothing works without internet. |
| Account deletion writes to a table that does not exist. | Deleting an account fails. |
| The consistency score includes a streak bonus and is only in paid analytics. | It punishes a missed day, which is the opposite of the promise. Free users never see it. |
| 25 tables used by the code do not exist in the database. | Several settings, admin and rewards screens fail. |
| Habits and streaks have no automatic tests. | Nobody notices when they break. |

The app is about 124,000 lines with 79 database tables. The rebuild needs about 20 tables.

## Decisions

1. **New, empty database.** The old one is never changed or deleted. It stays as a backup until you say otherwise.
2. **Same project, same stack** (Next.js, Postgres). Login and security code is good, so it stays.
3. **Streaks and scores are calculated from the ticks, never stored.** Fix any day and every number is right at once.
   This also removes the nightly "reset streaks" job.
4. **The phone decides which day it is.** It sends the date with each tick, and the server checks that it makes sense.
5. **"Later" features leave the code for now.** The current version is saved in git under a tag, so friends, tasks,
   paid plans and My Roadmap can be brought back from there.
6. **The live site does not change until the last phase.**
7. **The signed-in app keeps its current look** (decided 24 December 2026). The home page was rebuilt to match it, and
   every other public page will too. Later phases change how the app works, not its style.

### Rules for the numbers

- **Streak:** scheduled days in a row that were done. Rest days are skipped, so they neither add nor break. Today does
  not break a streak until it is over.
- **Consistency score:** scheduled days done, out of scheduled days in the last 30 days. New habits count from their
  first day. Free for everyone.
- **Changing a schedule** applies from that day on. It does not rewrite the past.
- **Badges:** 7, 14, 30, 60, 100 and 365 day streaks. Once earned, a badge stays.

## The phases

Each phase ends with something you can open on localhost and check. The next one starts after you say yes.

### Phase 1: Clear out

- Save the current version in git as `before-rebuild`.
- Remove the shop, coins, inventory, levels, daily bonus, adverts, coupons and public leaderboards: screens, server
  code, admin pages and menu links.
- Take out friends, tasks, paid plans and My Roadmap for now.
- Take coins, adverts and the price table off the new home page.

**Check:** the app starts, no menu link is dead, and type check, lint and build pass.

### Phase 2: New database

**Done on 24 December 2026.** See [The database](./database/README.md). The app's own screens move to the new tables in
phases 3 to 8.

- One new, short set of database files. Tables: account, session, email links, two-step login, profile and settings,
  habit, habit schedule, tick, focus session, journal entry, badge, phone device, reminder, login limits, blog,
  contact message, newsletter, admin role and admin log.
- The database itself blocks bad data: one tick per habit per day, and deleting an account removes everything it owns.
- The rules above written once, with tests for midnight, time zones, rest days, changed schedules and fixed days.

**Check:** one command builds the database from nothing, and all tests pass.

### Phase 3: Accounts

- Sign up, log in, Google login, confirm email, forgot password. The emails really arrive.
- Time zone picked up automatically, and changeable in settings.
- Delete my account: 7 days to change your mind, then everything is removed.
- Download my data.

**Check:** you make an account, reset its password by email, and delete it.

Done on 24 December 2026. `npm run build`, then `npm run test:e2e`, does all of this in a real browser with a temporary
database and a stand-in for the mail server and for Google. Still to see once with the real services: an email arriving
and Google login, after their keys are in `.env.local`. Two things wait for later phases:

- Habits, journal and focus still read the old tables, so on the new database they are empty and cannot be saved until
  phases 4 and 6. Notification settings come back in phase 5.
- Deleting accounts after 7 days needed an hourly job. Since phase 5 the server does it by itself.

### Phase 4: The daily app

**Done on 25 December 2026.**

The heart of the rebuild. The screens keep today's design and get the parts that are missing.

- **First day:** pick from a few common habits or type your own, choose the days, tick the first one. Under a minute.
- **Today:** today's habits, one tap to tick, with undo. Yes/no habits and number habits.
- **Fix yesterday:** go back a day from Today, or tap any past day in the month view.
- **Month view:** the current monthly tracker, where any past day can be changed.
- **Habits:** add, edit, reorder, pause and delete.

**Check:** use it for a few days as your own tracker.

How some things ended up:

- The streak on the dashboard, and the badges, count days on which *everything* due was done. Each habit also has its
  own streak.
- Changing the days or the target counts from now on. If that would undo a tick made today, it counts
  from tomorrow.
- A habit can get an earlier first day, for people who come from paper.
- Pausing keeps the days, the ticks and the streak. Deleting removes the ticks, but not the badges.
- The timer, the journal and the Analytics tab still use the old tables, and save nothing until phase 6.

### Phase 5: Phone

**Done on 25 December 2026, except for the test on real phones.**

- Add to home screen, with clear steps for Android and iPhone.
- Opens and ticks without internet, then sends the ticks when the connection returns. No tick is lost or doubled.
- Reminders at the time you choose, in your time zone, skipped if already done, with quiet hours.

On iPhone, reminders only work after the app is added to the home screen. That is Apple's rule, so the app will explain it.

**Check:** airplane mode on, tick, airplane mode off, and it is saved. A reminder reaches your phone.

The first half is tested in a real browser that is cut off from the internet. The second half is tested up to the
push service, and needs a real phone, which needs an address with https.

How some things ended up:

- If the same habit was changed on two devices, the newest change wins, also when it arrives late.
- Adding or changing habits needs internet. Ticking, undoing and the month view do not.
- A habit can have up to five reminders. Habits with the same time share one notification. A reminder that would come more
  than an hour late, because the server was down, is skipped.
- Each phone or computer has its own switch. Logging out stops reminders there.
- The old notification list, streak alerts and weekly emails are gone. They were not on the list, and used the old tables.
- The server does its own jobs, so phase 9 needs no separate scheduler.

### Phase 6: Focus, journal and progress

**Done on 25 December 2026.**

- **Focus timer:** 15, 25, 45 or 60 minutes. Survives closing the app. Can tick a habit when it finishes.
- **Journal:** one entry a day with mood and gratitude, searchable, and editable later.
- **Progress:** consistency score, streaks, best days and the 6 badges on one page. It stays under Insights, in today's design.

**Check:** the numbers match what you count by hand.

How some things ended up:

- The server keeps the time. Only one timer runs at once, and it is the same on every device.
- A habit in minutes gets the minutes added. A yes-or-no habit is ticked, but only when the time was not cut short.
- Stopping early keeps the whole minutes. Under one minute nothing is kept.
- If two devices change the same journal day, you choose which text to keep. The journal needs internet.
- The Analytics, Streak, History and Badges pages are one page now. Old links lead to the right part of it.
- "Best time of day" is gone from the website and the app: a tick has no reliable time, because yesterday can be ticked too.

### Phase 7: Public website

**Done early, on 24 December 2026, before phase 2.**

- Bring features, about, blog, help, contact, login and legal pages in line with the app and home page design.
- Remove claims that are not true, such as goal tracking, which the app does not have.
- Remove pages with nothing real behind them (careers, press, community, status, API docs), with redirects.
- Keep the addresses of blog posts so Google results still work. New share images and search text.
- Removed on 27 December 2026: the two guides written as pages, Roadmap, Changelog, Licenses and GDPR (its text is in Privacy now). Old links lead on.

**Check:** every link works, and every claim matches the app.

Everything the website describes works in the app since phase 6.

Decided on 24 December 2026: `ads.txt` and `/components` are removed, and Google Analytics loads only after the visitor
says yes.

### Phase 8: Admin

Today: 38 pages. After: overview, users, blog, messages, newsletter and system health. Two-step login stays.

**Check:** you can find a user, publish a post and answer a message.

**Done on 26 December 2026.** See [Admin](./04-admin-panel.md). `tests/e2e/admin.spec.ts` does the check in a real browser.

- Roles: owner, editor and support. Admins see numbers and dates, never the names of habits, notes or the journal.
- Every change is written to a log that cannot be edited.
- The newsletter now asks for a yes by email first. Admin has no campaigns: it gives you the list to send with another program.
- Nothing in a blog post can run as a script any more.

### Phase 9: Launch

**Checks done on 27 December 2026, on a computer. Real phones, automatic backups and the switch are still open.**

- Full test on a real Android phone, a real iPhone and a computer.
- Speed, accessibility and security checks. Automatic backups, with one restore tested.
- Switch the live site to the new version and database, with a tested way back.

**Check:** you approve the switch. It does not happen without you.

What the checks found and changed:

- **Speed:** pages of the app showed after 6 to 7 seconds on a slow phone, now after 1.0 to 1.3. The server draws the profile pictures, so phones no longer download the library for it. The PDF library loads only when somebody asks for a PDF.
- **Accessibility:** 651 places failed the automatic check, now none, in light and dark. Text colours are darker in the light theme. A test keeps it that way.
- **Security:** a Content-Security-Policy, a limit on the size of requests, and no more permission for other addresses to call the API. No secrets in the files browsers get.
- **Backup:** `npm run db:backup`. One was restored into an empty database, and every row was the same.
- Today, Habits, Focus, Journal, Insights, System health, Profile and Settings have a better layout in the same style. Feedback is a pop-up in the settings. The Users page can show who has not confirmed their email.

## Not on your list

Agreed on 24 December 2026. All of it is done.

| Feature | My suggestion |
| --- | --- |
| Habit categories and tags | Keep one simple group per habit, such as Morning. Drop tags. |
| Notes on a tick | Keep |
| Browser extension API, API keys | Remove |
| Public profile page (`/u/name`) | Remove until friends come back |
| Feature voting | Remove. Keep a simple feedback form. |
| Announcements and campaigns in admin | Remove |

## What I need from you

| When | What |
| --- | --- |
| Phase 3 | A new, empty Neon database. Put its connection string in `.env.local` yourself. |
| Phase 3 | A Resend key for emails, and the Google login keys, in `.env.local` |
| Phase 5 | An Android phone or iPhone to test with |
