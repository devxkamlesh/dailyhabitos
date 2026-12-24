/**
 * PostgreSQL connection pool
 *
 * Replaces the Supabase client for everything auth-related. One long-lived pool
 * per process: the app runs as a persistent Node server, so connections are
 * reused across requests and Postgres never sees a connection storm.
 *
 * Cached on globalThis so the dev server's hot reload does not leak a pool on
 * every edit.
 */

import { Pool, type PoolClient, type QueryResultRow } from 'pg'

const globalForPg = globalThis as unknown as { __dhosPool?: Pool }

function createPool(): Pool {
  const raw = process.env.DATABASE_URL
  if (!raw) {
    throw new Error('DATABASE_URL is not set')
  }

  // `sslmode` has to come out of the connection string: pg parses it itself and its
  // result wins over the `ssl` option below.
  //
  // Neon's certificates are signed by a public authority, so they are always
  // checked, even though its connection strings only say `sslmode=require`. A
  // self-hosted server with a self-signed certificate is encrypted but not checked
  // unless `verify-full` asks for it, which is what libpq means by `require`.
  const url = new URL(raw)
  const sslmode = url.searchParams.get('sslmode')
  url.searchParams.delete('sslmode')
  // The local database (db/local.js) asks for one connection: it mixes up questions that arrive together.
  const max = Number(url.searchParams.get('pool_max')) || 10
  url.searchParams.delete('pool_max')

  return new Pool({
    connectionString: url.toString(),
    max,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    ssl:
      sslmode === 'disable'
        ? false
        : { rejectUnauthorized: sslmode === 'verify-full' || url.hostname.endsWith('.neon.tech') },
  })
}

export function getPool(): Pool {
  if (!globalForPg.__dhosPool) {
    globalForPg.__dhosPool = createPool()

    // An idle client erroring out must not take the process down.
    globalForPg.__dhosPool.on('error', (error) => {
      console.error('[pg] idle client error', error.message)
    })
  }
  return globalForPg.__dhosPool
}

/**
 * Parameterised query. Values are always bound, never interpolated, so a hostile
 * email address or search term cannot become SQL.
 */
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  const result = await getPool().query<T>(text, params)
  return result.rows
}

export async function queryOne<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await query<T>(text, params)
  return rows[0] ?? null
}

/**
 * Runs a callback inside a transaction, rolling back on any throw.
 *
 * Used by signup, which must create the auth user, and the profile rows
 * as one unit: a half-created account is worse than a failed one.
 */
export async function transaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect()
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL)
}

/** Postgres unique_violation, used to turn a race into a clean 409. */
export function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === '23505'
  )
}
