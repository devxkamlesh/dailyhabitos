# 04 · Admin

Six pages under `/admin`:

| Page | What you do there |
| --- | --- |
| **Overview** | Numbers, new accounts for each of the last 30 days, and what needs you |
| **Users** | Find somebody by name or email, send a password link, log them out, close or open the account, give a role |
| **Blog** | Write, preview, schedule and publish posts |
| **Messages** | Read what people wrote, and answer by email |
| **Newsletter** | See who is on the list, and download it |
| **System health** | Database, reminders, email and keys. A test email, and the last 50 things admins did |

## The first admin

They need an account first. Then run this once, on the computer or server that has `DATABASE_URL`:

```bash
npm run admin:add -- somebody@example.com owner
```

After that, an owner gives roles on the page of a user. `none` instead of `owner` takes the role away.

## Roles

| Role | Pages |
| --- | --- |
| **Owner** | All of them, and who is an admin |
| **Editor** | Overview, Blog |
| **Support** | Overview, Users, Messages, Newsletter |

Nobody can change their own role, so there is always an owner.

## Who gets in

- The admin area opens only with **two-step login**. Without it, `/admin` leads to the place in Settings to turn it on.
- `ADMIN_IP_ALLOWLIST` can limit it to some internet addresses, such as `203.0.113.7, 2001:db8::/32`. A mistake in the list lets
  nobody in, and the server log says so.
- Every page and every route checks this itself, with `lib/admin/access.ts`.

## What admins do not see

Names of habits, notes and the journal. They see numbers and dates. The privacy page promises this, so keep it that way.

## The log

Every change is written to `admin_log` in the same transaction, and the database refuses to change a line afterwards. It holds ids
instead of names, so somebody who deletes their account leaves nothing behind in it.

## Newsletter

Habitos does not send newsletters. The download has one line for each person, with their own link to stop. Put that link in every
newsletter you send.
