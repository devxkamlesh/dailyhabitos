/**
 * Integration tests for the PostgREST-shaped adapter in src/lib/db/postgrest.ts.
 *
 * Runs against the real Postgres, because the point of the adapter is that the SQL it
 * generates is accepted by Postgres and returns the shapes supabase-js returned. A
 * mocked pg would only test the mock.
 *
 * Uses real application tables rather than a scratch table for two reasons: `dhos_app`
 * deliberately has no CREATE privilege on `public`, and testing against the actual
 * columns and types is what proves the adapter works for THIS schema. Everything hangs
 * off one throwaway account which is deleted afterwards, and the interview_* rows
 * cascade away with it.
 *
 * Excluded from `npx jest tests/unit`, which is pure and needs no database.
 * Run with: npx jest tests/integration/postgrest-adapter
 */

import { config } from 'dotenv'
import { randomBytes } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it, jest } from '@jest/globals'

config({ path: '.env.local' })

import { createPostgresClient, withTransaction } from '@/lib/db/postgrest'
import { getPool } from '@/lib/db/pg'
import { deleteAuthUser, signUp } from '@/lib/auth/service'

const db = createPostgresClient()
const suffix = randomBytes(4).toString('hex')

/** Namespaced per run so concurrent runs cannot collide. */
const T = (name: string) => `adapter-${suffix}/${name}`

const PROGRESS = 'interview_topic_progress'
const MOCK_RUN = 'interview_mock_run'

let userId = ''

jest.setTimeout(120_000)

beforeAll(async () => {
  const created = await signUp({
    email: `adapter-${suffix}@example.invalid`,
    password: 'a-long-enough-password',
    fullName: 'Adapter Test',
  })
  if (!created.data) throw new Error(`setup failed: ${created.error}`)
  userId = created.data.user.id

  // interview_topic_progress has UNIQUE (user_id, topic_id), which the upsert tests
  // need, and no foreign key to the static content, so arbitrary topic ids are fine.
  const seed = await db.from(PROGRESS).insert([
    { user_id: userId, topic_id: T('alpha'), module_slug: 'mod-a', status: 'learning' },
    { user_id: userId, topic_id: T('beta'), module_slug: 'mod-a', status: 'confident' },
    { user_id: userId, topic_id: T('gamma'), module_slug: 'mod-b', status: 'mastered' },
  ])
  if (seed.error) throw new Error(`seed failed: ${seed.error.message}`)
})

afterAll(async () => {
  if (userId) await deleteAuthUser(userId).catch(() => undefined)
  await getPool().end()
})

describe('insert', () => {
  it('returns the row when select() is chained', async () => {
    const { data, error } = await db
      .from(PROGRESS)
      .insert({ user_id: userId, topic_id: T('ins-1'), module_slug: 'mod-c', status: 'learning' })
      .select()
      .single()

    expect(error).toBeNull()
    expect(data).toMatchObject({ topic_id: T('ins-1'), status: 'learning', is_deleted: false })
  })

  it('returns no rows when select() is not chained, like PostgREST', async () => {
    const { data, error } = await db
      .from(PROGRESS)
      .insert({ user_id: userId, topic_id: T('ins-2'), module_slug: 'mod-c', status: 'learning' })

    expect(error).toBeNull()
    expect(data).toEqual([])
  })

  it('inserts a batch with uneven shapes, letting defaults fill the gaps', async () => {
    const { data, error } = await db
      .from(PROGRESS)
      .insert([
        { user_id: userId, topic_id: T('bat-1'), module_slug: 'mod-d', status: 'learning', is_deleted: false },
        { user_id: userId, topic_id: T('bat-2'), module_slug: 'mod-d', status: 'learning' },
      ])
      .select()

    expect(error).toBeNull()
    expect(data).toHaveLength(2)
    // The row that omitted is_deleted must take the column default, not null.
    expect(data!.find((row) => row.topic_id === T('bat-2'))).toMatchObject({ is_deleted: false })
  })

  it('stores text[] and jsonb columns correctly', async () => {
    const questions = [{ topic_id: T('alpha'), score: 2, note: 'ok' }]

    const { data, error } = await db
      .from(MOCK_RUN)
      .insert({
        user_id: userId,
        started_at: new Date().toISOString(),
        ended_at: new Date().toISOString(),
        module_slugs: ['mod-a', 'mod-b'],
        question_count: 1,
        budget_ms: 60_000,
        questions,
        score_percent: 66,
        abandoned: false,
      })
      .select()
      .single()

    expect(error).toBeNull()
    // A JS array must land as a Postgres text[], a plain object as jsonb. Getting this
    // wrong stores the string "[object Object]".
    expect(data!.module_slugs).toEqual(['mod-a', 'mod-b'])
    expect(data!.questions).toEqual(questions)
  })

  it('surfaces a unique violation as an error instead of throwing', async () => {
    const { data, error } = await db
      .from(PROGRESS)
      .insert({ user_id: userId, topic_id: T('alpha'), module_slug: 'mod-a', status: 'learning' })
      .select()

    expect(data).toBeNull()
    expect(error!.code).toBe('23505')
  })
})

describe('select and filters', () => {
  it('selects specific columns and supports aliasing', async () => {
    const { data, error } = await db
      .from(PROGRESS)
      .select('slug:module_slug, status')
      .eq('topic_id', T('alpha'))
      .single()

    expect(error).toBeNull()
    expect(data).toEqual({ slug: 'mod-a', status: 'learning' })
  })

  it('applies eq and neq', async () => {
    const { data, error } = await db
      .from(PROGRESS)
      .select('topic_id')
      .eq('user_id', userId)
      .neq('module_slug', 'mod-a')

    expect(error).toBeNull()
    expect(data!.length).toBeGreaterThan(0)
    expect(data!.map((r) => r.topic_id)).not.toContain(T('alpha'))
  })

  it('applies in(), and treats an empty list as matching nothing', async () => {
    const some = await db.from(PROGRESS).select('topic_id').in('topic_id', [T('alpha'), T('beta')])
    expect(some.error).toBeNull()
    expect(some.data).toHaveLength(2)

    // Postgres rejects `IN ()`, so an empty list has to compile to valid SQL that
    // matches nothing rather than throwing or matching everything.
    const none = await db.from(PROGRESS).select('topic_id').in('topic_id', [])
    expect(none.error).toBeNull()
    expect(none.data).toEqual([])
  })

  it('applies is() for booleans and null', async () => {
    const notDeleted = await db
      .from(PROGRESS)
      .select('topic_id')
      .eq('user_id', userId)
      .is('is_deleted', false)
    expect(notDeleted.error).toBeNull()
    expect(notDeleted.data!.length).toBeGreaterThan(0)

    const nullEnded = await db.from(MOCK_RUN).select('id').eq('user_id', userId).is('ended_at', null)
    expect(nullEnded.error).toBeNull()
    expect(nullEnded.data).toEqual([])
  })

  it('applies like and ilike, translating the * wildcard', async () => {
    const like = await db
      .from(PROGRESS)
      .select('topic_id')
      .eq('user_id', userId)
      .like('module_slug', 'mod-*')
    expect(like.error).toBeNull()
    expect(like.data!.length).toBeGreaterThan(0)

    const ilike = await db
      .from(PROGRESS)
      .select('topic_id')
      .eq('user_id', userId)
      .ilike('status', 'LEARNING')
    expect(ilike.error).toBeNull()
    expect(ilike.data!.length).toBeGreaterThan(0)
  })

  it('applies not()', async () => {
    const { data, error } = await db
      .from(PROGRESS)
      .select('topic_id')
      .eq('user_id', userId)
      .not('is_deleted', 'is', null)

    expect(error).toBeNull()
    expect(data!.length).toBeGreaterThan(0)
  })

  it('applies contains() on an array column', async () => {
    const { data, error } = await db
      .from(MOCK_RUN)
      .select('id')
      .eq('user_id', userId)
      .contains('module_slugs', ['mod-a'])

    expect(error).toBeNull()
    expect(data).toHaveLength(1)
  })

  it('applies match()', async () => {
    const { data, error } = await db
      .from(PROGRESS)
      .select('topic_id')
      .match({ user_id: userId, module_slug: 'mod-b' })

    expect(error).toBeNull()
    expect(data!.map((r) => r.topic_id)).toEqual([T('gamma')])
  })

  it('parses flat or() filters', async () => {
    const { data, error } = await db
      .from(PROGRESS)
      .select('status')
      .eq('user_id', userId)
      .or('status.eq.confident,status.eq.mastered')
      .order('status')

    expect(error).toBeNull()
    expect(data!.map((r) => r.status)).toEqual(['confident', 'mastered'])
  })

  it('ANDs or() with other filters rather than widening them', async () => {
    const { data, error } = await db
      .from(PROGRESS)
      .select('topic_id')
      .eq('module_slug', 'mod-a')
      .or('status.eq.confident,status.eq.mastered')

    expect(error).toBeNull()
    // gamma is mastered but lives in mod-b, so the AND must exclude it. Getting this
    // wrong turns a scoped query into a data leak.
    expect(data!.map((r) => r.topic_id)).toEqual([T('beta')])
  })

  it('rejects nested or() groups loudly instead of mis-parsing them', async () => {
    const { error } = await db.from(PROGRESS).select('topic_id').or('and(a.eq.1,b.eq.2)')
    expect(error).not.toBeNull()
    expect(error!.message).toMatch(/nested or\(\) groups/i)
  })

  it('keeps an in.() list inside or() intact', async () => {
    const { data, error } = await db
      .from(PROGRESS)
      .select('status')
      .eq('user_id', userId)
      .or(`status.in.(confident,mastered)`)
      .order('status')

    expect(error).toBeNull()
    // The commas inside the parentheses are part of the list, not clause separators.
    // Splitting on them would quietly drop everything after the first element and
    // return only `confident`.
    expect(data!.map((r) => r.status)).toEqual(['confident', 'mastered'])
  })

  it('keeps an in.() list intact alongside another or() clause', async () => {
    const { data, error } = await db
      .from(PROGRESS)
      .select('topic_id, status')
      .eq('user_id', userId)
      .or(`module_slug.in.(mod-a,mod-b),status.eq.nonexistent`)
      .order('topic_id')

    expect(error).toBeNull()
    expect(data!.map((r) => r.topic_id)).toEqual([T('alpha'), T('beta'), T('gamma')])
  })

  it('rejects embedded resource selects with an actionable message', async () => {
    const { error } = await db.from(PROGRESS).select('*, user_profile(*)')
    expect(error).not.toBeNull()
    expect(error!.message).toMatch(/embedded resource/i)
  })
})

describe('ordering, limit and range', () => {
  it('orders ascending and descending', async () => {
    const asc = await db.from(PROGRESS).select('topic_id').eq('user_id', userId).order('topic_id')
    const desc = await db
      .from(PROGRESS)
      .select('topic_id')
      .eq('user_id', userId)
      .order('topic_id', { ascending: false })

    expect(asc.error).toBeNull()
    const ids = asc.data!.map((r) => r.topic_id as string)
    expect([...ids].sort()).toEqual(ids)
    expect(desc.data!.map((r) => r.topic_id)).toEqual([...ids].reverse())
  })

  it('applies limit', async () => {
    const { data } = await db.from(PROGRESS).select('topic_id').eq('user_id', userId).limit(2)
    expect(data).toHaveLength(2)
  })

  it('treats range() as inclusive on both ends', async () => {
    const { data, error } = await db
      .from(PROGRESS)
      .select('topic_id')
      .eq('user_id', userId)
      .order('topic_id')
      .range(1, 2)

    expect(error).toBeNull()
    expect(data).toHaveLength(2)
  })

  it('returns an exact count that ignores limit', async () => {
    const { data, count, error } = await db
      .from(PROGRESS)
      .select('topic_id', { count: 'exact' })
      .eq('user_id', userId)
      .limit(1)

    expect(error).toBeNull()
    expect(data).toHaveLength(1)
    // The count describes the whole filtered set, which is what pagination needs.
    expect(count).toBeGreaterThan(1)
  })
})

describe('single and maybeSingle', () => {
  it('single() reports PGRST116 when nothing matches', async () => {
    const { data, error } = await db.from(PROGRESS).select('*').eq('topic_id', T('nope')).single()

    expect(data).toBeNull()
    // The rate limiter branches on this exact code to mean "no bucket yet". If it
    // drifts, every rate-limit check starts logging a false error.
    expect(error!.code).toBe('PGRST116')
  })

  it('maybeSingle() gives null data and no error when nothing matches', async () => {
    const { data, error } = await db.from(PROGRESS).select('*').eq('topic_id', T('nope')).maybeSingle()

    expect(data).toBeNull()
    expect(error).toBeNull()
  })

  it('single() unwraps the row instead of returning an array', async () => {
    const { data } = await db.from(PROGRESS).select('topic_id').eq('topic_id', T('alpha')).single()
    expect(Array.isArray(data)).toBe(false)
    expect(data!.topic_id).toBe(T('alpha'))
  })
})

describe('update', () => {
  it('updates matching rows and can return them', async () => {
    const { data, error } = await db
      .from(PROGRESS)
      .update({ status: 'mastered' })
      .eq('topic_id', T('bat-1'))
      .select()
      .single()

    expect(error).toBeNull()
    expect(data).toMatchObject({ topic_id: T('bat-1'), status: 'mastered' })
  })

  it('refuses an unfiltered update', async () => {
    const { error } = await db.from(PROGRESS).update({ status: 'learning' }).select()
    expect(error).not.toBeNull()
    expect(error!.message).toMatch(/without a filter/i)
  })
})

describe('upsert', () => {
  it('inserts when there is no conflict', async () => {
    const { data, error } = await db
      .from(PROGRESS)
      .upsert(
        { user_id: userId, topic_id: T('ups'), module_slug: 'mod-e', status: 'learning' },
        { onConflict: 'user_id,topic_id' }
      )
      .select()
      .single()

    expect(error).toBeNull()
    expect(data).toMatchObject({ topic_id: T('ups'), status: 'learning' })
  })

  it('updates on conflict without creating a duplicate', async () => {
    const { data, error } = await db
      .from(PROGRESS)
      .upsert(
        { user_id: userId, topic_id: T('ups'), module_slug: 'mod-e', status: 'confident' },
        { onConflict: 'user_id,topic_id' }
      )
      .select()
      .single()

    expect(error).toBeNull()
    expect(data).toMatchObject({ status: 'confident' })

    const { count } = await db
      .from(PROGRESS)
      .select('id', { count: 'exact' })
      .eq('topic_id', T('ups'))
    expect(count).toBe(1)
  })

  it('leaves the existing row alone with ignoreDuplicates', async () => {
    const { error } = await db
      .from(PROGRESS)
      .upsert(
        { user_id: userId, topic_id: T('ups'), module_slug: 'mod-e', status: 'not_started' },
        { onConflict: 'user_id,topic_id', ignoreDuplicates: true }
      )

    expect(error).toBeNull()

    const { data } = await db.from(PROGRESS).select('status').eq('topic_id', T('ups')).single()
    expect(data!.status).toBe('confident')
  })
})

describe('delete', () => {
  it('deletes matching rows', async () => {
    const { error } = await db.from(PROGRESS).delete().eq('topic_id', T('ins-2'))
    expect(error).toBeNull()

    const { data } = await db.from(PROGRESS).select('topic_id').eq('topic_id', T('ins-2'))
    expect(data).toEqual([])
  })

  it('refuses an unfiltered delete', async () => {
    const { error } = await db.from(PROGRESS).delete()
    expect(error).not.toBeNull()
    expect(error!.message).toMatch(/without a filter/i)
  })
})

describe('rpc', () => {
  it('calls a function with named arguments', async () => {
    // add_reward exists in the self-hosted database and dhos_app may execute it.
    const { error } = await db.rpc('add_reward', {
      p_user_id: userId,
      p_currency: 'xp',
      p_amount: 5,
      p_source_type: 'adapter_test',
      p_source_id: null,
      p_description: 'adapter integration test',
    })

    expect(error).toBeNull()

    const { data } = await db.from('reward_balance').select('total_xp').eq('user_id', userId).single()
    expect(Number(data!.total_xp)).toBeGreaterThanOrEqual(5)
  })

  it('reports a missing function as an error instead of throwing', async () => {
    const { data, error } = await db.rpc('function_that_does_not_exist', { p_x: 1 })
    expect(data).toBeNull()
    expect(error).not.toBeNull()
  })
})

describe('transactions', () => {
  it('rolls everything back when the callback throws', async () => {
    await expect(
      withTransaction(async (tx) => {
        await tx
          .from(PROGRESS)
          .insert({ user_id: userId, topic_id: T('tx-rollback'), module_slug: 'mod-f', status: 'learning' })
          .select()
        throw new Error('boom')
      })
    ).rejects.toThrow('boom')

    const { data } = await db.from(PROGRESS).select('topic_id').eq('topic_id', T('tx-rollback'))
    expect(data).toEqual([])
  })

  it('commits when the callback resolves', async () => {
    await withTransaction(async (tx) => {
      await tx
        .from(PROGRESS)
        .insert({ user_id: userId, topic_id: T('tx-commit'), module_slug: 'mod-f', status: 'learning' })
        .select()
    })

    const { data } = await db.from(PROGRESS).select('topic_id').eq('topic_id', T('tx-commit'))
    expect(data).toHaveLength(1)
  })
})

describe('identifier safety', () => {
  it('refuses an injected table name', async () => {
    const { error } = await db.from('users; DROP TABLE users').select('*')
    expect(error).not.toBeNull()
    expect(error!.message).toMatch(/unsafe sql identifier/i)
  })

  it('refuses an injected column name', async () => {
    const { error } = await db.from(PROGRESS).select('*').eq('x); DELETE FROM habit --', 'y')
    expect(error).not.toBeNull()
    expect(error!.message).toMatch(/unsafe sql identifier/i)
  })

  it('binds values rather than interpolating them', async () => {
    // If this were interpolated it would either error or delete rows. It must simply
    // match nothing.
    const { data, error } = await db
      .from(PROGRESS)
      .select('topic_id')
      .eq('topic_id', "'; DELETE FROM interview_topic_progress; --")

    expect(error).toBeNull()
    expect(data).toEqual([])

    const { count } = await db.from(PROGRESS).select('id', { count: 'exact' }).eq('user_id', userId)
    expect(count).toBeGreaterThan(0)
  })
})
