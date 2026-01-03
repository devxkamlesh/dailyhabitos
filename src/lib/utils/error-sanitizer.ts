/**
 * Error Sanitizer Utility
 * Prevents information disclosure through error messages
 * 
 * SECURITY FIX: Sanitizes error messages before sending to clients
 */

// Patterns that indicate sensitive information
const SENSITIVE_PATTERNS = [
  /password/i,
  /secret/i,
  /key/i,
  /token/i,
  /credential/i,
  /auth/i,
  /database/i,
  /connection/i,
  /supabase/i,
  /postgres/i,
  /sql/i,
  /query/i,
  /column/i,
  /table/i,
  /schema/i,
  /constraint/i,
  /foreign key/i,
  /primary key/i,
  /duplicate/i,
  /violation/i,
  /permission/i,
  /denied/i,
  /internal/i,
  /stack/i,
  /trace/i,
  /file/i,
  /path/i,
  /\.ts/i,
  /\.js/i,
  /node_modules/i,
  /at\s+\w+\s+\(/i, // Stack trace pattern
]

// Safe error messages for common error types
const SAFE_ERROR_MESSAGES: Record<string, string> = {
  'PGRST116': 'Resource not found',
  '23505': 'This record already exists',
  '23503': 'Related record not found',
  '23502': 'Required field is missing',
  '42501': 'Permission denied',
  '42P01': 'Resource not found',
  '22P02': 'Invalid input format',
  'ECONNREFUSED': 'Service temporarily unavailable',
  'ETIMEDOUT': 'Request timed out',
  'ENOTFOUND': 'Service temporarily unavailable',
}

/**
 * Check if an error message contains sensitive information
 */
function containsSensitiveInfo(message: string): boolean {
  return SENSITIVE_PATTERNS.some(pattern => pattern.test(message))
}

/**
 * Get a safe error message based on error code
 */
function getSafeMessageByCode(error: unknown): string | null {
  if (error && typeof error === 'object') {
    const code = (error as Record<string, unknown>).code
    if (typeof code === 'string' && SAFE_ERROR_MESSAGES[code]) {
      return SAFE_ERROR_MESSAGES[code]
    }
  }
  return null
}

/**
 * Sanitize an error for client response
 * Returns a safe error message that doesn't leak sensitive information
 */
export function sanitizeError(error: unknown, fallbackMessage = 'An error occurred'): string {
  // Check for known error codes first
  const safeByCode = getSafeMessageByCode(error)
  if (safeByCode) {
    return safeByCode
  }

  // Get the error message
  let message: string
  if (error instanceof Error) {
    message = error.message
  } else if (typeof error === 'string') {
    message = error
  } else if (error && typeof error === 'object' && 'message' in error) {
    message = String((error as Record<string, unknown>).message)
  } else {
    return fallbackMessage
  }

  // Check for sensitive information
  if (containsSensitiveInfo(message)) {
    console.warn('Sanitized sensitive error message:', message)
    return fallbackMessage
  }

  // Truncate very long messages
  if (message.length > 200) {
    return message.slice(0, 200) + '...'
  }

  return message
}

/**
 * Sanitize error for admin responses (less restrictive)
 * Still removes stack traces and file paths but keeps more detail
 */
export function sanitizeErrorForAdmin(error: unknown, fallbackMessage = 'An error occurred'): string {
  let message: string
  if (error instanceof Error) {
    message = error.message
  } else if (typeof error === 'string') {
    message = error
  } else if (error && typeof error === 'object' && 'message' in error) {
    message = String((error as Record<string, unknown>).message)
  } else {
    return fallbackMessage
  }

  // Remove stack traces
  message = message.replace(/at\s+\w+\s+\([^)]+\)/g, '')
  
  // Remove file paths
  message = message.replace(/\/[^\s]+\.(ts|js|tsx|jsx)/g, '[file]')
  
  // Remove node_modules paths
  message = message.replace(/node_modules\/[^\s]+/g, '[module]')

  // Truncate very long messages
  if (message.length > 500) {
    return message.slice(0, 500) + '...'
  }

  return message.trim()
}

/**
 * Create a safe error response object
 */
export function createSafeErrorResponse(
  error: unknown,
  options?: {
    fallbackMessage?: string
    isAdmin?: boolean
    includeCode?: boolean
  }
): { error: string; code?: string } {
  const { fallbackMessage = 'An error occurred', isAdmin = false, includeCode = false } = options || {}
  
  const sanitizedMessage = isAdmin 
    ? sanitizeErrorForAdmin(error, fallbackMessage)
    : sanitizeError(error, fallbackMessage)

  const response: { error: string; code?: string } = {
    error: sanitizedMessage,
  }

  // Optionally include error code for debugging
  if (includeCode && error && typeof error === 'object' && 'code' in error) {
    response.code = String((error as Record<string, unknown>).code)
  }

  return response
}
