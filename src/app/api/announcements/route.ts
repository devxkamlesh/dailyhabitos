import { NextResponse } from 'next/server'
import { createClient } from '@/lib/db/server'
import { createServiceClient } from '@/lib/db/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

    const serviceClient = createServiceClient()
    const now = new Date().toISOString()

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

    const filtered = (announcements || []).filter(a => !dismissedIds.includes(a.id))

    return NextResponse.json({ success: true, data: filtered })
  } catch (error) {
    console.error('Announcements GET error:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch announcements' }, { status: 500 })
  }
}
