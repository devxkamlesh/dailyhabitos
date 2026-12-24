import { NextRequest, NextResponse } from 'next/server'
import { badgesFor } from '@/lib/badges'
import { createClient, getServiceClient } from '@/lib/db/server'

export const dynamic = 'force-dynamic'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = getServiceClient()
    
    // Check admin
    const { data: role } = await serviceClient.from('user_admin_role').select('role_key').eq('user_id', user.id).single()
    if (!role || !['super_admin', 'admin'].includes(role.role_key)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    // Fetch all user data
    const [userRes, profileRes, habitsRes, completionsRes, streaksRes, focusRes, journalRes] = await Promise.all([
      serviceClient.from('user').select('*').eq('id', userId).single(),
      serviceClient.from('user_profile').select('*').eq('user_id', userId).single(),
      serviceClient.from('habit').select('id', { count: 'exact', head: true }).eq('user_id', userId),
      serviceClient.from('habit_completion').select('id', { count: 'exact', head: true }).eq('user_id', userId),
      serviceClient.from('habit_streak').select('current_streak, longest_streak').eq('user_id', userId),
      serviceClient.from('focus_session').select('id, duration_minutes').eq('user_id', userId),
      serviceClient.from('journal_entry').select('id', { count: 'exact', head: true }).eq('user_id', userId),
    ])

    if (!userRes.data) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 })
    }

    const streaks = streaksRes.data || []
    const longestStreak = Math.max(0, ...streaks.map((s) => s.longest_streak || 0))
    const focusSessions = focusRes.data || []
    const totalFocusMinutes = focusSessions.reduce((sum: number, s: { duration_minutes: number }) => sum + (s.duration_minutes || 0), 0)

    return NextResponse.json({
      success: true,
      data: {
        id: userRes.data.id,
        email: userRes.data.email,
        created_at: userRes.data.created_at,
        last_sign_in: userRes.data.last_sign_in,
        is_banned: userRes.data.is_banned || false,
        ban_type: userRes.data.ban_type,
        ban_reason: userRes.data.ban_reason,
        banned_at: userRes.data.banned_at,
        banned_until: userRes.data.banned_until,
        profile: profileRes.data,
        stats: {
          habits_count: habitsRes.count || 0,
          completions_count: completionsRes.count || 0,
          current_streak: Math.max(0, ...streaks.map((s) => s.current_streak || 0)),
          longest_streak: longestStreak,
          badges_count: badgesFor(longestStreak).filter((b) => b.earned).length,
          focus_sessions: focusSessions.length,
          focus_minutes: totalFocusMinutes,
          journal_entries: journalRes.count || 0,
        },
      },
    })
  } catch (error) {
    console.error('Error fetching user details:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch user' }, { status: 500 })
  }
}
