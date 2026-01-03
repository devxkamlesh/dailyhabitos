/**
 * Notification Tracking API
 * POST /api/notifications/track - Track notification click
 */

export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createServiceClient } from '@/lib/supabase/server'

const trackSchema = z.object({
  id: z.string().uuid(),
  action: z.enum(['click', 'dismiss']),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const validation = trackSchema.safeParse(body)
    if (!validation.success) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    const { id, action } = validation.data
    const supabase = createServiceClient()

    if (action === 'click') {
      await supabase
        .from('notification_log')
        .update({ 
          status: 'clicked',
          clicked_at: new Date().toISOString() 
        })
        .eq('queue_id', id)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Track notification error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
