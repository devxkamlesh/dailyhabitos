/**
 * Circuit Breaker Pattern Implementation
 * Prevents cascading failures by failing fast when a service is unhealthy
 * 
 * RELIABILITY FIX: Implements graceful degradation for partial outages
 */

export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN'

export interface CircuitBreakerOptions {
  /** Number of failures before opening circuit */
  failureThreshold?: number
  /** Time in ms before attempting to close circuit */
  resetTimeout?: number
  /** Number of successful calls needed to close circuit from half-open */
  successThreshold?: number
  /** Optional name for logging */
  name?: string
}

interface CircuitStats {
  failures: number
  successes: number
  lastFailure: number | null
  state: CircuitState
}

const DEFAULT_OPTIONS: Required<Omit<CircuitBreakerOptions, 'name'>> = {
  failureThreshold: 5,
  resetTimeout: 30000, // 30 seconds
  successThreshold: 2,
}

// Store circuit states globally (per service)
const circuits = new Map<string, CircuitStats>()

/**
 * Get or create circuit stats for a service
 */
function getCircuit(name: string): CircuitStats {
  if (!circuits.has(name)) {
    circuits.set(name, {
      failures: 0,
      successes: 0,
      lastFailure: null,
      state: 'CLOSED',
    })
  }
  return circuits.get(name)!
}

/**
 * Check if circuit should transition from OPEN to HALF_OPEN
 */
function shouldAttemptReset(circuit: CircuitStats, resetTimeout: number): boolean {
  if (circuit.state !== 'OPEN') return false
  if (!circuit.lastFailure) return true
  return Date.now() - circuit.lastFailure >= resetTimeout
}

/**
 * Execute a function with circuit breaker protection
 */
export async function withCircuitBreaker<T>(
  name: string,
  fn: () => Promise<T>,
  options?: CircuitBreakerOptions
): Promise<{ success: true; data: T } | { success: false; error: Error; circuitOpen: boolean }> {
  const opts = { ...DEFAULT_OPTIONS, ...options }
  const circuit = getCircuit(name)

  // Check if circuit is open
  if (circuit.state === 'OPEN') {
    if (shouldAttemptReset(circuit, opts.resetTimeout)) {
      circuit.state = 'HALF_OPEN'
      circuit.successes = 0
      console.log(`[CircuitBreaker:${name}] Transitioning to HALF_OPEN`)
    } else {
      console.warn(`[CircuitBreaker:${name}] Circuit OPEN, failing fast`)
      return {
        success: false,
        error: new Error(`Service ${name} is unavailable (circuit open)`),
        circuitOpen: true,
      }
    }
  }

  try {
    const result = await fn()

    // Success - update circuit state
    if (circuit.state === 'HALF_OPEN') {
      circuit.successes++
      if (circuit.successes >= opts.successThreshold) {
        circuit.state = 'CLOSED'
        circuit.failures = 0
        console.log(`[CircuitBreaker:${name}] Circuit CLOSED after ${circuit.successes} successes`)
      }
    } else {
      // Reset failure count on success in CLOSED state
      circuit.failures = 0
    }

    return { success: true, data: result }
  } catch (error) {
    // Failure - update circuit state
    circuit.failures++
    circuit.lastFailure = Date.now()

    if (circuit.state === 'HALF_OPEN') {
      // Any failure in half-open immediately opens circuit
      circuit.state = 'OPEN'
      console.warn(`[CircuitBreaker:${name}] Circuit OPEN after failure in HALF_OPEN`)
    } else if (circuit.failures >= opts.failureThreshold) {
      circuit.state = 'OPEN'
      console.warn(`[CircuitBreaker:${name}] Circuit OPEN after ${circuit.failures} failures`)
    }

    return {
      success: false,
      error: error instanceof Error ? error : new Error(String(error)),
      circuitOpen: false,
    }
  }
}

/**
 * Get current circuit state for monitoring
 */
export function getCircuitState(name: string): CircuitStats & { name: string } {
  return { name, ...getCircuit(name) }
}

/**
 * Get all circuit states for monitoring
 */
export function getAllCircuitStates(): Array<CircuitStats & { name: string }> {
  return Array.from(circuits.entries()).map(([name, stats]) => ({
    name,
    ...stats,
  }))
}

/**
 * Reset a circuit (for testing or manual intervention)
 */
export function resetCircuit(name: string): void {
  circuits.set(name, {
    failures: 0,
    successes: 0,
    lastFailure: null,
    state: 'CLOSED',
  })
  console.log(`[CircuitBreaker:${name}] Circuit manually reset`)
}

/**
 * Decorator-style wrapper for service methods
 */
export function createCircuitBreakerWrapper(
  serviceName: string,
  options?: CircuitBreakerOptions
) {
  return async function <T>(
    methodName: string,
    fn: () => Promise<T>,
    fallback?: T
  ): Promise<T> {
    const result = await withCircuitBreaker(
      `${serviceName}.${methodName}`,
      fn,
      options
    )

    if (result.success) {
      return result.data
    }

    // If circuit is open and we have a fallback, use it
    if (result.circuitOpen && fallback !== undefined) {
      console.warn(`[CircuitBreaker:${serviceName}.${methodName}] Using fallback value`)
      return fallback
    }

    throw result.error
  }
}
