import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { env } from '@/lib/config/env'

export const dynamic = 'force-dynamic'

function getServiceClient() {
  return createSupabaseClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY || env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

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

    // Build timeline from various sources
    const timeline: Array<{ id: string; type: string; title: string; description: string | null; metadata: Record<string, unknown> | null; created_at: string }> = []

    // Get user creation (signup)
    const { data: userData } = await serviceClient.from('user').select('created_at').eq('id', userId).single()
    if (userData) {
      timeline.push({ id: 'signup', type: 'signup', title: 'Account Created', description: 'User signed up', metadata: null, created_at: userData.created_at })
    }

    // Get achievements
    const { data: achievements } = await serviceClient
      .from('user_achievement')
      .select('id, achievement_key, earned_at')
      .eq('user_id', userId)
      .order('earned_at', { ascending: false })
      .limit(20)
    
    achievements?.forEach((a: { id: string; achievement_key: string; earned_at: string }) => {
      timeline.push({ id: `ach-${a.id}`, type: 'achievement', title: 'Achievement Unlocked', description: a.achievement_key, metadata: null, created_at: a.earned_at })
    })

    // Get recent completions
    const { data: completions } = await serviceClient
      .from('habit_completion')
      .select('id, habit_id, completion_date, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20)
    
    completions?.forEach((c: { id: string; habit_id: string; completion_date: string; created_at: string }) => {
      timeline.push({ id: `comp-${c.id}`, type: 'habit', title: 'Habit Completed', description: `Completed on ${c.completion_date}`, metadata: { habit_id: c.habit_id }, created_at: c.created_at })
    })

    // Get focus sessions
    const { data: focusSessions } = await serviceClient
      .from('focus_session')
      .select('id, duration_minutes, status, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(10)
    
    focusSessions?.forEach((f: { id: string; duration_minutes: number; status: string; created_at: string }) => {
      timeline.push({ id: `focus-${f.id}`, type: 'focus', title: 'Focus Session', description: `${f.duration_minutes} minutes - ${f.status}`, metadata: null, created_at: f.created_at })
    })

    // Get reward transactions
    const { data: transactions } = await serviceClient
      .from('reward_transaction')
      .select('id, currency, amount, source_type, description, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20)
    
    transactions?.forEach((t: { id: string; currency: string; amount: number; source_type: string; description: string; created_at: string }) => {
      timeline.push({ id: `tx-${t.id}`, type: 'reward', title: `${t.amount >= 0 ? '+' : ''}${t.amount} ${t.currency}`, description: t.description, metadata: { source: t.source_type }, created_at: t.created_at })
    })

    // Get notifications
    const { data: notifications } = await serviceClient
      .from('notification')
      .select('id, type, title, body, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(10)
    
    notifications?.forEach((n: { id: string; type: string; title: string; body: string; created_at: string }) => {
      timeline.push({ id: `notif-${n.id}`, type: 'notification', title: n.title, description: n.body, metadata: { notif_type: n.type }, created_at: n.created_at })
    })

    // Sort by date descending
    timeline.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())

    return NextResponse.json({ success: true, data: timeline.slice(0, 100) })
  } catch (error) {
    console.error('Error fetching timeline:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch timeline' }, { status: 500 })
  }
}
