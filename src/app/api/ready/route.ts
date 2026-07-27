/**
 * Readiness Check Endpoint
 * GET /api/ready
 * 
 * Returns detailed readiness status of the application
 * Checks all critical dependencies and configurations
 * 
 * Used by:
 * - Kubernetes readiness probes
 * - Load balancers
 * - Deployment systems
 * 
 * Response:
 * - 200: Service is ready to accept traffic
 * - 503: Service is not ready (still starting up or dependencies unavailable)
 */

export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { getServiceClient } from '@/lib/db/server'
import { APP_VERSION } from '@/lib/app-version'

interface ReadinessCheck {
  ready: boolean
  timestamp: string
  version: string
  environment: string
  checks: {
    database: {
      status: 'ready' | 'not_ready'
      latency?: number
      error?: string
    }
    environment: {
      status: 'ready' | 'not_ready'
      missing?: string[]
    }
    services: {
      database: 'ready' | 'not_ready'
      razorpay: 'ready' | 'not_ready'
    }
  }
}

export async function GET() {
  const startTime = Date.now()
  
  const checks: ReadinessCheck['checks'] = {
    database: { status: 'not_ready' },
    environment: { status: 'ready' },
    services: {
      database: 'not_ready',
      razorpay: 'ready',
    },
  }

  let ready = true

  try {
    // 1. Check database connectivity and latency
    const dbStart = Date.now()
    const supabase = getServiceClient()

    const { error: dbError } = await supabase
      .from('user')
      .select('id')
      .limit(1)
      .single()

    const dbLatency = Date.now() - dbStart

    if (dbError && dbError.code !== 'PGRST116') {
      checks.database = {
        status: 'not_ready',
        error: dbError.message,
      }
      checks.services.database = 'not_ready'
      ready = false
    } else {
      checks.database = {
        status: 'ready',
        latency: dbLatency,
      }
      checks.services.database = 'ready'
    }

    // 2. Check critical environment variables
    const criticalVars = [
      'DATABASE_URL',
      'RAZORPAY_KEY_ID',
      'RAZORPAY_KEY_SECRET',
      'RAZORPAY_WEBHOOK_SECRET',
    ]

    const missingVars = criticalVars.filter((v) => !process.env[v])
    
    if (missingVars.length > 0) {
      checks.environment = {
        status: 'not_ready',
        missing: missingVars,
      }
      ready = false
    }

    // 3. Check Razorpay configuration
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      checks.services.razorpay = 'not_ready'
      ready = false
    }

    // 4. Check recommended environment variables (warnings, not blockers)
    const recommendedVars = [
      'TWO_FACTOR_ENCRYPTION_KEY',
      'NEXT_PUBLIC_SENTRY_DSN',
      'CRON_SECRET',
    ]

    const missingRecommended = recommendedVars.filter((v) => !process.env[v])
    
    // Log warnings but don't mark as not ready
    if (missingRecommended.length > 0 && process.env.NODE_ENV === 'production') {
      console.warn('Missing recommended environment variables:', missingRecommended)
    }

    const response: ReadinessCheck = {
      ready,
      timestamp: new Date().toISOString(),
      version: APP_VERSION,
      environment: process.env.NODE_ENV || 'development',
      checks,
    }

    const statusCode = ready ? 200 : 503
    const totalLatency = Date.now() - startTime

    return NextResponse.json(
      {
        ...response,
        totalLatency,
      },
      { 
        status: statusCode,
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
        },
      }
    )
  } catch (error) {
    console.error('Readiness check error:', error)

    return NextResponse.json(
      {
        ready: false,
        timestamp: new Date().toISOString(),
        version: APP_VERSION,
        environment: process.env.NODE_ENV || 'development',
        checks,
        error: error instanceof Error ? error.message : 'Readiness check failed',
        totalLatency: Date.now() - startTime,
      },
      { 
        status: 503,
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
        },
      }
    )
  }
}
