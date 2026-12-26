/** Download my data. Server only. */

import { query, queryOne } from '@/lib/db/pg'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

/** Everything the account holds, except secrets: password hash, session ids and two-step codes. */
export async function exportEverything(accountId: string) {
  // Dates come back as text, so no time zone can move a day.
  const all = (sql: string) => query(sql, [accountId])
  const [account, habits, schedules, ticks, badges, focus, journal, reminders, devices, sessions, messages] = await Promise.all([
    queryOne(
      `select a.email, p.name, a.created_at as "createdAt", a.email_verified_at as "emailConfirmedAt", a.last_login_at as "lastLoginAt",
              a.google_id is not null as "usesGoogle", a.delete_at as "deleteAt", p.avatar, p.time_zone as "timeZone", p.theme,
              p.week_starts_on as "weekStartsOn", p.focus_minutes as "focusMinutes", p.sound, p.push_reminders as "pushReminders",
              p.weekly_email as "weeklyEmail", p.quiet_from as "quietFrom", p.quiet_until as "quietUntil"
         from account a join profile p on p.account_id = a.id where a.id = $1`, [accountId]),
    all(`select id, name, note, icon, color, group_name as "group", kind, unit, archived_at as "archivedAt", created_at as "createdAt"
           from habit where account_id = $1 order by position, created_at`),
    all(`select habit_id, starts_on::text as "from", weekdays, target, paused from habit_schedule where account_id = $1 order by starts_on`),
    all(`select habit_id, day::text, amount, note from tick where account_id = $1 and (amount > 0 or note is not null) order by day`),
    all(`select days, earned_on::text as "earnedOn" from badge where account_id = $1 order by days`),
    all(`select f.day::text, h.name as habit, f.planned_minutes as "plannedMinutes", f.focused_seconds as "focusedSeconds", f.status,
                f.started_at as "startedAt", f.ended_at as "endedAt"
           from focus_session f left join habit h on h.id = f.habit_id where f.account_id = $1 order by f.started_at`),
    all(`select day::text, mood, reflection, gratitude, wins, challenges, created_at as "createdAt", updated_at as "updatedAt"
           from journal_entry where account_id = $1 order by day`),
    all(`select habit_id, at::text from reminder where account_id = $1 order by at`),
    all(`select user_agent as "browser", created_at as "addedAt" from device where account_id = $1 order by created_at`),
    all(`select user_agent as "browser", ip as "address", created_at as "loggedInAt", last_seen_at as "lastSeenAt" from session where account_id = $1 order by created_at`),
    all(`select kind, body as "message", created_at as "sentAt", answer, answered_at as "answeredAt" from message where account_id = $1 order by created_at`),
  ])
  const of = (rows: Record<string, unknown>[], habit: unknown) =>
    rows.filter((row) => row.habit_id === habit).map(({ habit_id: _, ...row }) => row)

  return {
    exportedAt: new Date().toISOString(),
    account,
    habits: habits.map(({ id, ...habit }) => ({
      ...habit,
      schedule: of(schedules, id).map(({ weekdays, ...rest }) => ({ ...rest, weekdays: DAYS.filter((_, i) => (Number(weekdays) >> i) & 1) })),
      reminders: of(reminders, id).map((row) => row.at),
      ticks: of(ticks, id),
    })),
    badges, focusSessions: focus, journal, notificationDevices: devices, loggedInDevices: sessions, messages,
  }
}

/**
 * Text starting with one of these characters is run as a formula by Excel and Google Sheets, so it gets a quote
 * in front.
 */
const cell = (value: unknown) => {
  const text = String(value ?? '')
  const safe = typeof value === 'string' && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

/** The mark at the start tells Excel that the file is UTF-8. */
export const toCsv = (columns: string[], rows: Record<string, unknown>[]) =>
  '\uFEFF' + [columns, ...rows.map((row) => columns.map((column) => row[column]))].map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n'

export const exportTicksCsv = async (accountId: string) =>
  toCsv(['day', 'habit', 'amount', 'unit', 'note'], await query(
    `select t.day::text, h.name as habit, t.amount, h.unit, t.note from tick t join habit h on h.id = t.habit_id
      where t.account_id = $1 and t.amount > 0 order by t.day, h.position`, [accountId]))

export const exportJournalCsv = async (accountId: string) =>
  toCsv(['day', 'mood', 'reflection', 'gratitude', 'wins', 'challenges'], await query(
    'select day::text, mood, reflection, gratitude, wins, challenges from journal_entry where account_id = $1 order by day', [accountId]))
