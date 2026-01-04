/**
 * Logging Middleware
 * Following HABITOS_MASTER_ARCHITECTURE.md - Section 11.2 Error Handling
 *
 * - No silent failures
 * - Meaningful messages
 * - Audit trail
 * - Persists to api_logs table for admin dashboard
 */

import { NextRequest } from 'next/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export interface LogEntry {
  timestamp: string
  level: LogLevel
  message: string
  context?: Record<string, unknown>
  requestId?: string
  userId?: string
  path?: string
  method?: string
  duration?: number
  statusCode?: number
  error?: {
    name: string
    message: string
    stack?: string
  }
}

// Simple in-memory log buffer (use proper logging service in production)
const logBuffer: LogEntry[] = []
const MAX_BUFFER_SIZE = 1000

// Pending API logs to batch insert
interface PendingApiLog {
  requestId: string
  method: string
  path: string
  userId?: string
  userAgent?: string | null
  ipAddress?: string | null
  startTime: number
}

const pendingLogs = new Map<string, PendingApiLog>()

/**
 * Get Supabase service client for logging
 */
function getServiceClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) return null

  return createSupabaseClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

/**
 * Get client IP from request
 */
function getClientIp(request: NextRequest): string | null {
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) return forwardedFor.split(',')[0].trim()
  
  const realIp = request.headers.get('x-real-ip')
  if (realIp) return realIp
  
  const cfConnectingIp = request.headers.get('cf-connecting-ip')
  if (cfConnectingIp) return cfConnectingIp

  // For local development
  return '127.0.0.1'
}

/**
 * Save API log to database
 */
async function saveApiLogToDb(log: {
  method: string
  path: string
  status_code: number
  response_time: number
  user_id?: string | null
  ip_address?: string | null
  user_agent?: string | null
  error_message?: string | null
}) {
  // Skip logging for api-logs endpoint
  if (log.path.includes('/api/admin/api-logs')) return

  const supabase = getServiceClient()
  if (!supabase) return

  try {
    await supabase.from('api_logs').insert(log)
  } catch (err) {
    // Silent fail - don't break the app if logging fails
    console.error('Failed to save API log:', err)
  }
}

/**
 * Generate a unique request ID
 */
export function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

/**
 * Create a log entry
 */
function createLogEntry(
  level: LogLevel,
  message: string,
  context?: Record<string, unknown>
): LogEntry {
  return {
    timestamp: new Date().toISOString(),
    level,
    message,
    context,
  }
}

/**
 * Add log entry to buffer
 */
function addToBuffer(entry: LogEntry): void {
  logBuffer.push(entry)
  if (logBuffer.length > MAX_BUFFER_SIZE) {
    logBuffer.shift()
  }
}

/**
 * Log to console with formatting
 */
function logToConsole(entry: LogEntry): void {
  const prefix = `[${entry.timestamp}] [${entry.level.toUpperCase()}]`
  const requestInfo = entry.requestId ? ` [${entry.requestId}]` : ''
  const userInfo = entry.userId ? ` [user:${entry.userId}]` : ''

  const message = `${prefix}${requestInfo}${userInfo} ${entry.message}`

  switch (entry.level) {
    case 'debug':
      console.debug(message, entry.context || '')
      break
    case 'info':
      console.info(message, entry.context || '')
      break
    case 'warn':
      console.warn(message, entry.context || '')
      break
    case 'error':
      console.error(message, entry.context || '', entry.error || '')
      break
  }
}

/**
 * Logger instance
 */
export const logger = {
  debug(message: string, context?: Record<string, unknown>): void {
    if (process.env.NODE_ENV === 'development') {
      const entry = createLogEntry('debug', message, context)
      logToConsole(entry)
      addToBuffer(entry)
    }
  },

  info(message: string, context?: Record<string, unknown>): void {
    const entry = createLogEntry('info', message, context)
    logToConsole(entry)
    addToBuffer(entry)
  },

  warn(message: string, context?: Record<string, unknown>): void {
    const entry = createLogEntry('warn', message, context)
    logToConsole(entry)
    addToBuffer(entry)
  },

  error(
    message: string,
    error?: Error | unknown,
    context?: Record<string, unknown>
  ): void {
    const entry = createLogEntry('error', message, context)

    if (error instanceof Error) {
      entry.error = {
        name: error.name,
        message: error.message,
        stack: error.stack,
      }
    }

    logToConsole(entry)
    addToBuffer(entry)
  },

  /**
   * Log API request
   */
  request(
    request: NextRequest,
    requestId: string,
    userId?: string
  ): void {
    const entry = createLogEntry('info', 'API Request', {
      path: request.nextUrl.pathname,
      method: request.method,
      userAgent: request.headers.get('user-agent'),
    })
    entry.requestId = requestId
    entry.userId = userId
    entry.path = request.nextUrl.pathname
    entry.method = request.method

    logToConsole(entry)
    addToBuffer(entry)

    // Store pending log for later completion
    pendingLogs.set(requestId, {
      requestId,
      method: request.method,
      path: request.nextUrl.pathname,
      userId,
      userAgent: request.headers.get('user-agent'),
      ipAddress: getClientIp(request),
      startTime: Date.now(),
    })
  },

  /**
   * Log API response
   */
  response(
    requestId: string,
    statusCode: number,
    duration: number,
    userId?: string,
    errorMessage?: string
  ): void {
    const entry = createLogEntry('info', 'API Response', {
      statusCode,
      duration: `${duration}ms`,
    })
    entry.requestId = requestId
    entry.userId = userId
    entry.statusCode = statusCode
    entry.duration = duration

    logToConsole(entry)
    addToBuffer(entry)

    // Complete the pending log and save to database
    const pending = pendingLogs.get(requestId)
    if (pending) {
      pendingLogs.delete(requestId)
      
      // Save to database asynchronously
      saveApiLogToDb({
        method: pending.method,
        path: pending.path,
        status_code: statusCode,
        response_time: duration,
        user_id: pending.userId || userId || null,
        ip_address: pending.ipAddress,
        user_agent: pending.userAgent,
        error_message: statusCode >= 400 ? errorMessage || `HTTP ${statusCode}` : null,
      }).catch(() => {})
    }
  },

  /**
   * Log authentication event
   */
  auth(
    event: 'login' | 'logout' | 'signup' | 'password_reset' | 'token_refresh',
    userId: string,
    success: boolean,
    context?: Record<string, unknown>
  ): void {
    const entry = createLogEntry(
      success ? 'info' : 'warn',
      `Auth event: ${event}`,
      { success, ...context }
    )
    entry.userId = userId

    logToConsole(entry)
    addToBuffer(entry)
    
    // SECURITY FIX: Persist auth events to database for audit trail
    if (!success || event === 'login' || event === 'signup') {
      this.persistSecurityEvent('auth', event, userId, success, context)
    }
  },

  /**
   * Log security event
   * SECURITY FIX: Enhanced with specific event types and persistence
   */
  security(
    event: string,
    context: Record<string, unknown>,
    userId?: string
  ): void {
    const entry = createLogEntry('warn', `Security event: ${event}`, context)
    entry.userId = userId

    logToConsole(entry)
    addToBuffer(entry)
    
    // Persist all security events
    this.persistSecurityEvent('security', event, userId, false, context)
  },

  /**
   * SECURITY FIX: Log specific security events with severity
   */
  securityEvent(
    type: 'rate_limit' | 'auth_failure' | 'permission_denied' | 'suspicious_activity' | 'data_access' | 'admin_action' | 'payment' | 'account_change',
    details: {
      action: string
      userId?: string
      targetUserId?: string
      ipAddress?: string
      userAgent?: string
      severity?: 'low' | 'medium' | 'high' | 'critical'
      metadata?: Record<string, unknown>
    }
  ): void {
    const severity = details.severity || 'medium'
    const level = severity === 'critical' || severity === 'high' ? 'error' : 'warn'
    
    const entry = createLogEntry(level, `Security: ${type} - ${details.action}`, {
      type,
      severity,
      ...details,
    })
    entry.userId = details.userId

    logToConsole(entry)
    addToBuffer(entry)
    
    // Persist to database
    this.persistSecurityEvent(type, details.action, details.userId, false, {
      severity,
      targetUserId: details.targetUserId,
      ipAddress: details.ipAddress,
      userAgent: details.userAgent,
      ...details.metadata,
    })
  },

  /**
   * SECURITY FIX: Persist security events to database for audit trail
   */
  async persistSecurityEvent(
    type: string,
    action: string,
    userId?: string,
    success?: boolean,
    metadata?: Record<string, unknown>
  ): Promise<void> {
    const supabase = getServiceClient()
    if (!supabase) return

    try {
      await supabase.from('security_audit_log').insert({
        event_type: type,
        action,
        user_id: userId || null,
        success: success ?? null,
        metadata: metadata || {},
        created_at: new Date().toISOString(),
      })
    } catch (err) {
      // Silent fail - don't break the app if logging fails
      // But log to console for debugging
      console.error('Failed to persist security event:', err)
    }
  },

  /**
   * Get recent logs (for admin dashboard)
   */
  getRecentLogs(count: number = 100): LogEntry[] {
    return logBuffer.slice(-count)
  },
}