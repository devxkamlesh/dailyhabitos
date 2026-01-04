/**
 * Safe Async Utilities
 * Provides utilities for handling async operations safely
 * 
 * SECURITY FIX: Prevents unhandled promise rejections
 */

/**
 * Result type for safe async operations
 */
export type SafeResult<T, E = Error> = 
  | { success: true; data: T; error: null }
  | { success: false; data: null; error: E }

/**
 * Wrap an async function to catch and handle errors
 * Returns a SafeResult instead of throwing
 */
export async function safeAsync<T>(
  fn: () => Promise<T>,
  errorMessage?: string
): Promise<SafeResult<T>> {
  try {
    const data = await fn()
    return { success: true, data, error: null }
  } catch (error) {
    const message = errorMessage || 'Operation failed'
    console.error(message, error)
    return { 
      success: false, 
      data: null, 
      error: error instanceof Error ? error : new Error(String(error))
    }
  }
}

/**
 * Safe Promise.all that doesn't throw on individual failures
 * Returns results for all promises, with errors captured
 */
export async function safePromiseAll<T>(
  promises: Promise<T>[],
  options?: { 
    continueOnError?: boolean
    errorMessage?: string 
  }
): Promise<SafeResult<T>[]> {
  const { continueOnError = true, errorMessage } = options || {}
  
  if (continueOnError) {
    // Use Promise.allSettled to capture all results
    const results = await Promise.allSettled(promises)
    
    return results.map((result, index) => {
      if (result.status === 'fulfilled') {
        return { success: true as const, data: result.value, error: null }
      } else {
        const error = result.reason instanceof Error 
          ? result.reason 
          : new Error(String(result.reason))
        console.error(`${errorMessage || 'Promise'} [${index}] failed:`, error)
        return { success: false as const, data: null, error }
      }
    })
  } else {
    // Use Promise.all but wrap in try-catch
    try {
      const results = await Promise.all(promises)
      return results.map(data => ({ success: true as const, data, error: null }))
    } catch (error) {
      console.error(errorMessage || 'Promise.all failed:', error)
      // Return error for all promises since we don't know which failed
      return promises.map(() => ({ 
        success: false as const, 
        data: null, 
        error: error instanceof Error ? error : new Error(String(error))
      }))
    }
  }
}

/**
 * Execute an async function with timeout
 * Prevents hanging operations
 */
export async function withTimeout<T>(
  fn: () => Promise<T>,
  timeoutMs: number,
  timeoutMessage?: string
): Promise<SafeResult<T>> {
  const timeoutPromise = new Promise<never>((_, reject) => {
    setTimeout(() => {
      reject(new Error(timeoutMessage || `Operation timed out after ${timeoutMs}ms`))
    }, timeoutMs)
  })

  try {
    const data = await Promise.race([fn(), timeoutPromise])
    return { success: true, data, error: null }
  } catch (error) {
    return { 
      success: false, 
      data: null, 
      error: error instanceof Error ? error : new Error(String(error))
    }
  }
}

/**
 * Retry an async function with exponential backoff
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options?: {
    maxRetries?: number
    initialDelayMs?: number
    maxDelayMs?: number
    backoffMultiplier?: number
    shouldRetry?: (error: Error, attempt: number) => boolean
  }
): Promise<SafeResult<T>> {
  const {
    maxRetries = 3,
    initialDelayMs = 1000,
    maxDelayMs = 10000,
    backoffMultiplier = 2,
    shouldRetry = () => true,
  } = options || {}

  let lastError: Error | null = null
  let delay = initialDelayMs

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const data = await fn()
      return { success: true, data, error: null }
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))
      
      if (attempt === maxRetries || !shouldRetry(lastError, attempt)) {
        break
      }

      console.warn(`Attempt ${attempt} failed, retrying in ${delay}ms...`, lastError.message)
      await new Promise(resolve => setTimeout(resolve, delay))
      delay = Math.min(delay * backoffMultiplier, maxDelayMs)
    }
  }

  return { 
    success: false, 
    data: null, 
    error: lastError || new Error('All retries failed')
  }
}

/**
 * Execute multiple async operations in sequence, stopping on first error
 */
export async function safeSequence<T>(
  fns: (() => Promise<T>)[],
  options?: { stopOnError?: boolean }
): Promise<SafeResult<T>[]> {
  const { stopOnError = true } = options || {}
  const results: SafeResult<T>[] = []

  for (const fn of fns) {
    const result = await safeAsync(fn)
    results.push(result)
    
    if (!result.success && stopOnError) {
      break
    }
  }

  return results
}

/**
 * Debounce an async function
 * Useful for preventing rapid repeated calls
 */
export function debounceAsync<T extends (...args: Parameters<T>) => Promise<ReturnType<T>>>(
  fn: T,
  delayMs: number
): (...args: Parameters<T>) => Promise<ReturnType<T> | undefined> {
  let timeoutId: NodeJS.Timeout | null = null
  let pendingPromise: Promise<ReturnType<T>> | null = null

  return async (...args: Parameters<T>): Promise<ReturnType<T> | undefined> => {
    if (timeoutId) {
      clearTimeout(timeoutId)
    }

    return new Promise((resolve) => {
      timeoutId = setTimeout(async () => {
        try {
          pendingPromise = fn(...args)
          const result = await pendingPromise
          resolve(result)
        } catch (error) {
          console.error('Debounced function error:', error)
          resolve(undefined)
        } finally {
          pendingPromise = null
        }
      }, delayMs)
    })
  }
}
