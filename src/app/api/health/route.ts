/**
 * Health Check Endpoint
 * GET /api/health
 * 
 * Returns basic health status of the application
 * Used by monitoring systems and load balancers
 * 
 * Response:
 * - 200: Service is healthy
 * - 503: Service is unhealthy
 */

export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

interface HealthCheck {
  status: 'healthy' | 'unhealthy' | 'degraded'
  timestamp: string
  version: string
  checks: {
    database: 'up' | 'down'
    environment: 'ok' | 'missing_vars'
  }
  uptime: number
}

const startTime = Date.now()

export async function GET() {
  const checks: HealthCheck['checks'] = {
    database: 'down',
    environment: 'ok',
  }

  let status: HealthCheck['status'] = 'healthy'

  try {
    // Check database connectivity
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: { autoRefreshToken: false, persistSession: false },
      }
    )

    // Simple query to check database
    const { error } = await supabase
      .from('user')
      .select('count')
      .limit(1)
      .single()

    if (error && error.code !== 'PGRST116') {
      checks.database = 'down'
      status = 'unhealthy'
    } else {
      checks.database = 'up'
    }

    // Check critical environment variables
    const requiredVars = [
      'NEXT_PUBLIC_SUPABASE_URL',
      'NEXT_PUBLIC_SUPABASE_ANON_KEY',
      'SUPABASE_SERVICE_ROLE_KEY',
    ]

    const missingVars = requiredVars.filter((v) => !process.env[v])
    if (missingVars.length > 0) {
      checks.environment = 'missing_vars'
      status = 'degraded'
    }

    const response: HealthCheck = {
      status,
      timestamp: new Date().toISOString(),
      version: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || 'dev',
      checks,
      uptime: Math.floor((Date.now() - startTime) / 1000),
    }

    const statusCode = status === 'healthy' ? 200 : 503

    return NextResponse.json(response, { status: statusCode })
  } catch (error) {
    console.error('Health check error:', error)

    return NextResponse.json(
      {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        version: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || 'dev',
        checks,
        uptime: Math.floor((Date.now() - startTime) / 1000),
        error: 'Health check failed',
      } as HealthCheck & { error: string },
      { status: 503 }
    )
  }
}
