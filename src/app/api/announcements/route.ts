import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = createServiceClient()
    const now = new Date().toISOString()

    // Get user's subscription to filter by target_audience
    const { data: subscription } = await serviceClient
      .from('user_subscription')
      .select('plan_key')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single()

    const userPlan = subscription?.plan_key || 'free'

    // Get dismissed announcement IDs for this user
    const { data: dismissals } = await serviceClient
      .from('announcement_dismissal')
      .select('announcement_id')
      .eq('user_id', user.id)

    const dismissedIds = (dismissals || []).map(d => d.announcement_id)

    // Fetch active announcements
    let query = serviceClient
      .from('announcement')
      .select('id, title, content, type, target_audience, priority, starts_at, ends_at')
      .eq('is_active', true)
      .or(`starts_at.is.null,starts_at.lte.${now}`)
      .or(`ends_at.is.null,ends_at.gte.${now}`)
      .order('priority', { ascending: false })
      .order('created_at', { ascending: false })

    const { data: announcements, error } = await query

    if (error) {
      console.error('Error fetching announcements:', error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    // Filter by target audience and dismissed
    const filtered = (announcements || []).filter(a => {
      // Skip dismissed
      if (dismissedIds.includes(a.id)) return false
      // Filter by audience
      if (a.target_audience === 'all') return true
      if (a.target_audience === 'free' && userPlan === 'free') return true
      if (a.target_audience === 'pro' && userPlan === 'pro') return true
      if (a.target_audience === 'premium' && (userPlan === 'premium' || userPlan === 'max')) return true
      return false
    })

    return NextResponse.json({ success: true, data: filtered })
  } catch (error) {
    console.error('Announcements GET error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch announcements' }, { status: 500 })
  }
}
