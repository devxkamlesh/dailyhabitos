import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { verifyCronSecret } from '@/lib/middleware/cron-auth'

export const dynamic = 'force-dynamic'

/**
 * Reset Daily Streaks
 * POST /api/cron/reset-streaks  (run daily at midnight)
 *
 * Streaks live in the `habit_streak` table (current_streak, longest_streak,
 * last_completion_date). A streak is "broken" when the last completion is
 * older than yesterday (i.e. the user missed all of yesterday). We zero the
 * current_streak in that case; longest_streak is already preserved.
 */
export async function POST(request: NextRequest) {
  if (!verifyCronSecret(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const startedAt = Date.now()

  try {
    const serviceClient = createServiceClient()

    // "yesterday" in UTC date terms
    const yesterday = new Date()
    yesterday.setUTCDate(yesterday.getUTCDate() - 1)
    const yesterdayStr = yesterday.toISOString().split('T')[0]

    // Active streaks whose last completion is strictly before yesterday → broken
    const { data: brokenStreaks, error: fetchError } = await serviceClient
      .from('habit_streak')
      .select('id, current_streak, last_completion_date')
      .gt('current_streak', 0)
      .lt('last_completion_date', yesterdayStr)

    if (fetchError) {
      throw fetchError
    }

    let resetCount = 0
    if (brokenStreaks && brokenStreaks.length > 0) {
      const ids = brokenStreaks.map((s) => s.id)
      const { error: updateError } = await serviceClient
        .from('habit_streak')
        .update({ current_streak: 0, updated_at: new Date().toISOString() })
        .in('id', ids)

      if (updateError) {
        throw updateError
      }
      resetCount = ids.length
    }

    // Best-effort execution log (ignore if table/policy unavailable)
    await serviceClient.from('cron_job_log').insert({
      status: 'success',
      duration: Date.now() - startedAt,
      output: JSON.stringify({ reset: resetCount }),
    })

    return NextResponse.json({
      success: true,
      message: `Reset ${resetCount} broken streak(s)`,
      reset: resetCount,
    })
  } catch (error) {
    console.error('Reset streaks cron error:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
