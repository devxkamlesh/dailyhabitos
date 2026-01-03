/**
 * API Route Logging Wrapper
 * Automatically logs API requests to api_logs table
 */

import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient, createClient } from '@/lib/supabase/server'

type ApiHandler = (
  request: NextRequest,
  context?: { params?: Promise<Record<string, string>> }
) => Promise<NextResponse>

interface LogData {
  method: string
  path: string
  status_code: number
  response_time: number
  user_id?: string | null
  ip_address?: string | null
  user_agent?: string | null
  error_message?: string | null
  query_params?: Record<string, string> | null
}

function getClientIp(request: NextRequest): string | null {
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) return forwardedFor.split(',')[0].trim()
  
  const realIp = request.headers.get('x-real-ip')
  if (realIp) return realIp
  
  const cfConnectingIp = request.headers.get('cf-connecting-ip')
  if (cfConnectingIp) return cfConnectingIp

  return '127.0.0.1'
}

async function saveLog(log: LogData) {
  // Skip logging for api-logs endpoint to prevent recursion
  if (log.path.includes('/api/admin/api-logs')) return
  if (log.path.includes('/api/heartbeat')) return
  
  try {
    const supabase = createServiceClient()
    await supabase.from('api_logs').insert(log)
  } catch (err) {
    // Silent fail - don't break the app if logging fails
    console.error('Failed to save API log:', err)
  }
}

/**
 * Wrap an API handler with automatic logging
 */
export function withLogging(handler: ApiHandler): ApiHandler {
  return async (request: NextRequest, context?: { params?: Promise<Record<string, string>> }) => {
    const startTime = Date.now()
    const path = request.nextUrl.pathname
    const method = request.method
    const userAgent = request.headers.get('user-agent')
    const ipAddress = getClientIp(request)
    
    // Get query params
    const queryParams: Record<string, string> = {}
    request.nextUrl.searchParams.forEach((value, key) => {
      queryParams[key] = value
    })

    // Try to get user ID from auth
    let userId: string | null = null
    try {
      const supabase = await createClient()
      const { data: { user } } = await supabase.auth.getUser()
      userId = user?.id || null
    } catch {
      // Auth check failed, continue without user ID
    }

    let response: NextResponse
    let statusCode = 200
    let errorMessage: string | null = null

    try {
      response = await handler(request, context)
      statusCode = response.status

      // Try to extract error from response
      try {
        const clonedResponse = response.clone()
        const body = await clonedResponse.json()
        if (body.error && statusCode >= 400) errorMessage = body.error
      } catch {
        // Response might not be JSON
      }
    } catch (error) {
      statusCode = 500
      errorMessage = error instanceof Error ? error.message : 'Unknown error'
      response = NextResponse.json({ success: false, error: errorMessage }, { status: 500 })
    }

    const responseTime = Date.now() - startTime

    // Log asynchronously (don't wait)
    saveLog({
      method,
      path,
      status_code: statusCode,
      response_time: responseTime,
      user_id: userId,
      ip_address: ipAddress,
      user_agent: userAgent,
      error_message: errorMessage,
      query_params: Object.keys(queryParams).length > 0 ? queryParams : null,
    })

    return response
  }
}

/**
 * Log an API request manually (for routes that can't use the wrapper)
 */
export async function logApiRequest(data: {
  method: string
  path: string
  status_code: number
  response_time: number
  user_id?: string | null
  ip_address?: string | null
  user_agent?: string | null
  error_message?: string | null
}) {
  await saveLog(data)
}
