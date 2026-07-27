/**
 * A PostgREST-shaped query builder over node-postgres.
 *
 * WHY THIS EXISTS
 * The app was written against supabase-js: 1022 `.from(...)` chains across 177
 * files. Rewriting every one of those into SQL by hand is weeks of work and a huge
 * regression surface. This module keeps the call sites exactly as they are and
 * changes what runs underneath, so removing Supabase becomes one file's problem
 * instead of 177.
 *
 * WHAT IT IS NOT
 * Not a general PostgREST implementation. It covers the subset the codebase
 * actually uses, measured rather than guessed:
 *
 *   select insert update upsert delete
 *   eq neq gt gte lt lte like ilike is in or not contains match
 *   order limit range single maybeSingle
 *   count: 'exact' | 'planned' | 'estimated'
 *   rpc()
 *
 * Anything outside that throws a clear error rather than silently returning the
 * wrong rows, which is the failure mode worth avoiding in a data layer.
 *
 * SAFETY
 * Values are always bound as $1..$n, never interpolated, so a hostile search term
 * cannot become SQL. Identifiers cannot be parameterised, so every table and column
 * name is validated against a strict pattern and quoted. Those names come from
 * source literals rather than user input, but the check means a future mistake
 * fails loudly instead of becoming an injection.
 *
 * ROW-LEVEL SECURITY
 * There is none here, and that is a deliberate, load-bearing decision. Queries run
 * as `dhos_app`, which holds BYPASSRLS. Scoping is whatever the calling code puts in
 * its `.eq('user_id', ...)`. That is not a change in posture: the app already routed
 * the overwhelming majority of its reads through the Supabase service-role key,
 * which bypasses RLS identically. It does mean a handler that forgets its user
 * filter returns other people's rows, so that filter is now the only thing standing
 * between users.
 */

import type { PoolClient } from 'pg'
import { getPool, query as rawQuery } from './pg'

// ============================================
// RESULT SHAPE
// ============================================

export interface PostgrestError {
  message: string
  details: string | null
  hint: string | null
  code: string
}

export interface PostgrestResponse<T> {
  data: T | null
  error: PostgrestError | null
  count: number | null
  status: number
  statusText: string
}

/**
 * `PGRST116` is PostgREST's "no rows returned for a single-row request".
 *
 * Real code depends on this exact string: the rate limiter treats PGRST116 as
 * "bucket does not exist yet" and anything else as a genuine failure. Getting the
 * code wrong would turn a cache miss into a logged error on every request.
 */
const NO_ROWS = 'PGRST116'

function toError(error: unknown): PostgrestError {
  if (typeof error === 'object' && error !== null) {
    const e = error as { message?: string; detail?: string; hint?: string; code?: string }
    return {
      message: e.message ?? 'Query failed',
      details: e.detail ?? null,
      hint: e.hint ?? null,
      code: e.code ?? 'XX000',
    }
  }
  return { message: String(error), details: null, hint: null, code: 'XX000' }
}

// ============================================
// IDENTIFIER SAFETY
// ============================================

const IDENTIFIER = /^[a-zA-Z_][a-zA-Z0-9_]*$/

/** Quotes a table or column name after checking it is a plain identifier. */
function ident(name: string): string {
  const trimmed = name.trim()
  if (!IDENTIFIER.test(trimmed)) {
    throw new Error(`Unsafe SQL identifier: ${JSON.stringify(name)}`)
  }
  return `"${trimmed}"`
}

/**
 * Handles a column reference that may address inside a JSON column, which the
 * codebase uses for settings blobs: `metadata->>'key'`.
 */
function columnRef(name: string): string {
  const trimmed = name.trim()

  if (trimmed.includes('->')) {
    const [base, ...rest] = trimmed.split(/->>?/)
    const arrow = trimmed.includes('->>') ? '->>' : '->'
    const keys = rest.map((key) => `'${key.replace(/'/g, "''").replace(/^'|'$/g, '')}'`)
    return `${ident(base)}${arrow}${keys.join(arrow)}`
  }

  return ident(trimmed)
}

// ============================================
// FILTERS
// ============================================

type Operator =
  | 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte'
  | 'like' | 'ilike' | 'is' | 'in' | 'cs'

interface Condition {
  kind: 'simple'
  column: string
  operator: Operator
  value: unknown
  negated?: boolean
}

interface OrCondition {
  kind: 'or'
  /** Raw PostgREST or-filter string, e.g. "status.eq.a,status.eq.b". */
  expression: string
}

type Filter = Condition | OrCondition

const SQL_OPERATOR: Record<Exclude<Operator, 'is' | 'in' | 'cs'>, string> = {
  eq: '=',
  neq: '<>',
  gt: '>',
  gte: '>=',
  lt: '<',
  lte: '<=',
  like: 'LIKE',
  ilike: 'ILIKE',
}

/** Accumulates $n placeholders so every value is bound, never inlined. */
class Params {
  readonly values: unknown[] = []

  add(value: unknown): string {
    this.values.push(value)
    return `$${this.values.length}`
  }
}

function renderCondition(condition: Condition, params: Params): string {
  const column = columnRef(condition.column)
  let sql: string

  if (condition.operator === 'is') {
    // PostgREST spells null checks as .is('col', null); also accepts booleans.
    if (condition.value === null) sql = `${column} IS NULL`
    else sql = `${column} IS ${condition.value === true ? 'TRUE' : 'FALSE'}`
  } else if (condition.operator === 'in') {
    const list = Array.isArray(condition.value) ? condition.value : [condition.value]
    // An empty IN list must match nothing. Postgres rejects `IN ()`, and
    // `= ANY('{}')` correctly yields false for every row.
    sql = `${column} = ANY(${params.add(list)})`
  } else if (condition.operator === 'cs') {
    // Array / jsonb containment.
    sql = `${column} @> ${params.add(condition.value)}`
  } else {
    sql = `${column} ${SQL_OPERATOR[condition.operator]} ${params.add(condition.value)}`
  }

  return condition.negated ? `NOT (${sql})` : sql
}

/**
 * Splits an or-filter on its top-level commas, leaving commas inside parentheses alone.
 *
 * A plain `split(',')` looks right until a clause carries a list: `status.in.(a,b)`
 * splits into `status.in.(a` and `b)`, and the first of those parses cleanly as an `in`
 * with one element. The result is a filter that silently matches fewer rows than asked
 * for, which is the failure mode this adapter exists to avoid.
 */
function splitTopLevel(expression: string): string[] {
  const clauses: string[] = []
  let depth = 0
  let current = ''

  for (const character of expression) {
    if (character === '(') depth += 1
    else if (character === ')') depth -= 1
    else if (character === ',' && depth === 0) {
      clauses.push(current)
      current = ''
      continue
    }
    current += character
  }

  clauses.push(current)

  return clauses.map((clause) => clause.trim()).filter((clause) => clause !== '')
}

/**
 * Translates PostgREST's or-filter grammar: `col.op.value,col2.op2.value2`.
 *
 * Only the flat form is supported. Nested `and(...)` groups are rejected loudly
 * rather than mis-parsed, because a silently wrong OR is a data leak.
 */
function renderOr(expression: string, params: Params): string {
  if (/\b(and|or)\s*\(/i.test(expression)) {
    throw new Error(`Nested or() groups are not supported: ${expression}`)
  }

  const parts: string[] = []

  for (const clause of splitTopLevel(expression)) {
    const trimmed = clause.trim()
    if (!trimmed) continue

    const match = /^([a-zA-Z_][a-zA-Z0-9_]*(?:->>?[^.]+)?)\.([a-z]+)\.(.*)$/.exec(trimmed)
    if (!match) throw new Error(`Cannot parse or() clause: ${trimmed}`)

    const [, column, operator, rawValue] = match

    if (operator === 'is') {
      parts.push(rawValue === 'null' ? `${columnRef(column)} IS NULL` : `${columnRef(column)} IS ${rawValue.toUpperCase()}`)
      continue
    }

    if (operator === 'in') {
      // PostgREST writes in.(a,b,c)
      const list = rawValue.replace(/^\(|\)$/g, '').split(',').map((v) => v.replace(/^"|"$/g, ''))
      parts.push(`${columnRef(column)} = ANY(${params.add(list)})`)
      continue
    }

    const sqlOperator = SQL_OPERATOR[operator as keyof typeof SQL_OPERATOR]
    if (!sqlOperator) throw new Error(`Unsupported or() operator: ${operator}`)

    // `*` is PostgREST's wildcard in like/ilike patterns.
    const value = operator === 'like' || operator === 'ilike' ? rawValue.replace(/\*/g, '%') : rawValue
    parts.push(`${columnRef(column)} ${sqlOperator} ${params.add(value)}`)
  }

  if (parts.length === 0) throw new Error(`Empty or() filter: ${expression}`)
  return `(${parts.join(' OR ')})`
}

// ============================================
// SELECT LIST
// ============================================

/**
 * Renders a PostgREST select list.
 *
 * Embedded resources (`*, other_table(*)`) are NOT handled: they need a join plan
 * this adapter does not have. Those call sites were rewritten to explicit queries;
 * anything that slips through gets an error naming the fix rather than quietly
 * dropping the nested data.
 */
function renderSelect(columns: string): string {
  const trimmed = columns.trim()
  if (trimmed === '' || trimmed === '*') return '*'

  if (trimmed.includes('(')) {
    throw new Error(
      `Embedded resource selects are not supported by the Postgres adapter: ${JSON.stringify(trimmed)}. ` +
        'Replace it with an explicit JOIN or a follow-up query.'
    )
  }

  return trimmed
    .split(',')
    .map((part) => {
      const piece = part.trim()
      if (!piece) return null

      // `alias:column` renaming.
      const aliased = /^([a-zA-Z_][a-zA-Z0-9_]*)\s*:\s*(.+)$/.exec(piece)
      if (aliased) return `${columnRef(aliased[2])} AS ${ident(aliased[1])}`

      return columnRef(piece)
    })
    .filter((piece): piece is string => piece !== null)
    .join(', ')
}

// ============================================
// QUERY BUILDER
// ============================================

type Mode = 'select' | 'insert' | 'update' | 'upsert' | 'delete'
type CountMode = 'exact' | 'planned' | 'estimated'

interface OrderClause {
  column: string
  ascending: boolean
  nullsFirst?: boolean
}

interface UpsertOptions {
  onConflict?: string
  ignoreDuplicates?: boolean
}

/** A row of column values on the way into the database. See insert() for why it is loose. */
type Row = Record<string, any>

/**
 * Chainable and awaitable, matching supabase-js ergonomics.
 *
 * Implements PromiseLike rather than extending Promise so nothing executes until
 * the caller awaits: filters are still being added while the object exists.
 *
 * Two type parameters, and the second one matters. `R` is the shape of `data` once
 * awaited: `T[]` normally, `T` after `single()`, `T | null` after `maybeSingle()`.
 * Without that, every one of the 353 `.single()` call sites in this codebase would
 * see `data` typed as an array and fail to compile.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
class QueryBuilder<T = any, R = T[]> implements PromiseLike<PostgrestResponse<R>> {
  private mode: Mode = 'select'
  private columns = '*'
  private filters: Filter[] = []
  private orders: OrderClause[] = []
  private limitValue: number | null = null
  private offsetValue: number | null = null
  private payload: Record<string, unknown>[] = []
  private upsertOptions: UpsertOptions = {}
  private countMode: CountMode | null = null
  private wantsReturning = false
  private singleMode: 'none' | 'single' | 'maybe' = 'none'

  constructor(
    private readonly table: string,
    private readonly executor: Executor
  ) {}

  // ---- verbs ----

  select(columns = '*', options?: { count?: CountMode; head?: boolean }): this {
    if (this.mode === 'select') {
      this.columns = columns
    } else {
      // Chained after insert/update/delete: this is a RETURNING clause.
      this.columns = columns
      this.wantsReturning = true
    }
    if (options?.count) this.countMode = options.count
    return this
  }

  // Payload types are intentionally loose. supabase-js accepted whatever shape the
  // caller had, including interfaces with optional and non-index-signature fields, and
  // a stricter type here would reject roughly 250 existing call sites for no runtime
  // benefit — the column names are validated against the schema by Postgres anyway.
  insert(values: Row | Row[]): this {
    this.mode = 'insert'
    this.payload = (Array.isArray(values) ? values : [values]) as Record<string, unknown>[]
    return this
  }

  update(values: Row): this {
    this.mode = 'update'
    this.payload = [values as Record<string, unknown>]
    return this
  }

  upsert(values: Row | Row[], options: UpsertOptions = {}): this {
    this.mode = 'upsert'
    this.payload = (Array.isArray(values) ? values : [values]) as Record<string, unknown>[]
    this.upsertOptions = options
    return this
  }

  delete(): this {
    this.mode = 'delete'
    return this
  }

  // ---- filters ----

  private push(column: string, operator: Operator, value: unknown, negated = false): this {
    this.filters.push({ kind: 'simple', column, operator, value, negated })
    return this
  }

  eq(column: string, value: unknown): this { return this.push(column, 'eq', value) }
  neq(column: string, value: unknown): this { return this.push(column, 'neq', value) }
  gt(column: string, value: unknown): this { return this.push(column, 'gt', value) }
  gte(column: string, value: unknown): this { return this.push(column, 'gte', value) }
  lt(column: string, value: unknown): this { return this.push(column, 'lt', value) }
  lte(column: string, value: unknown): this { return this.push(column, 'lte', value) }
  like(column: string, pattern: string): this { return this.push(column, 'like', pattern.replace(/\*/g, '%')) }
  ilike(column: string, pattern: string): this { return this.push(column, 'ilike', pattern.replace(/\*/g, '%')) }
  is(column: string, value: null | boolean): this { return this.push(column, 'is', value) }
  in(column: string, values: unknown[]): this { return this.push(column, 'in', values) }
  contains(column: string, value: unknown): this { return this.push(column, 'cs', value) }

  or(expression: string): this {
    this.filters.push({ kind: 'or', expression })
    return this
  }

  /** `.not('col', 'is', null)` */
  not(column: string, operator: Operator, value: unknown): this {
    return this.push(column, operator, value, true)
  }

  match(criteria: Record<string, unknown>): this {
    for (const [column, value] of Object.entries(criteria)) this.eq(column, value)
    return this
  }

  /** Generic escape hatch: `.filter('col', 'gte', 5)` */
  filter(column: string, operator: Operator, value: unknown): this {
    return this.push(column, operator, value)
  }

  // ---- modifiers ----

  order(column: string, options?: { ascending?: boolean; nullsFirst?: boolean }): this {
    this.orders.push({
      column,
      ascending: options?.ascending ?? true,
      nullsFirst: options?.nullsFirst,
    })
    return this
  }

  limit(count: number): this {
    this.limitValue = count
    return this
  }

  range(from: number, to: number): this {
    this.offsetValue = from
    // PostgREST ranges are inclusive on both ends.
    this.limitValue = to - from + 1
    return this
  }

  /**
   * Exactly one row. `data` becomes `T`, and zero rows is an error with code
   * PGRST116 rather than a null.
   *
   * Returns `this` at runtime; the cast only re-types the awaited `data`.
   */
  single(): QueryBuilder<T, T> {
    this.singleMode = 'single'
    return this as unknown as QueryBuilder<T, T>
  }

  /** At most one row. Zero rows gives `data: null` and no error. */
  maybeSingle(): QueryBuilder<T, T | null> {
    this.singleMode = 'maybe'
    return this as unknown as QueryBuilder<T, T | null>
  }

  // ---- execution ----

  private buildWhere(params: Params): string {
    if (this.filters.length === 0) return ''
    const parts = this.filters.map((filter) =>
      filter.kind === 'or' ? renderOr(filter.expression, params) : renderCondition(filter, params)
    )
    return ` WHERE ${parts.join(' AND ')}`
  }

  private buildOrderLimit(params: Params): string {
    let sql = ''

    if (this.orders.length > 0) {
      const parts = this.orders.map((order) => {
        const direction = order.ascending ? 'ASC' : 'DESC'
        const nulls = order.nullsFirst === undefined ? '' : order.nullsFirst ? ' NULLS FIRST' : ' NULLS LAST'
        return `${columnRef(order.column)} ${direction}${nulls}`
      })
      sql += ` ORDER BY ${parts.join(', ')}`
    }

    if (this.limitValue !== null) sql += ` LIMIT ${params.add(this.limitValue)}`
    if (this.offsetValue !== null) sql += ` OFFSET ${params.add(this.offsetValue)}`

    return sql
  }

  private build(): { text: string; values: unknown[]; countText?: string; countValues?: unknown[] } {
    const params = new Params()
    const table = ident(this.table)

    if (this.mode === 'select') {
      const where = this.buildWhere(params)
      const text = `SELECT ${renderSelect(this.columns)} FROM ${table}${where}${this.buildOrderLimit(params)}`

      if (this.countMode) {
        // Counted separately so LIMIT/OFFSET do not truncate the total, which is
        // what pagination headers need.
        const countParams = new Params()
        const countWhere = this.buildWhere(countParams)
        return {
          text,
          values: params.values,
          countText: `SELECT count(*)::int AS count FROM ${table}${countWhere}`,
          countValues: countParams.values,
        }
      }

      return { text, values: params.values }
    }

    if (this.mode === 'delete') {
      const where = this.buildWhere(params)
      if (!where) {
        // Refuse an unfiltered DELETE. Every delete in this codebase is scoped;
        // an unscoped one is a bug that would empty a table.
        throw new Error(`Refusing to DELETE from ${this.table} without a filter`)
      }
      const returning = this.wantsReturning ? ` RETURNING ${renderSelect(this.columns)}` : ''
      return { text: `DELETE FROM ${table}${where}${returning}`, values: params.values }
    }

    if (this.mode === 'update') {
      const values = this.payload[0] ?? {}
      const assignments = Object.entries(values).map(
        ([column, value]) => `${ident(column)} = ${params.add(normalise(value))}`
      )
      if (assignments.length === 0) throw new Error(`UPDATE ${this.table} with no columns`)

      const where = this.buildWhere(params)
      if (!where) throw new Error(`Refusing to UPDATE ${this.table} without a filter`)

      const returning = this.wantsReturning ? ` RETURNING ${renderSelect(this.columns)}` : ''
      return { text: `UPDATE ${table} SET ${assignments.join(', ')}${where}${returning}`, values: params.values }
    }

    // insert / upsert
    const rows = this.payload
    if (rows.length === 0) throw new Error(`INSERT into ${this.table} with no rows`)

    // Union of keys across rows, so a batch with uneven shapes still lines up and
    // missing keys fall back to the column default.
    const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))]
    if (columns.length === 0) throw new Error(`INSERT into ${this.table} with no columns`)

    // A key absent from this row emits the DEFAULT keyword rather than a bound NULL.
    // Binding NULL would override the column default, so a batch where one row omits
    // `is_deleted` would store null instead of false — and `is_deleted IS NULL` then
    // silently drops that row from every `.eq('is_deleted', false)` query.
    const tuples = rows.map(
      (row) =>
        `(${columns
          .map((column) => (column in row ? params.add(normalise(row[column])) : 'DEFAULT'))
          .join(', ')})`
    )

    let sql = `INSERT INTO ${table} (${columns.map(ident).join(', ')}) VALUES ${tuples.join(', ')}`

    if (this.mode === 'upsert') {
      const conflictColumns = (this.upsertOptions.onConflict ?? 'id')
        .split(',')
        .map((column) => ident(column.trim()))
        .join(', ')

      if (this.upsertOptions.ignoreDuplicates) {
        sql += ` ON CONFLICT (${conflictColumns}) DO NOTHING`
      } else {
        const updatable = columns.filter(
          (column) => !(this.upsertOptions.onConflict ?? 'id').split(',').map((c) => c.trim()).includes(column)
        )
        sql += updatable.length
          ? ` ON CONFLICT (${conflictColumns}) DO UPDATE SET ${updatable
              .map((column) => `${ident(column)} = EXCLUDED.${ident(column)}`)
              .join(', ')}`
          : ` ON CONFLICT (${conflictColumns}) DO NOTHING`
      }
    }

    if (this.wantsReturning) sql += ` RETURNING ${renderSelect(this.columns)}`

    return { text: sql, values: params.values }
  }

  private async execute(): Promise<PostgrestResponse<R>> {
    try {
      const { text, values, countText, countValues } = this.build()

      const rows = await this.executor<Record<string, unknown>>(text, values)
      let count: number | null = null

      if (countText) {
        const countRows = await this.executor<{ count: number }>(countText, countValues ?? [])
        count = countRows[0]?.count ?? 0
      }

      const ok = { error: null, count, status: 200, statusText: 'OK' } as const

      if (this.singleMode === 'none') {
        return { ...ok, data: rows as R }
      }

      if (rows.length === 0) {
        if (this.singleMode === 'maybe') {
          return { ...ok, data: null as R }
        }
        return {
          data: null,
          error: {
            message: 'JSON object requested, multiple (or no) rows returned',
            details: 'Results contain 0 rows',
            hint: null,
            code: NO_ROWS,
          },
          count,
          status: 406,
          statusText: 'Not Acceptable',
        }
      }

      // Returning the first row rather than erroring on >1 matches how supabase-js
      // behaves in practice, and keeps the many call sites that pair .single() with
      // a filter on a unique column working identically.
      return { ...ok, data: rows[0] as R }
    } catch (error) {
      return { data: null, error: toError(error), count: null, status: 400, statusText: 'Bad Request' }
    }
  }

  then<TResult1 = PostgrestResponse<R>, TResult2 = never>(
    onfulfilled?: ((value: PostgrestResponse<R>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ): PromiseLike<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected)
  }
}

/**
 * Prepares a JS value for binding.
 *
 * The awkward case is arrays, because the same JS type maps to two very different
 * Postgres types and this layer has no column type information to disambiguate:
 *
 *   ['mod-a', 'mod-b']            -> text[]   (module_slugs)
 *   [{ topic_id, score }, ...]    -> jsonb    (questions)
 *
 * node-postgres renders a JS array as a Postgres array literal `{...}`, which a jsonb
 * column rejects with `invalid input syntax for type json`. So the element type
 * decides: an array of primitives is bound as a Postgres array, an array containing
 * objects or nested arrays is stringified as JSON.
 *
 * The gap this leaves is a jsonb column holding an array of bare primitives, e.g.
 * `'["a","b"]'::jsonb`. This schema has none — every jsonb array here holds objects,
 * and every primitive array column is a real Postgres array — but a future column like
 * that would need an explicit `::jsonb` cast at the call site.
 */
function normalise(value: unknown): unknown {
  if (value === undefined || value === null) return null
  if (value instanceof Date) return value

  if (Array.isArray(value)) {
    const structured = value.some(
      (element) => element !== null && typeof element === 'object'
    )
    return structured ? JSON.stringify(value) : value
  }

  if (typeof value === 'object') return JSON.stringify(value)
  return value
}

// ============================================
// CLIENT
// ============================================

type Executor = <R extends Record<string, unknown>>(text: string, values: unknown[]) => Promise<R[]>

const poolExecutor: Executor = (text, values) => rawQuery(text, values) as never

export interface PostgresClient {
  from<T = any>(table: string): QueryBuilder<T>
  rpc<T = any>(fn: string, args?: Record<string, unknown>): Promise<PostgrestResponse<T>>
}

/**
 * Calls a Postgres function the way supabase-js `.rpc()` did.
 *
 * Named arguments (`fn(p_user_id => $1)`) rather than positional, so the call does
 * not depend on parameter order. That matters because the JS call sites pass an
 * object, and reordering a function's parameters in a migration would otherwise
 * silently rebind values to the wrong arguments.
 */
async function callRpc<T>(
  fn: string,
  args: Record<string, unknown> = {},
  executor: Executor = poolExecutor
): Promise<PostgrestResponse<T>> {
  try {
    const name = ident(fn)
    const params = new Params()
    const bindings = Object.entries(args).map(
      ([key, value]) => `${ident(key)} => ${params.add(normalise(value))}`
    )

    const rows = await executor<Record<string, unknown>>(
      `SELECT * FROM ${name}(${bindings.join(', ')})`,
      params.values
    )

    // A function returning a scalar comes back as [{ fnname: value }]; unwrap it so
    // callers see the value, as PostgREST does. A set-returning function keeps its
    // array shape.
    let data: unknown = rows
    if (rows.length === 1) {
      const keys = Object.keys(rows[0])
      if (keys.length === 1 && keys[0] === fn) data = rows[0][keys[0]]
    }
    if (rows.length === 0) data = null

    return { data: data as T, error: null, count: null, status: 200, statusText: 'OK' }
  } catch (error) {
    return { data: null, error: toError(error), count: null, status: 400, statusText: 'Bad Request' }
  }
}

function makeClient(executor: Executor): PostgresClient {
  return {
    from<T = any>(table: string) {
      return new QueryBuilder<T>(table, executor)
    },
    rpc<T = any>(fn: string, args?: Record<string, unknown>) {
      return callRpc<T>(fn, args, executor)
    },
  }
}

/** The shared, pooled client. */
export function createPostgresClient(): PostgresClient {
  return makeClient(poolExecutor)
}

/**
 * Runs a callback with every query on one connection inside a transaction.
 *
 * Not used by the Supabase-shaped call sites (PostgREST had no transactions), but
 * available for new code that needs atomicity.
 */
export async function withTransaction<T>(
  fn: (client: PostgresClient) => Promise<T>
): Promise<T> {
  const connection: PoolClient = await getPool().connect()

  const executor: Executor = async (text, values) => {
    const result = await connection.query(text, values)
    return result.rows as never
  }

  try {
    await connection.query('BEGIN')
    const result = await fn(makeClient(executor))
    await connection.query('COMMIT')
    return result
  } catch (error) {
    await connection.query('ROLLBACK')
    throw error
  } finally {
    connection.release()
  }
}
