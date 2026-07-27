/**
 * Database Query Optimization Utilities
 *
 * Generic helpers written against the PostgREST-shaped client from @/lib/db/postgrest.
 * `ServerClient` (what getServiceClient() returns) satisfies `PostgresClient`, so the
 * call sites pass straight through.
 */

import type { PostgresClient } from '@/lib/db/postgrest'

// ============================================
// Query Batching
// ============================================

/**
 * Batch multiple queries into a single request
 * Reduces round trips to the database
 */
export async function batchQueries<T extends Record<string, any>>(
  queries: Record<keyof T, Promise<any>>
): Promise<T> {
  const keys = Object.keys(queries) as Array<keyof T>
  const promises = Object.values(queries)

  const results = await Promise.all(promises)

  return keys.reduce((acc, key, index) => {
    acc[key] = results[index]
    return acc
  }, {} as T)
}

// ============================================
// Query Caching
// ============================================

interface CacheEntry<T> {
  data: T
  timestamp: number
  ttl: number
}

class QueryCache {
  private cache = new Map<string, CacheEntry<any>>()
  private maxSize = 100

  set<T>(key: string, data: T, ttl: number = 60000) {
    // Enforce max cache size (LRU)
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value as string | undefined
      if (firstKey) {
        this.cache.delete(firstKey)
      }
    }

    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl,
    })
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key)

    if (!entry) return null

    // Check if expired
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key)
      return null
    }

    return entry.data as T
  }

  invalidate(key: string) {
    this.cache.delete(key)
  }

  invalidatePattern(pattern: RegExp) {
    for (const key of this.cache.keys()) {
      if (pattern.test(key)) {
        this.cache.delete(key)
      }
    }
  }

  clear() {
    this.cache.clear()
  }
}

export const queryCache = new QueryCache()

/**
 * Cached query wrapper
 */
export async function cachedQuery<T>(
  key: string,
  queryFn: () => Promise<T>,
  ttl: number = 60000
): Promise<T> {
  // Check cache first
  const cached = queryCache.get<T>(key)
  if (cached !== null) {
    return cached
  }

  // Execute query
  const result = await queryFn()

  // Cache result
  queryCache.set(key, result, ttl)

  return result
}

// ============================================
// Pagination Helpers
// ============================================

export interface PaginationOptions {
  page: number
  pageSize: number
}

export interface PaginatedResult<T> {
  data: T[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
    hasNextPage: boolean
    hasPreviousPage: boolean
  }
}

/**
 * Add pagination to a query
 */
export function paginateQuery<T>(
  query: any,
  options: PaginationOptions
): any {
  const { page, pageSize } = options
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  return query.range(from, to)
}

/**
 * Get total count for pagination
 */
export async function getPaginatedData<T>(
  supabase: PostgresClient,
  tableName: string,
  options: PaginationOptions,
  filters?: Record<string, any>
): Promise<PaginatedResult<T>> {
  const { page, pageSize } = options

  // Build query
  let query = supabase.from(tableName).select('*', { count: 'exact' })

  // Apply filters
  if (filters) {
    Object.entries(filters).forEach(([key, value]) => {
      query = query.eq(key, value)
    })
  }

  // Apply pagination
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1
  query = query.range(from, to)

  // Execute query
  const { data, error, count } = await query

  if (error) throw error

  const total = count || 0
  const totalPages = Math.ceil(total / pageSize)

  return {
    data: (data || []) as T[],
    pagination: {
      page,
      pageSize,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  }
}

// ============================================
// Query Optimization Patterns
// ============================================

/**
 * Select only needed columns (avoid SELECT *)
 */
export function selectColumns<T extends string>(columns: T[]): string {
  return columns.join(', ')
}

/**
 * Use indexes efficiently
 * Returns filter object optimized for indexed columns
 */
export function optimizeFilters(
  filters: Record<string, any>,
  indexedColumns: string[]
): Record<string, any> {
  // Sort filters to put indexed columns first
  const optimized: Record<string, any> = {}

  // Add indexed filters first
  indexedColumns.forEach((col) => {
    if (filters[col] !== undefined) {
      optimized[col] = filters[col]
    }
  })

  // Add remaining filters
  Object.entries(filters).forEach(([key, value]) => {
    if (!indexedColumns.includes(key)) {
      optimized[key] = value
    }
  })

  return optimized
}

/**
 * Batch insert/update operations
 */
export async function batchUpsert<T extends Record<string, any>>(
  supabase: PostgresClient,
  tableName: string,
  records: T[],
  batchSize: number = 100
): Promise<void> {
  // Split into batches
  const batches: T[][] = []
  for (let i = 0; i < records.length; i += batchSize) {
    batches.push(records.slice(i, i + batchSize))
  }

  // Execute batches in parallel
  await Promise.all(
    batches.map((batch) =>
      supabase.from(tableName).upsert(batch)
    )
  )
}

// ============================================
// N+1 Query Prevention
// ============================================

/**
 * Fetch related data in a single query
 * Prevents N+1 query problem
 */
export async function fetchWithRelations<T, R>(
  supabase: PostgresClient,
  mainTable: string,
  relatedTable: string,
  foreignKey: string,
  mainFilters?: Record<string, any>
): Promise<Array<T & { related: R[] }>> {
  // Fetch main records
  let mainQuery = supabase.from(mainTable).select('*')

  if (mainFilters) {
    Object.entries(mainFilters).forEach(([key, value]) => {
      mainQuery = mainQuery.eq(key, value)
    })
  }

  const { data: mainData, error: mainError } = await mainQuery

  if (mainError) throw mainError
  if (!mainData || mainData.length === 0) return []

  // Get all IDs
  const ids = mainData.map((record: any) => record.id)

  // Fetch all related records in one query
  const { data: relatedData, error: relatedError } = await supabase
    .from(relatedTable)
    .select('*')
    .in(foreignKey, ids)

  if (relatedError) throw relatedError

  // Group related records by foreign key
  const relatedMap = new Map<string, R[]>()
  ;(relatedData || []).forEach((record: any) => {
    const key = record[foreignKey]
    if (!relatedMap.has(key)) {
      relatedMap.set(key, [])
    }
    relatedMap.get(key)!.push(record as R)
  })

  // Combine main and related data
  return mainData.map((record: any) => ({
    ...record,
    related: relatedMap.get(record.id) || [],
  }))
}

// ============================================
// Query Performance Monitoring
// ============================================

interface QueryMetrics {
  query: string
  duration: number
  timestamp: number
  success: boolean
}

class QueryMonitor {
  private metrics: QueryMetrics[] = []
  private maxMetrics = 100

  async measure<T>(
    queryName: string,
    queryFn: () => Promise<T>
  ): Promise<T> {
    const start = performance.now()
    let success = true
    let result: T

    try {
      result = await queryFn()
    } catch (error) {
      success = false
      throw error
    } finally {
      const duration = performance.now() - start

      this.metrics.push({
        query: queryName,
        duration,
        timestamp: Date.now(),
        success,
      })

      // Keep only last N metrics
      if (this.metrics.length > this.maxMetrics) {
        this.metrics.shift()
      }

      // Log slow queries in development
      if (process.env.NODE_ENV === 'development' && duration > 1000) {
        console.warn(`Slow query detected: ${queryName} took ${duration.toFixed(2)}ms`)
      }
    }

    return result!
  }

  getMetrics(): QueryMetrics[] {
    return [...this.metrics]
  }

  getAverageDuration(queryName?: string): number {
    const filtered = queryName
      ? this.metrics.filter((m) => m.query === queryName)
      : this.metrics

    if (filtered.length === 0) return 0

    const total = filtered.reduce((sum, m) => sum + m.duration, 0)
    return total / filtered.length
  }

  clear() {
    this.metrics = []
  }
}

export const queryMonitor = new QueryMonitor()

/**
 * Monitored query wrapper
 */
export async function monitoredQuery<T>(
  queryName: string,
  queryFn: () => Promise<T>
): Promise<T> {
  return queryMonitor.measure(queryName, queryFn)
}

// ============================================
// Query Builder Helpers
// ============================================

/**
 * Build complex filters dynamically
 */
export function buildFilters(
  query: any,
  filters: Array<{
    column: string
    operator: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'like' | 'in'
    value: any
  }>
): any {
  let result = query

  filters.forEach(({ column, operator, value }) => {
    switch (operator) {
      case 'eq':
        result = result.eq(column, value)
        break
      case 'neq':
        result = result.neq(column, value)
        break
      case 'gt':
        result = result.gt(column, value)
        break
      case 'gte':
        result = result.gte(column, value)
        break
      case 'lt':
        result = result.lt(column, value)
        break
      case 'lte':
        result = result.lte(column, value)
        break
      case 'like':
        result = result.like(column, value)
        break
      case 'in':
        result = result.in(column, value)
        break
    }
  })

  return result
}
