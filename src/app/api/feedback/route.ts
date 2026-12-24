/**
 * Feedback API Routes
 * POST /api/feedback - Submit feedback
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { validateAuth } from '@/lib/middleware/auth'
import { rateLimit } from '@/lib/middleware/rate-limit'
import { logger, generateRequestId } from '@/lib/middleware/logging'
import { createClient } from '@/lib/db/server'

const feedbackSchema = z.object({
  type: z.enum(['bug', 'feature', 'improvement', 'other']),
  title: z.string().min(1).max(200),
  description: z.string().min(10).max(5000),
  email: z.string().email().optional(),
})

export async function POST(req: NextRequest) {
  const requestId = generateRequestId()
  logger.request(req, requestId)

  try {
    // Auth check
    const authResult = await validateAuth(req)
    if (!authResult.success || !authResult.context) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Rate limit (stricter for feedback)
    const rateLimitResult = await rateLimit(req, 'sensitive')
    if (!rateLimitResult.allowed) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })
    }

    // Validate body
    const body = await req.json()
    const validation = feedbackSchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json({ error: 'Invalid request body', details: validation.error.errors }, { status: 400 })
    }

    const { type, title, description, email } = validation.data

    const supabase = await createClient()
    const { data, error } = await supabase
      .from('feedback')
      .insert({ user_id: authResult.context.userId, type, title, description, email, status: 'pending' })
      .select('id')
      .single()

    if (error) throw error

    return NextResponse.json({
      success: true,
      message: 'Feedback submitted successfully',
      id: data?.id,
    })
  } catch (error) {
    logger.error(`[${requestId}] Feedback API error`, error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

