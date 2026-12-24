/** Journal entries in the database, one for each day. Server only. */

import { query, queryOne } from '@/lib/db/pg'
import type { Day } from '@/lib/habits/day'
import { emptyEntry, isEmpty, type Entry, type EntryInput, type EntryPage, type JournalOverview, type Mood } from './types'

const PAGE = 20
const COLUMNS = `to_char(day, 'YYYY-MM-DD') as day, mood, coalesce(reflection, '') as reflection, coalesce(gratitude, '') as gratitude,
  coalesce(wins, '') as wins, coalesce(challenges, '') as challenges, to_char(updated_at at time zone 'UTC', 'YYYYMMDDHH24MISSUS') as version`

export const loadEntry = async (accountId: string, day: Day): Promise<Entry> =>
  (await queryOne<Entry>(`select ${COLUMNS} from journal_entry where account_id = $1 and day = $2`, [accountId, day])) ?? emptyEntry(day)

/**
 * Saves what was written, or removes the entry when nothing is left of it. When another device changed it since
 * `version`, nothing is saved and that entry comes back, so that nobody's words are lost without a word.
 */
export async function saveEntry(accountId: string, day: Day, input: EntryInput, version: string | null): Promise<{ saved: boolean; entry: Entry }> {
  const seen = `to_char(e.updated_at at time zone 'UTC', 'YYYYMMDDHH24MISSUS') = $3`
  if (isEmpty(input)) {
    await query(`delete from journal_entry e where e.account_id = $1 and e.day = $2 and ${seen}`, [accountId, day, version])
    const entry = await loadEntry(accountId, day)
    return { saved: entry.version === null, entry }
  }
  const saved = await queryOne<Entry>(
    `insert into journal_entry as e (account_id, day, mood, reflection, gratitude, wins, challenges)
     select $1, $2, $4, nullif($5, ''), nullif($6, ''), nullif($7, ''), nullif($8, '')
     on conflict (account_id, day) do update set
       mood = excluded.mood, reflection = excluded.reflection, gratitude = excluded.gratitude, wins = excluded.wins, challenges = excluded.challenges
       where ${seen}
     returning ${COLUMNS}`,
    [accountId, day, version, input.mood, input.reflection, input.gratitude, input.wins, input.challenges]
  )
  return saved ? { saved: true, entry: saved } : { saved: false, entry: await loadEntry(accountId, day) }
}

/** The newest first. `q` is looked for anywhere in the text, in small and capital letters. */
export async function searchEntries(accountId: string, { q = '', mood, before }: { q?: string; mood?: Mood; before?: Day }): Promise<EntryPage> {
  const entries = await query<Entry>(
    `select ${COLUMNS} from journal_entry
      where account_id = $1 and ($2 = '' or position(lower($2) in lower(concat_ws(E'\\n', reflection, gratitude, wins, challenges))) > 0)
        and ($3::int is null or mood = $3) and ($4::date is null or day < $4)
      order by journal_entry.day desc limit $5`,
    [accountId, q, mood ?? null, before ?? null, PAGE + 1]
  )
  return { entries: entries.slice(0, PAGE), more: entries.length > PAGE }
}

export async function loadOverview(accountId: string): Promise<JournalOverview> {
  const days = await query<{ day: Day; mood: Mood | null }>(
    `select to_char(day, 'YYYY-MM-DD') as day, mood from journal_entry where account_id = $1 order by journal_entry.day`, [accountId]
  )
  const [{ words }] = await query<{ words: number }>(
    `select count(*)::int as words from journal_entry, regexp_split_to_table(concat_ws(' ', reflection, gratitude, wins, challenges), '\\s+') w
      where account_id = $1 and w <> ''`, [accountId]
  )
  return { days, words }
}

/** The mood of each day that has one, for the Insights page. */
export const loadMoods = (accountId: string, from: Day) =>
  query<{ day: Day; mood: Mood }>(
    `select to_char(day, 'YYYY-MM-DD') as day, mood from journal_entry where account_id = $1 and day >= $2 and mood is not null order by 1`,
    [accountId, from]
  )
